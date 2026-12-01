// gl.js: a Three.js (WebGL2) layer driven only by t. window.GL. Load lib/vendor/three.js before it:
//   <script src="lib/vendor/three.js"></script><script src="lib/gl.js"></script>   (after motion.js, before scene.js)
// See references/3d.md for when to use it, camera rules and measured costs.
//
//   const S = GL.scene({ L, env: 'studio', bloom: { strength: 0.5 }, grain: { amount: 0.05 }, overlay: true })
//   S.root.add(GL.models.phone().group)              // the product lives under S.root (it gets the floor reflection)
//   scene((t, L) => { draw2D(t, L); S.look([x,y,z], [0,0,0]); S.render(t); })
//
// Everything is a pure function of t: set every transform, light and uniform from t before S.render(t). No clocks,
// no animation mixers ticking, no physics stepping. Cached work (the light-sweep environment) is keyed by its exact
// input value, so it gives the same pixels in any order.
//
// The frame, back to front: backdrop (colour, radial gradient or GL.shader) -> floor reflection -> floor ->
// scene, all in a half-float HDR target with 4x MSAA -> optional depth of field -> bloom pyramid -> chromatic
// aberration -> exposure + filmic tone curve with a shoulder (bright colours run to white) -> vignette ->
// the 2D layer (overlay: true) -> two-scale grain weighted to the midtones + dither -> the visible canvas.
//
// GL.scene(opts) -> S        opts: L (required), fov 28, near 0.05, far 60, env 'studio'|'room'|null, envIntensity 1,
//   background '#0b0c0e' or {inner, outer} (radial) or GL.shader(...), exposure 1, saturation 1,
//   bloom {strength 0.45, threshold 1, knee 0.5, radius 1, levels 6} | false, grain {amount 0.045, fps VIDEO.fps} | false
//   (off by default when VIDEO.grain adds grain at encode; the dither stays),
//   ca 0 (px of red/blue split at the frame corner; keep <= 2), vignette 0.22, dof false | {focus, aperture, maxBlur},
//   msaa 4, scale 1 (internal resolution; 1.5 supersamples thin edges), overlay false (true: composite L.canvas
//   inside the post chain so type gets the same grain; paint 2D BEFORE S.render), layer 'under'|'over'
//   S.THREE S.scene S.camera S.renderer S.root S.rig {key, fill, rim, sweep}
//   S.look(pos, target, fov?)      camera; arrays or Vector3
//   S.sweep(p, o?)                 light sweep: a bright strip in the environment at p (-1 left .. 1 right), null = off
//   S.floor({y, reflect, fade, color}) floor with a fading mirror reflection of S.root
//   S.focus(dist, aperture?)       depth of field focus distance (world units from the camera)
//   S.project(objOrVec)            -> {x, y, depth, behind} in frame px: anchor 2D labels to 3D points
//   S.texture(canvas)              CanvasTexture you repaint per frame (call tex.needsUpdate = true after painting)
//   S.render(t)                    draw the frame; S.draw(ctx, x, y, w, h) copies it into a 2D canvas instead
// GL.move.*      camera rules as code: turntable, arc (<= 2.5 deg/s), push (2-9 %/s), all constant, entering moving
// GL.explode(t, parts, {at, back, stagger})  exploded view: out on a heavy spring, snaps home on `back`
// GL.mat.*       metal, glass, frosted, ceramic, blackGlass, screen, matte
// GL.models.phone(opts)  a stylised phone from geometry, in parts for an exploded view
// GL.carousel({n, w, h, radius, px, draw, animated}) a real 3D ring of cards with canvas faces; .update(angle, t)
// GL.shader(src, uniforms(t)) a fragment-shader backdrop (HDR, gets bloom and grain); GL.shaders.water|galaxy|metaballs
(() => {
  const THREE = window.THREE;
  if (!THREE) throw new Error('gl.js: window.THREE missing; add <script src="lib/vendor/three.js"></script> before lib/gl.js');
  const V3 = a => (a && a.isVector3 ? a.clone() : new THREE.Vector3(...a));
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

  // ---------- full-screen passes ----------
  const FS_VERT = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';
  function fsTriangle() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
    return g;
  }
  const passMat = (frag, uniforms, o = {}) => new THREE.ShaderMaterial({ vertexShader: FS_VERT, fragmentShader: frag, uniforms, depthTest: false, depthWrite: false, ...o });

  // integer hash: identical on every run and in every tab (no float-sin hash precision drift)
  const GLSL_HASH = `
    uint pcg(uint v){ uint s = v * 747796405u + 2891336453u; uint w = ((s >> ((s >> 28u) + 4u)) ^ s) * 277803737u; return (w >> 22u) ^ w; }
    float hash12(vec2 p, uint seed){ uvec2 q = uvec2(ivec2(floor(p)) + 32768); return float(pcg(q.x ^ pcg(q.y ^ pcg(seed)))) / 4294967295.; }
    float vnoise(vec2 p, uint seed){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
      return mix(mix(hash12(i, seed), hash12(i + vec2(1,0), seed), f.x), mix(hash12(i + vec2(0,1), seed), hash12(i + vec2(1,1), seed), f.x), f.y); }
    float fbm(vec2 p, uint seed){ float a = .5, s = 0.; for (int i = 0; i < 5; i++){ s += a * vnoise(p, seed + uint(i)); p = p * 2.03 + 17.1; a *= .5; } return s; }`;

  const BACKDROP_FRAG = `uniform vec3 inner, outer; uniform vec2 center; uniform float radius, aspect; varying vec2 vUv;
    void main(){ vec2 d = (vUv - center) * vec2(aspect, 1.); float r = clamp(length(d) / radius, 0., 1.);
      gl_FragColor = vec4(mix(inner, outer, r * r * (3. - 2. * r)), 1.); }`;

  // bloom: soft-threshold prefilter, 13-tap downsample (Jimenez 2014), 9-tap tent upsample added level by level
  const PREFILTER_FRAG = `uniform sampler2D src; uniform vec2 texel; uniform float threshold, knee; varying vec2 vUv;
    vec3 tap(vec2 o){ vec3 c = texture2D(src, vUv + o * texel).rgb; return min(c, vec3(64.)); }
    void main(){ vec3 c = (tap(vec2(-.5,-.5)) + tap(vec2(.5,-.5)) + tap(vec2(-.5,.5)) + tap(vec2(.5,.5))) * .25;
      float br = max(c.r, max(c.g, c.b)); float rq = clamp(br - threshold + knee, 0., 2. * knee); rq = rq * rq / (4. * knee + 1e-4);
      float w = max(rq, br - threshold) / max(br, 1e-4); gl_FragColor = vec4(c * w, 1.); }`;
  const DOWN_FRAG = `uniform sampler2D src; uniform vec2 texel; varying vec2 vUv;
    vec3 t(float x, float y){ return texture2D(src, vUv + vec2(x, y) * texel).rgb; }
    void main(){ vec3 c = t(0.,0.) * .125 + (t(-2.,2.) + t(2.,2.) + t(-2.,-2.) + t(2.,-2.)) * .03125
      + (t(0.,2.) + t(-2.,0.) + t(2.,0.) + t(0.,-2.)) * .0625 + (t(-1.,1.) + t(1.,1.) + t(-1.,-1.) + t(1.,-1.)) * .125;
      gl_FragColor = vec4(c, 1.); }`;
  const UP_FRAG = `uniform sampler2D src; uniform vec2 texel; uniform float radius, weight; varying vec2 vUv;
    vec3 t(float x, float y){ return texture2D(src, vUv + vec2(x, y) * texel * radius).rgb; }
    void main(){ vec3 c = (t(-1.,-1.) + t(1.,-1.) + t(-1.,1.) + t(1.,1.)) + (t(0.,-1.) + t(-1.,0.) + t(1.,0.) + t(0.,1.)) * 2. + t(0.,0.) * 4.;
      gl_FragColor = vec4(c / 16. * weight, 1.); }`;

  // depth of field: scatter-as-gather on a golden-angle disc; the CoC is in output px
  const DOF_FRAG = `uniform sampler2D tColor, tDepth; uniform vec2 texel; uniform float near, far, focus, aperture, maxBlur; varying vec2 vUv;
    float lin(float d){ float z = d * 2. - 1.; return 2. * near * far / (far + near - z * (far - near)); }
    float coc(float z){ return clamp(aperture * abs(z - focus) / max(z, 1e-3), 0., 1.) * maxBlur; }
    void main(){
      float z0 = lin(texture2D(tDepth, vUv).x), c0 = coc(z0);
      vec3 acc = texture2D(tColor, vUv).rgb; float wsum = 1.;
      const int N = 56; const float GA = 2.39996323;
      for (int i = 0; i < N; i++) {
        float r = sqrt((float(i) + .5) / float(N)) * maxBlur; float a = float(i) * GA;
        vec2 uv = vUv + vec2(cos(a), sin(a)) * r * texel;
        float z = lin(texture2D(tDepth, uv).x), c = coc(z);
        if (z > z0) c = min(c, c0);                      // background never bleeds over a sharper foreground
        float w = clamp(c - r + 1., 0., 1.);
        acc += texture2D(tColor, uv).rgb * w; wsum += w;
      }
      gl_FragColor = vec4(acc / wsum, 1.); }`;

  // composite: bloom + CA, exposure, filmic curve (Hable) with a highlight shoulder that desaturates toward white,
  // vignette, the 2D layer, two-scale grain weighted to the midtones, dither, sRGB encode
  const COMPOSITE_FRAG = GLSL_HASH + `
    uniform sampler2D tScene, tBloom, tOverlay; uniform vec2 res; uniform float bloom, exposure, saturation, ca, vignette, grain, useOverlay;
    uniform uint seed; varying vec2 vUv;
    vec3 hable(vec3 x){ const float A = .15, B = .5, C = .1, D = .2, E = .02, F = .3; return ((x * (A * x + C * B) + D * E) / (x * (A * x + B) + D * F)) - E / F; }
    vec3 srgb(vec3 c){ c = clamp(c, 0., 1.); return mix(c * 12.92, 1.055 * pow(c, vec3(1. / 2.4)) - .055, step(.0031308, c)); }
    vec3 hdr(vec2 uv){ return texture2D(tScene, uv).rgb + texture2D(tBloom, uv).rgb * bloom; }
    void main(){
      vec2 d = vUv - .5; vec2 off = d * (ca / res.x) * 2.;
      vec3 c = ca > 0. ? vec3(hdr(vUv + off).r, hdr(vUv).g, hdr(vUv - off).b) : hdr(vUv);
      c *= exposure * 2.;
      float lum = dot(c, vec3(.2126, .7152, .0722));
      c = mix(vec3(lum), c, saturation);
      const float W = 11.2; vec3 m = hable(c) / hable(vec3(W));
      float ml = dot(m, vec3(.2126, .7152, .0722));
      m = mix(m, vec3(ml), smoothstep(.55, 1., ml) * .85);   // the shoulder: bright colours bleach toward white like film
      vec3 s = srgb(m);
      s *= 1. - vignette * smoothstep(.2, .85, length(d * vec2(res.x / res.y, 1.) * 1.25));
      if (useOverlay > .5) { vec4 o = texture2D(tOverlay, vUv); s = mix(s, o.rgb, o.a); }
      vec2 px = vUv * res; float l = dot(s, vec3(.299, .587, .114));
      float fine = hash12(px, seed) - .5, coarse = vnoise(px / 2.6, seed + 7u) - .5;
      s += (fine * .7 + coarse * .9) * grain * (.35 + 2.6 * l * (1. - l));
      s += (hash12(px, seed + 3u) - hash12(px + 91.7, seed + 5u)) / 255.;   // triangular dither: no banding in dark gradients
      gl_FragColor = vec4(s, 1.); }`;

  const FLOOR_VERT = 'varying vec3 wp; void main(){ vec4 w = modelMatrix * vec4(position, 1.); wp = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }';
  // the floor is painted with the backdrop's own gradient (screen space), so it has no horizon line; near the
  // centre it turns partly transparent and the mirrored product shows through
  const FLOOR_FRAG = `uniform vec3 inner, outer; uniform vec2 center, bgCenter, res; uniform float reflect_, fade, radius, aspect, useGrad; varying vec3 wp;
    void main(){ vec2 uv = gl_FragCoord.xy / res; vec2 d = (uv - bgCenter) * vec2(aspect, 1.); float rr = clamp(length(d) / radius, 0., 1.);
      vec3 c = useGrad > .5 ? mix(inner, outer, rr * rr * (3. - 2. * rr)) : outer;
      float r = length(wp.xz - center) / fade; float k = 1. - reflect_ * (1. - smoothstep(0., 1., r));
      gl_FragColor = vec4(c, k); }`;

  // ---------- studio environment: dark room with soft boxes; the sweep strip moves through it ----------
  function studioEnv(o = {}) {
    const s = new THREE.Scene(), I = o.intensity ?? 1;
    const room = new THREE.Mesh(new THREE.BoxGeometry(24, 14, 24), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.012, 0.012, 0.014), side: THREE.BackSide }));
    room.position.y = 3; s.add(room);
    const panel = (w, h, k, pos, tint = [1, 1, 1]) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(tint[0] * k * I, tint[1] * k * I, tint[2] * k * I), side: THREE.DoubleSide }));
      m.position.set(...pos); m.lookAt(0, 0, 0); s.add(m); return m;
    };
    panel(7, 7, 1.2, [0, 9, 1]);                          // overhead soft box
    panel(2.4, 9, 2.6, [-7, 1.5, 3], [1, 0.96, 0.9]);     // key strip, warm (wide and moderate: a glint on flat glass lasts frames, not one)
    panel(1.6, 9, 4, [7, 1.5, -4], [0.86, 0.92, 1]);      // rim strip, cool
    panel(10, 2, 0.35, [0, -5, 6]);                       // floor bounce
    const sweep = panel(0.55, 12, 26, [0, 1, 7], [1, 0.97, 0.92]); sweep.visible = false;
    return { scene: s, sweep };
  }

  // ---------- materials (physical, tuned for a dark studio) ----------
  const col = c => new THREE.Color(c);
  const mat = {
    metal: (o = {}) => new THREE.MeshPhysicalMaterial({ color: col(o.color || '#b9b4ab'), metalness: 1, roughness: o.roughness ?? 0.3, clearcoat: o.clearcoat ?? 0.4, clearcoatRoughness: 0.15, ...o.extra }),
    glass: (o = {}) => new THREE.MeshPhysicalMaterial({ color: col(o.color || '#ffffff'), metalness: 0, roughness: o.roughness ?? 0.04, transmission: 1, thickness: o.thickness ?? 0.25, ior: o.ior ?? 1.5, attenuationColor: col(o.tint || '#ffffff'), attenuationDistance: o.attenuation ?? 2, specularIntensity: 1, ...o.extra }),
    frosted: (o = {}) => new THREE.MeshPhysicalMaterial({ color: col(o.color || '#d9dde2'), metalness: 0, roughness: o.roughness ?? 0.42, transmission: o.transmission ?? 0.55, thickness: 0.1, ior: 1.5, clearcoat: 1, clearcoatRoughness: 0.35, ...o.extra }),
    ceramic: (o = {}) => new THREE.MeshPhysicalMaterial({ color: col(o.color || '#e9e5de'), metalness: 0, roughness: o.roughness ?? 0.38, clearcoat: 1, clearcoatRoughness: 0.06, ...o.extra }),
    blackGlass: (o = {}) => new THREE.MeshPhysicalMaterial({ color: col(o.color || '#030304'), metalness: 0, roughness: o.roughness ?? 0.03, clearcoat: 1, clearcoatRoughness: 0.02, specularIntensity: 1, ...o.extra }),
    matte: (o = {}) => new THREE.MeshPhysicalMaterial({ color: col(o.color || '#2a2a2d'), metalness: o.metalness ?? 0, roughness: o.roughness ?? 0.7, ...o.extra }),
    // a display: emissive map in linear light (values above 1 bloom), black glass on top
    screen: (tex, o = {}) => { if (tex) tex.colorSpace = THREE.SRGBColorSpace; return new THREE.MeshPhysicalMaterial({ color: col('#000000'), emissive: col('#ffffff'), emissiveMap: tex || null, emissiveIntensity: o.intensity ?? 1, roughness: 0.05, clearcoat: 1, clearcoatRoughness: 0.02, ...o.extra }); },
  };

  // ---------- geometry helpers ----------
  function roundRect(w, h, r, hole) {
    const s = new THREE.Shape(), x = -w / 2, y = -h / 2;
    s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0); s.lineTo(x + w, y + h - r);
    s.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2); s.lineTo(x + r, y + h); s.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI);
    s.lineTo(x, y + r); s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5);
    if (hole) { const p = roundRect(hole[0], hole[1], hole[2]); s.holes.push(new THREE.Path(p.getPoints(48).reverse())); }
    return s;
  }
  // an extruded rounded rectangle centred on z = 0, total thickness d, soft edges of size b
  function slab(w, h, r, d, b = Math.min(d * 0.3, r * 0.5), hole) {
    const g = new THREE.ExtrudeGeometry(roundRect(w - 2 * b, h - 2 * b, Math.max(0.001, r - b), hole), { depth: Math.max(1e-4, d - 2 * b), bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelSegments: 6, curveSegments: 28 });
    g.translate(0, 0, -(d - 2 * b) / 2); g.computeVertexNormals(); return g;
  }

  // ---------- a stylised phone in parts (front faces +z, long side on y) ----------
  // returns { group, parts: {frame, back, camera, battery, board, display, glass}, screenCanvas, screenTexture, screenMat }
  function phone(o = {}) {
    const w = o.w ?? 0.74, h = o.h ?? 1.54, d = o.d ?? 0.082, r = o.r ?? 0.12, band = o.band ?? 0.016;
    const group = new THREE.Group(), parts = {};
    const part = (name, mesh, explodeZ) => { const g = new THREE.Group(); g.add(mesh); g.name = name; g.userData.home = new THREE.Vector3(); g.userData.explode = new THREE.Vector3(0, 0, explodeZ); group.add(g); parts[name] = g; return g; };
    const metal = mat.metal({ color: o.metal || '#a9a49b', roughness: 0.26 });
    part('frame', new THREE.Mesh(slab(w, h, r, d, 0.012, [w - band * 2, h - band * 2, r - band]), metal), 0);
    const back = new THREE.Mesh(slab(w - band * 1.2, h - band * 1.2, r - band * 0.6, 0.008, 0.003), mat.frosted({ color: o.back || '#c9ccd1', transmission: o.backTransmission ?? 0, roughness: o.backRoughness ?? 0.36 }));
    back.position.z = -d / 2 + 0.006; part('back', back, -0.42);
    // camera plateau + three lenses
    const cam = new THREE.Group(), pw = w * 0.44;
    const plate = new THREE.Mesh(slab(pw, pw, pw * 0.24, 0.012, 0.004), mat.glass({ color: '#d6d8dc', roughness: 0.12, thickness: 0.05 }));
    cam.add(plate);
    const lensMat = mat.blackGlass(), ringMat = mat.metal({ color: o.metal || '#a9a49b', roughness: 0.18 });
    [[-0.25, 0.25], [-0.25, -0.25], [0.25, 0]].forEach(([u, v]) => {
      const ring = new THREE.Mesh(new THREE.CylinderGeometry(pw * 0.17, pw * 0.175, 0.02, 48), ringMat); ring.rotation.x = Math.PI / 2; ring.position.set(u * pw, v * pw, -0.008);
      const lens = new THREE.Mesh(new THREE.CylinderGeometry(pw * 0.13, pw * 0.13, 0.022, 48), lensMat); lens.rotation.x = Math.PI / 2; lens.position.set(u * pw, v * pw, -0.01);
      cam.add(ring, lens);
    });
    cam.position.set(-w / 2 + pw / 2 + 0.05, h / 2 - pw / 2 - 0.05, -d / 2 - 0.004); part('camera', cam, -0.66);
    const batt = new THREE.Mesh(slab(w * 0.72, h * 0.5, 0.03, 0.03, 0.006), mat.matte({ color: '#1d1e21', roughness: 0.55 }));
    batt.position.set(0, -h * 0.12, -0.01); part('battery', batt, -0.2);
    const board = new THREE.Group();
    board.add(new THREE.Mesh(slab(w * 0.86, h * 0.34, 0.04, 0.008, 0.002), mat.matte({ color: '#16181a', roughness: 0.45 })));
    const chipM = mat.metal({ color: '#c9a86a', roughness: 0.35, clearcoat: 0 }), chipD = mat.blackGlass({ roughness: 0.2 });
    [[0, 0.02, 0.2, 0.16, chipD], [-0.2, -0.05, 0.12, 0.08, chipM], [0.21, 0.07, 0.1, 0.1, chipM], [0.18, -0.08, 0.14, 0.05, chipD], [-0.22, 0.09, 0.08, 0.06, chipD]].forEach(([x, y, cw, ch, m]) => {
      const c = new THREE.Mesh(slab(cw * w, ch * h * 0.5, 0.006, 0.012, 0.002), m); c.position.set(x * w, y * h * 0.5, 0.008); board.add(c);
    });
    board.position.set(0, h * 0.3, 0.012); part('board', board, 0.22);
    // display: black glass front with the emissive screen just behind its surface
    const sc = document.createElement('canvas'); sc.width = o.screenW ?? 720; sc.height = Math.round(sc.width * (h - band * 2) / (w - band * 2));
    const tex = new THREE.CanvasTexture(sc); tex.anisotropy = 8;
    const disp = new THREE.Group();
    const glassM = mat.blackGlass(); glassM.transparent = true; glassM.opacity = 0.35; glassM.depthWrite = false;
    const screenMat = mat.screen(tex, { intensity: 0 });
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(w - band * 2.4, h - band * 2.4), screenMat);
    scr.position.z = 0.001; scr.renderOrder = 0;
    const glass = new THREE.Mesh(slab(w - band * 1.2, h - band * 1.2, r - band * 0.6, 0.006, 0.0025), glassM); glass.position.z = 0.004; glass.renderOrder = 1;
    // a black body behind the screen so the display layer reads as a slab when it is pulled out
    const base = new THREE.Mesh(slab(w - band * 1.3, h - band * 1.3, r - band * 0.65, 0.006, 0.002), mat.blackGlass({ roughness: 0.3 })); base.position.z = -0.003;
    disp.add(base, scr, glass); disp.position.z = d / 2 - 0.006; part('display', disp, 0.44);
    // screen corners: mask the plane with rounded alpha so its corners follow the glass
    return { group, parts, screenCanvas: sc, screenTexture: tex, screenMat, size: { w, h, d } };
  }

  // ---------- a ring of cards (real 3D carousel) ----------
  // n rounded card slabs facing outward on a ring of `radius` around the y axis, front card at +z. Each face is a
  // canvas painted once by draw(g, i, w, h) at `px` pixels per world unit (2x the size it appears on screen keeps type
  // sharp), on a clearcoated material so the studio lights and the sweep slide across it; the edges are thin dark
  // slabs. Put it under S.root so the floor reflects it. C.update(angle, t) turns the ring (radians; angle 0 = card 0
  // in front); animated: true repaints every face each frame (pass t). Returns { group, cards, update, front(angle) }.
  function carousel(o = {}) {
    const n = o.n ?? 8, cw = o.w ?? 0.9, ch = o.h ?? 1.2, r = o.r ?? 0.06, d = o.d ?? 0.025, R = o.radius ?? 2.2, px = o.px ?? 900;
    const group = new THREE.Group(), cards = [];
    const edge = mat.matte({ color: o.edge || '#141518', roughness: 0.4, metalness: 0.2 });
    const shapeGeo = (() => { const g = new THREE.ShapeGeometry(roundRect(cw, ch, r), 24), uv = g.attributes.uv, p = g.attributes.position;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) / cw + 0.5, p.getY(i) / ch + 0.5); return g; })();
    for (let i = 0; i < n; i++) {
      const cv = document.createElement('canvas'); cv.width = Math.round(cw * px); cv.height = Math.round(ch * px);
      const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 16;
      const face = new THREE.MeshPhysicalMaterial({ map: tex, emissiveMap: tex, emissive: col('#ffffff'), emissiveIntensity: o.glow ?? 0.32, roughness: o.roughness ?? 0.32, clearcoat: 1, clearcoatRoughness: 0.08 });
      const card = new THREE.Group();
      const body = new THREE.Mesh(slab(cw, ch, r, d, Math.min(d * 0.4, 0.008)), edge);
      const front = new THREE.Mesh(shapeGeo, face); front.position.z = d / 2 + 0.0008;
      const back = new THREE.Mesh(shapeGeo, edge); back.position.z = -d / 2 - 0.0008; back.rotation.y = Math.PI;
      card.add(body, front, back); group.add(card);
      const paint = t => { const g = cv.getContext('2d'); g.reset(); o.draw(g, i, cv.width, cv.height, t); tex.needsUpdate = true; };
      if (o.draw) paint(0);
      cards.push({ card, face, tex, canvas: cv, paint });
    }
    const step = Math.PI * 2 / n;
    return {
      group, cards, step,
      update(angle = 0, t = 0) {
        cards.forEach((c, i) => {
          const th = i * step + angle;
          c.card.position.set(R * Math.sin(th), 0, R * Math.cos(th) - R); c.card.rotation.set(0, th, 0);
          if (o.animated && o.draw) c.paint(t);
        });
      },
      front: angle => ((Math.round(-angle / step) % n) + n) % n,   // index of the card facing the camera
    };
  }

  // ---------- camera rules as code ----------
  const warned = new Set(); const warn = (k, m) => { if (!warned.has(k)) { warned.add(k); console.warn('GL: ' + m); } };
  // effective time of a constant move that starts at t0 already at speed ("enter moving"), optionally lands over the
  // last `land` s before t1 (speed eases to 0; closed form of the integral of 1 - smoothstep), then holds
  function moveTime(t, t0 = 0, t1 = Infinity, land = 0) {
    const s = t - t0; if (t1 === Infinity) return s;
    const a = t1 - land - t0; if (s <= a) return s; if (land <= 0) return a;
    const x = clamp((s - a) / land); return a + land * (x - x * x * x + x * x * x * x / 2);
  }
  const move = {
    time: moveTime,
    // object spin, degrees: products turn at 6-20 deg/s; slower reads as luxurious
    turntable: (t, { t0 = 0, t1, land = 0, deg0 = 0, degPerSec = 10 } = {}) => THREE.MathUtils.degToRad(deg0 + degPerSec * moveTime(t, t0, t1, land)),
    // camera orbit angle around the target, degrees; rule: <= 2.5 deg/s
    arc: (t, { t0 = 0, t1, land = 0, deg0 = 0, degPerSec = 2 } = {}) => {
      if (Math.abs(degPerSec) > 2.5) warn('arc' + degPerSec, `arc ${degPerSec} deg/s is over the 2.5 deg/s camera rule`);
      return THREE.MathUtils.degToRad(deg0 + degPerSec * moveTime(t, t0, t1, land));
    },
    // camera distance for a push-in at a constant percentage per second (negative rate pulls out); rule: 2-9 %/s
    push: (t, { t0 = 0, t1, land = 0, d0 = 5, rate = 0.05 } = {}) => {
      if (Math.abs(rate) > 0.09 || Math.abs(rate) < 0.02) warn('push' + rate, `push ${(rate * 100).toFixed(1)} %/s is outside the 2-9 %/s camera rule`);
      return d0 * Math.exp(-rate * moveTime(t, t0, t1, land));
    },
    // position on a sphere around target: yaw, pitch in radians, distance
    orbit: (target, yaw, pitch, dist) => { const T = V3(target); return [T.x + dist * Math.sin(yaw) * Math.cos(pitch), T.y + dist * Math.sin(pitch), T.z + dist * Math.cos(yaw) * Math.cos(pitch)]; },
  };

  // exploded view: every part moves home + explode * a, a out on `heavy` at `at`, home on `snappy` at `back`
  function explode(t, parts, { at = 0, back = Infinity, stagger = 0.04, out = 'heavy', home = 'snappy', amount = 1 } = {}) {
    const list = Array.isArray(parts) ? parts : Object.values(parts);
    list.forEach((p, i) => {
      const n = list.length - 1, iOut = i * stagger, iBack = (n - i) * stagger * 0.5;
      const a = M.track(t, [[0, 0], [at + iOut, amount, out], [back - iBack, 0, home]]);
      p.position.copy(p.userData.home).addScaledVector(p.userData.explode, a);
    });
  }

  // ---------- fragment-shader backdrops ----------
  // src defines `vec3 shade(vec2 uv)` returning LINEAR HDR colour (values above 1 bloom). Provided: uTime, uRes,
  // uAspect, hash12/vnoise/fbm (integer-hashed), and one uniform per key of uniforms(t) (number -> float,
  // [a,b] -> vec2, [a,b,c] or '#hex' -> vec3 in linear light).
  function shader(src, uniforms = () => ({}), o = {}) {
    const u0 = uniforms(0), U = { uTime: { value: 0 }, uRes: { value: new THREE.Vector2() }, uAspect: { value: 1 } }, decl = [];
    const toVal = v => typeof v === 'number' ? v : typeof v === 'string' ? new THREE.Color(v) : v.length === 2 ? new THREE.Vector2(...v) : new THREE.Vector3(...v);
    for (const [k, v] of Object.entries(u0)) { const val = toVal(v); U[k] = { value: val }; decl.push(`uniform ${typeof v === 'number' ? 'float' : val.isVector2 ? 'vec2' : 'vec3'} ${k};`); }
    const frag = GLSL_HASH + `uniform float uTime, uAspect; uniform vec2 uRes; ${decl.join(' ')} varying vec2 vUv;\n${src}\nvoid main(){ gl_FragColor = vec4(max(shade(vUv), 0.), 1.); }`;
    const material = passMat(frag, U);
    return { isShader: true, material, update(t, W, H) {
      U.uTime.value = o.time ? o.time(t) : t; U.uRes.value.set(W, H); U.uAspect.value = W / H;
      for (const [k, v] of Object.entries(uniforms(t))) { const val = toVal(v); if (typeof val === 'number') U[k].value = val; else U[k].value.copy(val); }
    } };
  }
  const shaders = {
    // caustic light on a pool floor; uniforms: deep '#hex', light '#hex', scale, speed, gain
    water: `vec3 shade(vec2 uv){ vec2 p = (uv - .5) * vec2(uAspect, 1.) * scale; float t = uTime * speed;
        vec2 w = vec2(fbm(p * .8 + vec2(t * .3, -t * .2), 11u), fbm(p * .8 + vec2(-t * .25, t * .35) + 5.2, 12u));
        float c = 0.; for (int i = 0; i < 3; i++) { float n = fbm(p * (1.6 + float(i) * .7) + w * 2.2 + t * (.4 + .1 * float(i)), uint(20 + i));
          c += pow(1. - abs(n * 2. - 1.), 14.) * (1. - float(i) * .25); }
        float vig = smoothstep(1.4, .2, length((uv - .5) * vec2(uAspect, 1.)));
        return deep * (.35 + .5 * w.x) + light * c * c * gain * vig; }`,
    // a spiral galaxy with a hot core and seeded stars; uniforms: core, arm, dust '#hex', arms, twist, speed, gain
    galaxy: `vec3 shade(vec2 uv){ vec2 p = (uv - .5) * vec2(uAspect, 1.) * 2.2; float r = length(p) + 1e-4, a = atan(p.y, p.x);
        float spin = a - twist * log(r) - uTime * speed;
        float armv = pow(.5 + .5 * cos(arms * spin), 3.) * exp(-r * 1.6);
        float n = fbm(vec2(spin * 1.5, r * 6.), 3u), dustv = smoothstep(.45, .8, n) * exp(-r * 2.);
        vec3 c = arm * armv * (.6 + .8 * n) * gain + core * exp(-r * r * 22.) * gain * 3. - dust * dustv * .6 * armv;
        vec2 g = uv * uRes / 3.; float s = hash12(g, 41u); float tw = .6 + .4 * sin(uTime * (1. + 3. * hash12(g, 42u)) + 6.28 * hash12(g, 43u));
        c += vec3(step(.9965, s) * tw * 2.5);
        return max(c, 0.); }`,
    // liquid metaballs with specular from the field gradient; uniforms: base, glow '#hex', count, speed, gain
    metaballs: `float field(vec2 p){ float f = 0.; for (int i = 0; i < 8; i++) { if (float(i) >= count) break; float fi = float(i);
          vec2 c = vec2(sin(uTime * speed * (.5 + .13 * fi) + fi * 1.7), cos(uTime * speed * (.37 + .11 * fi) + fi * 2.9)) * vec2(.32 * uAspect, .3);
          float r = .09 + .05 * hash12(vec2(fi, 3.), 7u); f += r * r / dot(p - c, p - c); } return f; }
      float height(vec2 p){ return clamp(1. - 1. / max(field(p), 1e-3), 0., 1.); }    // 0 on the surface edge, rising to 1 inside: bounded slope
      vec3 shade(vec2 uv){ vec2 p = (uv - .5) * vec2(uAspect, 1.); float f = field(p);
        vec2 e = vec2(.0015, 0.); vec2 gr = vec2(height(p + e.xy) - height(p - e.xy), height(p + e.yx) - height(p - e.yx)) / (2. * e.x);
        float inside = smoothstep(.97, 1.03, f); vec3 n = normalize(vec3(-gr * .08, 1.));
        float spec = pow(max(dot(n, normalize(vec3(-.35, .45, .82))), 0.), 60.);
        float rim = pow(1. - n.z, 1.5);
        return mix(base * .12, base * (.35 + .5 * n.z) + glow * rim * gain, inside) + vec3(spec * 5. * inside); }`,
  };

  // ---------- the scene ----------
  function sceneGL(o = {}) {
    const L = o.L || window.L; if (!L) throw new Error('GL.scene: pass { L }');
    const W = L.W, H = L.H, k = o.scale ?? 1, IW = Math.round(W * k), IH = Math.round(H * k);
    const canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H;
    Object.assign(canvas.style, { position: 'absolute', inset: 0, width: W + 'px', height: H + 'px' });
    if (o.layer !== 'manual') L.canvas.parentNode.insertBefore(canvas, o.layer === 'over' ? L.canvas.nextSibling : L.canvas);
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(1); renderer.setSize(W, H, false); renderer.autoClear = false;
    renderer.toneMapping = THREE.NoToneMapping; renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
    const gl2 = renderer.getContext(); if (!(gl2 instanceof WebGL2RenderingContext)) throw new Error('GL.scene: WebGL2 unavailable');

    const scene = new THREE.Scene(), root = new THREE.Group(), stageG = new THREE.Group();
    stageG.add(root); scene.add(stageG);
    const camera = new THREE.PerspectiveCamera(o.fov ?? 28, W / H, o.near ?? 0.05, o.far ?? 60);
    const dofOn = !!o.dof, dof = { focus: 4, aperture: 0.06, maxBlur: 14, ...(o.dof || {}) };
    const msaa = o.msaa ?? 4;
    const rtOpts = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false };
    const sceneRT = new THREE.WebGLRenderTarget(IW, IH, { ...rtOpts, depthBuffer: true, samples: msaa, ...(dofOn ? { depthTexture: new THREE.DepthTexture(IW, IH, THREE.FloatType) } : {}) });
    const dofRT = dofOn ? new THREE.WebGLRenderTarget(IW, IH, rtOpts) : null;
    const bloomO = o.bloom === false ? null : { strength: 0.45, threshold: 1, knee: 0.5, radius: 1, levels: 6, ...(o.bloom || {}) };
    const mips = []; if (bloomO) { let w = IW, h = IH; for (let i = 0; i < bloomO.levels; i++) { w = Math.max(1, w >> 1); h = Math.max(1, h >> 1); mips.push(new THREE.WebGLRenderTarget(w, h, rtOpts)); } }
    const black = new THREE.DataTexture(new Uint8Array([0, 0, 0, 0]), 1, 1); black.needsUpdate = true;
    const fsScene = new THREE.Scene(), fsCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), fs = new THREE.Mesh(fsTriangle());
    fs.frustumCulled = false; fsScene.add(fs);
    const pass = (m, target, clear = true) => { fs.material = m; renderer.setRenderTarget(target); if (clear) renderer.clear(true, false, false); renderer.render(fsScene, fsCam); };

    // backdrop
    let backdrop = o.background && o.background.isShader ? o.background : null;
    const bgSpec = backdrop ? null : typeof o.background === 'object' && o.background ? o.background : { inner: o.background || '#0b0c0e', outer: o.background || '#0b0c0e' };
    const bgMat = bgSpec ? passMat(BACKDROP_FRAG, { inner: { value: col(bgSpec.inner) }, outer: { value: col(bgSpec.outer || bgSpec.inner) }, center: { value: new THREE.Vector2(...(bgSpec.center || [0.5, 0.55])) }, radius: { value: bgSpec.radius ?? 0.9 }, aspect: { value: W / H } }) : null;

    const preMat = passMat(PREFILTER_FRAG, { src: { value: null }, texel: { value: new THREE.Vector2() }, threshold: { value: bloomO?.threshold ?? 1 }, knee: { value: bloomO?.knee ?? 0.5 } });
    const downMat = passMat(DOWN_FRAG, { src: { value: null }, texel: { value: new THREE.Vector2() } });
    const upMat = passMat(UP_FRAG, { src: { value: null }, texel: { value: new THREE.Vector2() }, radius: { value: bloomO?.radius ?? 1 }, weight: { value: 1 } }, { blending: THREE.AdditiveBlending });
    const dofMat = dofOn ? passMat(DOF_FRAG, { tColor: { value: null }, tDepth: { value: null }, texel: { value: new THREE.Vector2(1 / IW, 1 / IH) }, near: { value: camera.near }, far: { value: camera.far }, focus: { value: dof.focus }, aperture: { value: dof.aperture }, maxBlur: { value: dof.maxBlur * k } }) : null;
    const grainO = o.grain === false || (o.grain === undefined && window.VIDEO && VIDEO.grain > 0) ? null : { amount: 0.045, fps: (window.VIDEO && VIDEO.fps) || 30, ...(o.grain || {}) };
    const overlayTex = o.overlay ? new THREE.CanvasTexture(L.canvas) : null;
    if (overlayTex) { overlayTex.minFilter = THREE.LinearFilter; overlayTex.generateMipmaps = false; L.canvas.style.visibility = 'hidden'; }
    const compMat = passMat(COMPOSITE_FRAG, {
      tScene: { value: null }, tBloom: { value: black }, tOverlay: { value: overlayTex || black }, res: { value: new THREE.Vector2(W, H) },
      bloom: { value: bloomO ? bloomO.strength : 0 }, exposure: { value: o.exposure ?? 1 }, saturation: { value: o.saturation ?? 1 }, ca: { value: o.ca ?? 0 },
      vignette: { value: o.vignette ?? 0.22 }, grain: { value: grainO ? grainO.amount : 0 }, useOverlay: { value: overlayTex ? 1 : 0 }, seed: { value: 0 },
    });

    // environment + light rig
    const pmrem = new THREE.PMREMGenerator(renderer);
    let env = null, envRT = null, envKey = null;
    const bake = key => { if (key === envKey) return; const next = pmrem.fromScene(env.scene, 0, 0.1, 60); if (envRT) envRT.dispose(); envRT = next; scene.environment = envRT.texture; envKey = key; };
    if (o.env === 'room') { const rs = new THREE.RoomEnvironment(); envRT = pmrem.fromScene(rs, 0.04); scene.environment = envRT.texture; envKey = 'room'; }
    else if (o.env !== null && o.env !== false) { env = studioEnv({ intensity: o.envIntensity ?? 1 }); bake('off'); }
    scene.environmentIntensity = o.envIntensity ?? 1;
    const rig = {
      key: new THREE.DirectionalLight(0xfff1e0, 1.6), fill: new THREE.DirectionalLight(0xdfe8ff, 0.25), rim: new THREE.DirectionalLight(0xe6efff, 2.2),
      sweep: new THREE.SpotLight(0xfff6ea, 0, 30, 0.5, 0.8, 1.2),
    };
    rig.key.position.set(-4, 5, 4); rig.fill.position.set(4, 1, 5); rig.rim.position.set(3, 3, -5); rig.sweep.position.set(0, 1, 7);
    Object.values(rig).forEach(l => scene.add(l)); scene.add(rig.sweep.target);

    // floor + reflection
    let floor = null;
    const floorScene = new THREE.Scene();
    const S = {
      THREE, scene, camera, renderer, root, rig, canvas, W, H,
      look(pos, target = [0, 0, 0], fov) { camera.position.copy(V3(pos)); if (fov) { camera.fov = fov; camera.updateProjectionMatrix(); } camera.lookAt(V3(target)); camera.updateMatrixWorld(); return S; },
      // the light sweep: a bright vertical strip passing the product at p (-1 .. 1); reflections and a spot follow it
      sweep(p, { height = 1, dist = 7, intensity = 1 } = {}) {
        const on = p !== null && p !== undefined && intensity > 0;
        if (env) {
          env.sweep.visible = on;
          if (on) { env.sweep.position.set(p * 7, height, dist); env.sweep.lookAt(0, 0, 0); env.sweep.material.color.setScalar(26 * intensity); }
          bake(on ? `${p}|${height}|${dist}|${intensity}` : 'off');
        }
        rig.sweep.intensity = on ? 40 * intensity * (1 - Math.min(1, Math.abs(p)) ** 2) : 0;
        if (on) rig.sweep.position.set(p * 7, height + 1, dist);
        return S;
      },
      floor({ y = -1, reflect = 0.22, fade = 3, color, center = [0, 0] } = {}) {
        const g = bgMat && !color ? bgMat.uniforms : null;
        const m = new THREE.ShaderMaterial({ vertexShader: FLOOR_VERT, fragmentShader: FLOOR_FRAG, transparent: true, depthWrite: true,
          uniforms: { inner: { value: g ? g.inner.value : col(color || '#0b0c0e') }, outer: { value: g ? g.outer.value : col(color || '#0b0c0e') },
            bgCenter: { value: g ? g.center.value : new THREE.Vector2(0.5, 0.5) }, radius: { value: g ? g.radius.value : 1 }, aspect: { value: W / H },
            res: { value: new THREE.Vector2(IW, IH) }, useGrad: { value: g ? 1 : 0 },
            center: { value: new THREE.Vector2(...center) }, reflect_: { value: reflect }, fade: { value: fade } } });
        const mesh = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), m); mesh.rotation.x = -Math.PI / 2; mesh.position.y = y;
        floorScene.clear(); floorScene.add(mesh); floor = { y, mesh, m }; return S;
      },
      focus(dist, aperture) { if (dofMat) { dofMat.uniforms.focus.value = dist; if (aperture !== undefined) dofMat.uniforms.aperture.value = aperture; } return S; },
      project(x) {
        scene.updateMatrixWorld(); const v = x.isObject3D ? x.getWorldPosition(new THREE.Vector3()) : V3(x);
        const depth = v.distanceTo(camera.position); v.project(camera);
        return { x: (v.x + 1) / 2 * W, y: (1 - v.y) / 2 * H, depth, behind: v.z > 1 };
      },
      texture(c) { const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8; return tx; },
      set(opts) { // per-frame post values: exposure, bloom, ca, vignette, grain, saturation
        const u = compMat.uniforms; for (const [kk, v] of Object.entries(opts)) if (u[kk] && typeof v === 'number') u[kk].value = v; return S; },
      render(t) {
        const frame = Math.floor(t * grainO?.fps + 1e-4);   // grain holds for a whole frame, so motion-blur sub-frames share it
        compMat.uniforms.seed.value = ((frame * 2654435761) >>> 0) % 4294967295;
        // 1. backdrop
        renderer.setRenderTarget(sceneRT); renderer.setClearColor(0x000000, 1); renderer.clear(true, true, true);
        if (backdrop) { backdrop.update(t, IW, IH); fs.material = backdrop.material; renderer.render(fsScene, fsCam); }
        else { fs.material = bgMat; renderer.render(fsScene, fsCam); }
        // 2. reflection: S.root mirrored through the floor plane, then the floor fading over it
        if (floor) {
          if (floor.m.uniforms.reflect_.value > 0) {
            stageG.scale.y = -1; stageG.position.y = 2 * floor.y; stageG.updateMatrixWorld(true);
            renderer.render(scene, camera);
            stageG.scale.y = 1; stageG.position.y = 0; stageG.updateMatrixWorld(true);
          }
          renderer.clearDepth(); renderer.render(floorScene, camera);
        }
        // 3. the scene
        renderer.clearDepth(); renderer.render(scene, camera);
        let src = sceneRT.texture;
        if (dofOn) { dofMat.uniforms.tColor.value = sceneRT.texture; dofMat.uniforms.tDepth.value = sceneRT.depthTexture; dofMat.uniforms.near.value = camera.near; dofMat.uniforms.far.value = camera.far; pass(dofMat, dofRT); src = dofRT.texture; }
        // 4. bloom pyramid
        if (bloomO) {
          preMat.uniforms.src.value = src; preMat.uniforms.texel.value.set(1 / IW, 1 / IH); pass(preMat, mips[0]);
          for (let i = 1; i < mips.length; i++) { downMat.uniforms.src.value = mips[i - 1].texture; downMat.uniforms.texel.value.set(1 / mips[i - 1].width, 1 / mips[i - 1].height); pass(downMat, mips[i]); }
          for (let i = mips.length - 1; i > 0; i--) { upMat.uniforms.src.value = mips[i].texture; upMat.uniforms.texel.value.set(1 / mips[i].width, 1 / mips[i].height); pass(upMat, mips[i - 1], false); }
          compMat.uniforms.tBloom.value = mips[0].texture;
        }
        // 5. composite to the visible canvas
        if (overlayTex) overlayTex.needsUpdate = true;
        compMat.uniforms.tScene.value = src; pass(compMat, null);
        return S;
      },
      draw(ctx, x = 0, y = 0, w = W, h = H) { ctx.drawImage(canvas, x, y, w, h); return S; },
    };
    return S;
  }

  // GLTF/GLB loader for window.preload: const gltf = await GL.load('assets/model.glb'). Local files load in the
  // renderer (it allows file access); in a normal browser preview serve the folder (npx serve) or use the renderer.
  const load = url => new Promise((ok, bad) => new THREE.GLTFLoader().load(url, ok, undefined, bad));

  window.GL = { THREE, scene: sceneGL, move, explode, mat, models: { phone }, carousel, geo: { roundRect, slab }, shader, shaders, load };
})();
