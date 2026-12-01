// fx.js: effects for motion-reel. window.FX. Load after motion.js (uses M). Docs: references/fx.md.
//
// Every effect is a pure function of its arguments (and so of t). Offscreen canvases are kept in two caches:
//   memo(key)    a texture built once from its key (a glyph sample, a card face, a displacement map) and never changed
//   scratch(key) a work buffer that every call clears and fully rewrites before reading: no value survives a frame
// So frames can still render out of order, in parallel tabs, with motion-blur sub-frames.
//
// Effects that read "the scene behind" (liquidGlass, glitch, freezeLook) read the canvas they are given, so draw
// the background first, then the effect, then anything that should sit on top of it.
(() => {
  if (!window.M) throw new Error('fx.js needs lib/motion.js first');
  const { clamp, lerp, hash, rng, spring, mix } = M;
  const TAU = Math.PI * 2;

  // ---------- buffers ----------
  const MEMO = new Map(), SCRATCH = new Map();
  const mkCanvas = (w, h) => { const cv = document.createElement('canvas'); cv.width = Math.max(1, Math.ceil(w)); cv.height = Math.max(1, Math.ceil(h)); return cv; };
  function memo(key, build) { if (!MEMO.has(key)) MEMO.set(key, build()); return MEMO.get(key); }
  // a cleared 2D context of at least w x h, reset to defaults; read: true asks for a CPU-backed canvas (getImageData)
  function scratch(key, w, h, read = false) {
    w = Math.max(1, Math.ceil(w)); h = Math.max(1, Math.ceil(h));
    let g = SCRATCH.get(key);
    if (!g || g.canvas.width !== w || g.canvas.height !== h) { const cv = mkCanvas(w, h); g = cv.getContext('2d', read ? { willReadFrequently: true } : undefined); SCRATCH.set(key, g); }
    if (g.reset) g.reset(); else { g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.filter = 'none'; g.clearRect(0, 0, w, h); }
    return g;
  }
  const size = c => [c.canvas.width, c.canvas.height];

  // ---------- curves ----------
  // CSS cubic-bezier(x1, y1, x2, y2) as a function of progress (bisection: exact enough, never diverges)
  function bez(x1, y1, x2, y2) {
    const C = (a, b, s) => { const u = 1 - s; return 3 * u * u * s * a + 3 * u * s * s * b + s * s * s; };
    return p => { if (p <= 0) return 0; if (p >= 1) return 1; let lo = 0, hi = 1, s = p; for (let i = 0; i < 22; i++) { s = (lo + hi) / 2; if (C(x1, x2, s) < p) lo = s; else hi = s; } return C(y1, y2, s); };
  }
  const ease = {
    out: bez(0.16, 1, 0.3, 1),       // arrivals
    in: bez(0.7, 0, 0.84, 0),        // implosions, floods
    inOut: bez(0.87, 0, 0.13, 1),    // whips
    cam: bez(0.48, 0.1, 0, 0.9),     // camera, light sweeps
  };
  // fast-out with one small overshoot (dark-keynote: s about 1.3)
  const back = (p, s = 1.3) => { p = clamp(p) - 1; return 1 + p * p * ((s + 1) * p + s); };

  // ---------- shapes ----------
  function rrect(c, x, y, w, h, r) { c.beginPath(); c.roundRect(x, y, w, h, Math.max(0, Math.min(r, w / 2, h / 2))); }
  function sdRoundRect(px, py, hw, hh, r) {
    const qx = Math.abs(px) - hw + r, qy = Math.abs(py) - hh + r;
    return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r;
  }
  const poly = (c, pts, close = true) => { c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); if (close) c.closePath(); };
  const shape = {
    circle: (cx, cy, r, n = 96) => Array.from({ length: n }, (_, i) => [cx + r * Math.cos(-Math.PI / 2 + (i / n) * TAU), cy + r * Math.sin(-Math.PI / 2 + (i / n) * TAU)]),
    ngon: (cx, cy, r, sides, rot = 0) => Array.from({ length: sides }, (_, i) => { const a = rot - Math.PI / 2 + (i / sides) * TAU; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; }),
    star: (cx, cy, r1, r2, points = 5, rot = 0) => Array.from({ length: points * 2 }, (_, i) => { const a = rot - Math.PI / 2 + (i / (points * 2)) * TAU, r = i % 2 ? r2 : r1; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; }),
    roundRect: (cx, cy, w, h, r, n = 24) => {
      r = Math.min(r, w / 2, h / 2); const out = [], hw = w / 2 - r, hh = h / 2 - r;
      [[hw, -hh, -90], [hw, hh, 0], [-hw, hh, 90], [-hw, -hh, 180]].forEach(([ox, oy, a0]) => { for (let i = 0; i <= n; i++) { const a = (a0 + (i / n) * 90) * Math.PI / 180; out.push([cx + ox + r * Math.cos(a), cy + oy + r * Math.sin(a)]); } });
      return out;
    },
    heart: (cx, cy, s, n = 160) => Array.from({ length: n }, (_, i) => { const a = (i / n) * TAU; return [cx + s * 0.0625 * 16 * Math.sin(a) ** 3, cy - s * 0.0625 * (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a))]; }),
  };

  // ---------- 1. flood and contract ----------
  // A shape grows from (x, y) past the frame corners (1.15 x the diagonal) on the `in` curve, holds full cover, then
  // contracts on a spring into `to` = {x, y, w, h, r} (centre, size, corner): the next scene's shape. Paint the
  // outgoing scene while !swap, the incoming one once swap is true, then call this on top.
  function floodContract(c, t, { at, x, y, r = 0, color = '#fff', grow = 0.3, hold = 0.12, to = null, preset = { duration: 0.6, bounce: 0.04 } }) {
    const lt = t - at; if (lt < 0) return { phase: 'before', swap: false, p: 0 };
    const [W, H] = size(c), R = 1.15 * Math.hypot(W, H);
    let cx = x, cy = y, w, h, rr, phase;
    if (lt < grow) { const q = r + (R - r) * ease.in(lt / grow); w = h = 2 * q; rr = q; phase = 'grow'; }
    else if (lt < grow + hold || !to) { w = h = 2 * R; rr = R; phase = lt < grow + hold ? 'hold' : 'done'; if (!to && phase === 'done') { c.fillStyle = color; c.fillRect(0, 0, W, H); return { phase, swap: true, p: 1 }; } }
    else {
      const p = spring(lt - grow - hold, M.S[preset] || preset);
      // size moves in log space: a linear shrink from 1.15 x the diagonal spends half its time off-screen
      const lg = (a, b) => Math.exp(lerp(Math.log(a), Math.log(Math.max(1, b)), p));
      cx = lerp(x, to.x, p); cy = lerp(y, to.y, p); w = lg(2 * R, to.w); h = lg(2 * R, to.h);
      rr = Math.min(w, h) / 2 * lerp(1, (to.r ?? 0) / (Math.min(to.w, to.h) / 2 || 1), clamp(p)); phase = p > 0.999 && lt - grow - hold > 1.5 ? 'done' : 'contract';
    }
    c.fillStyle = color; rrect(c, cx - w / 2, cy - h / 2, w, h, rr); c.fill();
    return { phase, swap: lt >= grow, p: clamp(lt / grow), rect: { x: cx, y: cy, w, h, r: rr } };
  }

  // ---------- 2. iris ----------
  // Six blades around a hexagon aperture. amount 0 = fully open (nothing drawn), 1 = closed. Each blade is two
  // aperture vertices plus their edge extensions out past the frame, so the blades pinwheel as it closes.
  function iris(c, { x, y, amount, rot = null, color = '#111', edge = 'rgba(255,255,255,0.10)', blades = 6 }) {
    if (amount <= 0) return;
    const [W, H] = size(c);
    const far = Math.max(...[[0, 0], [W, 0], [0, H], [W, H]].map(([a, b]) => Math.hypot(a - x, b - y)));
    const a = (1 - clamp(amount)) * far / Math.cos(Math.PI / blades) + 0.5, ro = rot ?? (amount * 1.1), FAR = far * 4 + 4000;
    const V = Array.from({ length: blades }, (_, i) => { const ang = ro + (i / blades) * TAU; return [x + a * Math.cos(ang), y + a * Math.sin(ang)]; });
    const P = V.map((v, i) => { const n = V[(i + 1) % blades], dx = n[0] - v[0], dy = n[1] - v[1], L = Math.hypot(dx, dy) || 1; return [n[0] + dx / L * FAR, n[1] + dy / L * FAR]; });
    for (let i = 0; i < blades; i++) {
      const v = V[i], pi = P[i], pp = P[(i + blades - 1) % blades];
      c.fillStyle = M.mixColor(color, '#ffffff', i % 2 ? 0.035 : 0); poly(c, [v, pi, pp]); c.fill();
    }
    if (amount < 1) { // leading edges catch light: the blades read as metal plates, not a black hexagon
      c.strokeStyle = edge; c.lineWidth = Math.max(1, Math.min(W, H) / 540);
      for (let i = 0; i < blades; i++) { c.beginPath(); c.moveTo(...V[i]); c.lineTo(...P[i]); c.stroke(); }
    }
  }

  // ---------- 3. goo ----------
  // draw(g) paints the blobs (any opaque fill). They are blurred, alpha-thresholded (necks between blobs become one
  // surface), optionally recoloured, then the sharp source is drawn on top so the blobs keep crisp edges.
  let gooReady = false;
  function gooFilter() {   // kept for scenes that use the SVG filter directly
    if (gooReady) return; gooReady = true;
    const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    s.setAttribute('width', 0); s.setAttribute('height', 0); s.style.position = 'absolute';
    s.innerHTML = '<filter id="fx-goo" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 18 -7"/></filter>';
    document.body.appendChild(s);
  }
  // The threshold runs on the pixels of a half-size buffer (an SVG filter url() on a 2D canvas is not reliable in
  // headless Chrome): ~3 ms at 1080p, then drawn back up with smoothing, which anti-aliases the edge.
  function goo(c, draw, { blur = 16, color = null, sharp = true, key = 'goo', cut = 0.45, k = 1 / 6 } = {}) {
    const [W, H] = size(c), hw = Math.ceil(W / 2), hh = Math.ceil(H / 2), a = scratch(key + ':a', hw, hh, true);
    const tr = c.getTransform();   // keep the caller's transform (a scaled preview still lines up)
    a.setTransform(tr.a / 2, tr.b / 2, tr.c / 2, tr.d / 2, tr.e / 2, tr.f / 2);
    a.filter = `blur(${Math.max(0.5, blur * Math.hypot(tr.a, tr.b) / 2)}px)`; draw(a); a.filter = 'none';
    const im = a.getImageData(0, 0, hw, hh), d = im.data, lo = (cut - k / 2) * 255, span = k * 255;
    for (let i = 3; i < d.length; i += 4) { const v = (d[i] - lo) / span; d[i] = v <= 0 ? 0 : v >= 1 ? 255 : v * 255; }
    a.putImageData(im, 0, 0);
    if (color) { a.save(); a.setTransform(1, 0, 0, 1, 0, 0); a.globalCompositeOperation = 'source-in'; a.fillStyle = color; a.fillRect(0, 0, hw, hh); a.restore(); }
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.imageSmoothingQuality = 'high'; c.drawImage(a.canvas, 0, 0, hw, hh, 0, 0, W, H); c.restore();
    if (sharp) { c.save(); draw(c); c.restore(); }
  }

  // ---------- 4. liquid glass ----------
  // A rounded-rect lens over whatever is already on c. The scene behind is copied (frosted by `frost` px), then
  // remapped per pixel through a cached displacement map: strong refraction in the bevel band near the edge, a
  // slight magnification inside, and each colour channel displaced by a slightly different amount (chromatic edge).
  // Then tint, inner shade, rim light and specular on top. CPU work is w*h per frame: keep panels under ~600k px.
  function glassMap(w, h, r, strength, bevel, zoom) {
    return memo(`glass:${w}x${h}:${r}:${strength}:${bevel}:${zoom}`, () => {
      const n = w * h, dx = new Float32Array(n), dy = new Float32Array(n), cov = new Float32Array(n);
      const hw = w / 2, hh = h / 2, B = Math.max(2, bevel * Math.min(hw, hh)), e = 0.75;
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
        const px = i + 0.5 - hw, py = j + 0.5 - hh, k = j * w + i, sd = sdRoundRect(px, py, hw, hh, r);
        cov[k] = clamp(0.5 - sd);
        if (sd >= 0.5) continue;
        const depth = -sd;
        let ox = -px * zoom, oy = -py * zoom;
        if (depth < B) {
          const gx = sdRoundRect(px + e, py, hw, hh, r) - sdRoundRect(px - e, py, hw, hh, r), gy = sdRoundRect(px, py + e, hw, hh, r) - sdRoundRect(px, py - e, hw, hh, r);
          const L = Math.hypot(gx, gy) || 1, q = 1 - depth / B, mag = strength * (1 - Math.sqrt(Math.max(0, 1 - q * q)));
          ox -= gx / L * mag; oy -= gy / L * mag;   // sample from further inside: the bevel squeezes and bends the edge
        }
        dx[k] = ox; dy[k] = oy;
      }
      return { dx, dy, cov };
    });
  }
  function liquidGlass(c, { x, y, w, h, r = 40, strength = null, bevel = 0.55, zoom = 0.06, chroma = 0.06, frost = 1.5,
    tint = 'rgba(255,255,255,0.06)', rim = 0.32, specular = 0.5, shade = 0.18, shadow = 0.3, source = null, key = 'glass' }) {
    const [W, H] = size(c);
    x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h); r = Math.min(r, w / 2, h / 2);
    const S = strength ?? Math.min(w, h) * 0.22, map = glassMap(w, h, r, S, bevel, zoom);
    const m = Math.ceil(S * (1 + chroma) + Math.max(w, h) * zoom / 2 + frost * 3 + 3), sw = w + 2 * m, sh = h + 2 * m;
    const sg = scratch(key + ':src', sw, sh, true);
    sg.fillStyle = '#000'; sg.fillRect(0, 0, sw, sh);
    if (frost > 0) sg.filter = `blur(${frost}px)`;
    sg.drawImage(source || c.canvas, x - m, y - m, sw, sh, 0, 0, sw, sh); sg.filter = 'none';
    const src = sg.getImageData(0, 0, sw, sh).data, og = scratch(key + ':out', w, h, true), out = og.createImageData(w, h), od = out.data;
    const sc = [1, 1 + chroma / 2, 1 + chroma], maxX = sw - 1.001, maxY = sh - 1.001;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const k = j * w + i, cv = map.cov[k]; if (cv <= 0) continue;
      const o = k * 4;
      for (let ch = 0; ch < 3; ch++) {
        let sx = i + m + 0.5 + map.dx[k] * sc[ch] - 0.5, sy = j + m + 0.5 + map.dy[k] * sc[ch] - 0.5;
        sx = sx < 0 ? 0 : sx > maxX ? maxX : sx; sy = sy < 0 ? 0 : sy > maxY ? maxY : sy;
        const x0 = sx | 0, y0 = sy | 0, fx = sx - x0, fy = sy - y0, p = (y0 * sw + x0) * 4 + ch;
        const top = src[p] + (src[p + 4] - src[p]) * fx, bot = src[p + sw * 4] + (src[p + sw * 4 + 4] - src[p + sw * 4]) * fx;
        od[o + ch] = top + (bot - top) * fy;
      }
      od[o + 3] = cv * 255;
    }
    og.putImageData(out, 0, 0);
    // lift: shadow under the lens (drawn before the lens so the lens sits on it)
    if (shadow > 0) { c.save(); c.shadowColor = `rgba(0,0,0,${shadow})`; c.shadowBlur = Math.min(w, h) * 0.18; c.shadowOffsetY = Math.min(w, h) * 0.06; c.fillStyle = '#000'; rrect(c, x + 2, y + 2, w - 4, h - 4, r); c.fill(); c.restore(); }
    c.drawImage(og.canvas, x, y);
    c.save(); rrect(c, x, y, w, h, r); c.clip();
    c.fillStyle = tint; c.fillRect(x, y, w, h);
    if (shade > 0) { const g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.65, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(0,0,0,${shade})`); c.fillStyle = g; c.fillRect(x, y, w, h); }
    if (specular > 0) { // a soft sheen across the top third, brightest near the top-left
      const g = c.createRadialGradient(x + w * 0.28, y - h * 0.2, 0, x + w * 0.28, y - h * 0.2, Math.min(w, h) * 0.95);
      g.addColorStop(0, `rgba(255,255,255,${specular * 0.32})`); g.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = g; c.fillRect(x, y, w, h);
    }
    c.restore();
    const lw = Math.max(1, Math.min(W, H) / 900);
    const rg = c.createLinearGradient(x, y, x + w * 0.6, y + h * 1.2);
    rg.addColorStop(0, `rgba(255,255,255,${Math.min(1, rim * 1.8)})`); rg.addColorStop(0.35, `rgba(255,255,255,${rim * 0.35})`);
    rg.addColorStop(0.7, `rgba(255,255,255,${rim * 0.2})`); rg.addColorStop(1, `rgba(255,255,255,${rim * 1.2})`);
    c.strokeStyle = rg; c.lineWidth = lw * 1.5; rrect(c, x + lw * 0.75, y + lw * 0.75, w - lw * 1.5, h - lw * 1.5, r - lw); c.stroke();
    if (specular > 0) { // the specular streak just inside the top edge
      c.save(); rrect(c, x, y, w, h, r); c.clip();
      const sg2 = c.createLinearGradient(x, 0, x + w, 0); sg2.addColorStop(0, 'rgba(255,255,255,0)'); sg2.addColorStop(0.25, `rgba(255,255,255,${specular * 0.7})`); sg2.addColorStop(0.6, 'rgba(255,255,255,0)');
      c.strokeStyle = sg2; c.lineWidth = lw * 2.2; rrect(c, x + lw * 3, y + lw * 3, w - lw * 6, h - lw * 6, r - lw * 3); c.stroke(); c.restore();
    }
  }

  // ---------- 5. aurora ----------
  // Three looks, all per-pixel fields of t painted at 1/res size, upscaled, then light leaks and grain on top:
  //   mode 'curtain' (default)  real aurora: folded curtains with a bright lower edge, vertical rays rising and
  //                             fading, the colour shifting with height (colors[0] at the edge -> colors[1..] above)
  //   mode 'breath'             one soft form with a domain-warped edge that breathes every `breath` s, a lit rim
  //                             and slow inner flow: a calm "presence" for an assistant, a wellness brand, an end card
  //   mode 'fields'             the old soft blobs (the stock AI gradient: only when a style asks for exactly that)
  // leak 0..1 adds two warm light leaks drifting in from the frame edges; grain 0.03-0.05 keeps gradients from banding.
  const IH = (x, y, s) => { let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 1013904223)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  function vn(x, y, s) {
    const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
    const a = IH(xi, yi, s), b = IH(xi + 1, yi, s), c0 = IH(xi, yi + 1, s), d = IH(xi + 1, yi + 1, s);
    return a + (b - a) * u + (c0 - a) * v + (a - b - c0 + d) * u * v;
  }
  const fbm = (x, y, s, oct = 3) => { let a = 0.5, sum = 0, nrm = 0; for (let i = 0; i < oct; i++) { sum += a * vn(x, y, s + i * 31); nrm += a; x = x * 2.03 + 17.1; y = y * 2.03 + 7.7; a *= 0.5; } return sum / nrm; };
  const rgb01 = col => M.hex(col);
  function aurora(c, t, o = {}) {
    if ((o.mode || 'curtain') === 'fields') return auroraFields(c, t, o);
    const { colors = ['#36e0a0', '#2f7bff', '#b03aff'], base = '#05060a', period = 30, amp = 1, gain = 1, res = 6, seed = 'aurora', breath = 6.5,
      cx = 0.5, cy = 0.52, radius = 0.3, leak = 0, leakColor = '#ffb070', grain = (window.VIDEO && VIDEO.grain > 0) ? 0.012 : 0.04, x = 0, y = 0, mode = 'curtain' } = o;
    const [W, H] = size(c), w = o.w ?? W, h = o.h ?? H;
    const gw = Math.ceil(w / res), gh = Math.ceil(h / res), ar = gw / gh, g = scratch('aurora:px', gw, gh, true);
    const im = g.createImageData(gw, gh), d = im.data, S = Math.floor(hash(seed) * 1e6), tau = (t / period) * 6;
    const B = rgb01(base), C = colors.map(rgb01), nC = C.length;
    const colAt = (q, out) => { q = clamp(q) * (nC - 1); const i = Math.min(nC - 2, Math.floor(q)), f = q - i; for (let k = 0; k < 3; k++) out[k] = C[i][k] + (C[i + 1][k] - C[i][k]) * f; return out; };
    const tmp = [0, 0, 0];
    const bre = 1 + 0.045 * Math.sin((t / breath) * TAU) * amp;   // breath: a slow in-out of the whole form
    for (let j = 0; j < gh; j++) {
      const v = j / gh;
      for (let i = 0; i < gw; i++) {
        const u = i / gw; let r = 0, gg = 0, b = 0;
        if (mode === 'breath') {
          const px = (u - cx) * ar, py = v - cy, dist = Math.hypot(px, py), ang = Math.atan2(py, px);
          const edge = radius * bre * (1 + 0.16 * amp * (fbm(Math.cos(ang) * 1.3 + tau * 0.35, Math.sin(ang) * 1.3 - tau * 0.25, S) - 0.5) * 2);
          const q = dist / edge;
          const flow = fbm(px * 3 + tau * 0.3, py * 3 - tau * 0.2, S + 5);                  // slow inner currents
          const body = Math.pow(1 - M.smooth(clamp(q / 1.08)), 0.75) * (0.5 + 0.7 * flow);
          const rim = Math.exp(-(((q - 1) / 0.09) ** 2)) * 0.32, halo = Math.exp(-Math.max(0, q - 1) / 0.3) * 0.2;
          colAt(clamp(q * 0.95 + (flow - 0.5) * 0.35), tmp);
          const k = (body + rim + halo) * gain; r = tmp[0] * k; gg = tmp[1] * k; b = tmp[2] * k;
        } else {
          for (let L = 0; L < 3; L++) {
            const wu = u * ar * 0.9 + 0.38 * amp * fbm(u * 1.1 + L * 3.7, tau * 0.35 + L * 5.3, S + L);            // the fold
            const env = clamp((fbm(wu * 0.75 + tau * 0.18, L * 2.1, S + 40 + L) - 0.34) * 3.2);                  // curtain segments
            if (env <= 0) continue;
            const yc = 0.5 + 0.09 * L + 0.2 * amp * (fbm(wu * 1.5 + tau * 0.28, L * 3.1, S + 80 + L) - 0.5) * 2;   // lower edge
            const dy = yc - v, hgt = 0.24 + 0.08 * L;
            const rays = 0.3 + 0.7 * vn(wu * 34 + tau * 0.9, L * 9 + tau * 0.2, S + 120 + L) ** 2;
            const I = dy >= 0 ? rays * Math.exp(-dy / hgt) * 1.2 + Math.exp(-dy / 0.012) * 0.9 : Math.exp(dy / 0.035) * 0.75;   // rays fade up; a lit lower hem that blurs down
            colAt(clamp(dy / (hgt * 2.2)) * (0.6 + 0.4 * (L / 2)), tmp);
            const k = I * env * (L === 0 ? 1.2 : 0.7) * gain; r += tmp[0] * k; gg += tmp[1] * k; b += tmp[2] * k;
          }
          const sky = 0.06 * (1 - v);   // a faint lift toward the top: night sky, not flat black
          r += C[nC - 1][0] * sky; gg += C[nC - 1][1] * sky; b += C[nC - 1][2] * sky;
        }
        // soft shoulder: bright overlaps run to light, never clip to a flat patch
        const o4 = (j * gw + i) * 4;
        d[o4] = 255 * (B[0] + (1 - B[0]) * (1 - Math.exp(-r * 1.6)));
        d[o4 + 1] = 255 * (B[1] + (1 - B[1]) * (1 - Math.exp(-gg * 1.6)));
        d[o4 + 2] = 255 * (B[2] + (1 - B[2]) * (1 - Math.exp(-b * 1.6)));
        d[o4 + 3] = 255;
      }
    }
    g.putImageData(im, 0, 0);
    const mid = scratch('aurora:mid', w / 2, h / 2, true); mid.imageSmoothingQuality = 'high'; mid.filter = `blur(${Math.max(1, res * 0.35)}px)`;
    mid.drawImage(g.canvas, 0, 0, gw, gh, 0, 0, mid.canvas.width, mid.canvas.height);
    // the blur leaves the buffer's edges partly transparent: lay the base colour under it, or whatever was on the
    // canvas (or a layer below it) shows through at the frame's border
    c.save(); c.fillStyle = base; c.fillRect(x, y, w, h); c.imageSmoothingQuality = 'high'; c.drawImage(mid.canvas, 0, 0, mid.canvas.width, mid.canvas.height, x, y, w, h); c.restore();
    if (leak > 0) lightLeak(c, t, { amount: leak, color: leakColor, seed, x, y, w, h });
    if (grain > 0) FX.grain(c, t, grain, { x, y, w, h });
  }
  // two warm leaks drifting in from the frame edges (screen blend): the light of a lens, not a colour field
  function lightLeak(c, t, { amount = 0.5, color = '#ffb070', seed = 'leak', x = 0, y = 0, w = null, h = null, period = 14 } = {}) {
    const [W, H] = size(c); w = w ?? W; h = h ?? H;
    const r = rng(seed + ':leak'), ph = (t / period) * TAU;
    c.save(); c.globalCompositeOperation = 'screen';
    for (let k = 0; k < 2; k++) {
      const side = k ? 1 : 0, a1 = r() * TAU, lx = x + w * (side ? 1.02 : -0.02), ly = y + h * (0.25 + 0.5 * r() + 0.12 * Math.sin(ph + a1));
      const rad = Math.max(w, h) * (0.42 + 0.1 * Math.sin(ph * 0.7 + a1)), pulse = 0.75 + 0.25 * Math.sin(ph * 1.3 + a1);
      const gr = c.createRadialGradient(lx, ly, 0, lx, ly, rad);
      gr.addColorStop(0, M.mixColor(color, '#ffffff', 0.4, 0.8 * amount * pulse)); gr.addColorStop(0.3, M.mixColor(color, color, 0, 0.32 * amount * pulse)); gr.addColorStop(1, M.mixColor(color, color, 0, 0));
      c.fillStyle = gr; c.fillRect(x, y, w, h);
    }
    c.restore();
  }
  function auroraFields(c, t, { colors = ['#3a1c71', '#d76d77', '#ffaf7b'], base = '#07070a', period = 30, amp = 1, blur = 0.16, alpha = 0.85, grain = 0.04, seed = 'aurora', x = 0, y = 0, w = null, h = null } = {}) {
    const [W, H] = size(c); w = w ?? W; h = h ?? H;
    const k = 8, g = scratch('aurora', Math.ceil(w / k), Math.ceil(h / k)), gw = g.canvas.width, gh = g.canvas.height, sh = Math.min(gw, gh);
    g.fillStyle = base; g.fillRect(0, 0, gw, gh);
    g.filter = `blur(${Math.round(blur * sh)}px)`; g.globalCompositeOperation = 'screen';
    const ph = (t / period) * TAU;
    colors.forEach((col, i) => {
      const r = rng(`${seed}:${i}`), a1 = r() * TAU, a2 = r() * TAU, f1 = 1 + (i % 2), f2 = 2 + (i % 3);
      const cx = gw * (0.2 + 0.6 * ((i + 0.5) / colors.length) + amp * (0.16 * Math.sin(ph * f1 + a1) + 0.07 * Math.sin(ph * f2 + a2)));
      const cy = gh * (0.45 + amp * (0.22 * Math.cos(ph * f1 + a2) + 0.08 * Math.sin(ph * f2 + a1)) + (r() - 0.5) * 0.3);
      const rad = sh * (0.32 + 0.18 * r()) * (1 + 0.08 * Math.sin(ph * f2 + a1));
      g.globalAlpha = alpha; g.fillStyle = col; g.beginPath(); g.ellipse(cx, cy, rad * 1.35, rad, Math.sin(ph + a1) * 0.6, 0, TAU); g.fill();
    });
    c.save(); c.imageSmoothingQuality = 'high'; c.drawImage(g.canvas, 0, 0, gw, gh, x, y, w, h); c.restore();
    if (grain > 0) FX.grain(c, t, grain, { x, y, w, h });
  }
  // film grain / dither: a cached 256 px noise tile at a new offset every frame. For film grain prefer VIDEO.grain
  // (added at encode: smaller files, faster blur averaging); use this for local texture or a dither under gradients.
  function grain(c, t, amount = 0.04, { x = 0, y = 0, w = null, h = null, fps = 60, mode = 'overlay' } = {}) {
    const [W, H] = size(c); w = w ?? W; h = h ?? H;
    const tile = memo('grain:tile', () => {
      const cv = mkCanvas(256, 256), g = cv.getContext('2d'), im = g.createImageData(256, 256), r = rng('grain');
      for (let i = 0; i < im.data.length; i += 4) { const v = 128 + (r() + r() + r() - 1.5) * 170; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255; }
      g.putImageData(im, 0, 0); return cv;
    });
    const f = Math.round(t * fps), ox = Math.floor(hash(f * 1.3 + 0.1) * 256), oy = Math.floor(hash(f * 2.7 + 0.2) * 256);
    c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.globalAlpha = amount; c.globalCompositeOperation = mode;
    c.fillStyle = c.createPattern(tile, 'repeat'); c.translate(-ox, -oy); c.fillRect(x + ox, y + oy, w, h); c.restore();
  }

  // ---------- 6. resample morph ----------
  // Any two closed outlines (arrays of [x, y]) -> the in-between at progress p. Both are resampled to N points evenly
  // spaced by arc length; B's start index (and winding) is chosen to minimise travel, so the shape doesn't twist.
  function resample(pts, N = 240) {
    const n = pts.length, cum = [0];
    for (let i = 1; i <= n; i++) { const a = pts[i - 1], b = pts[i % n]; cum.push(cum[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1])); }
    const total = cum[n], out = []; let seg = 0;
    for (let k = 0; k < N; k++) {
      const d = (k / N) * total; while (seg < n - 1 && cum[seg + 1] < d) seg++;
      const a = pts[seg], b = pts[(seg + 1) % n], f = (d - cum[seg]) / ((cum[seg + 1] - cum[seg]) || 1);
      out.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]);
    }
    return out;
  }
  const ALIGN = new Map();
  function align(A, B, N) {
    const key = A.length + ':' + B.length + ':' + N + ':' + A[0] + ':' + B[0] + ':' + A[A.length >> 1] + ':' + B[B.length >> 1];
    if (ALIGN.has(key)) return ALIGN.get(key);
    const a = resample(A, N), b0 = resample(B, N), cands = [b0, b0.slice().reverse()];
    const ca = a.reduce((s, p) => [s[0] + p[0] / N, s[1] + p[1] / N], [0, 0]);
    let best = null, bestD = Infinity;
    for (const b of cands) {
      const cb = b.reduce((s, p) => [s[0] + p[0] / N, s[1] + p[1] / N], [0, 0]);
      for (let k = 0; k < N; k++) {   // compare shapes centred, so a far-away target doesn't pick a random start
        let d = 0; for (let i = 0; i < N; i += 2) { const p = a[i], q = b[(i + k) % N], ex = p[0] - ca[0] - (q[0] - cb[0]), ey = p[1] - ca[1] - (q[1] - cb[1]); d += ex * ex + ey * ey; if (d > bestD) break; }
        if (d < bestD) { bestD = d; best = b.slice(k).concat(b.slice(0, k)); }
      }
    }
    const r = [a, best]; if (ALIGN.size > 200) ALIGN.clear(); ALIGN.set(key, r); return r;
  }
  function morph(A, B, p, N = 240) { const [a, b] = align(A, B, N); return a.map((q, i) => [q[0] + (b[i][0] - q[0]) * p, q[1] + (b[i][1] - q[1]) * p]); }

  // ---------- 7. text to particles ----------
  // curl noise from an analytic stream function: divergence-free swirl, cheap, deterministic
  function curl(x, y, t, f = 0.004) {
    const X = x * f, Y = y * f;
    // psi = sin(1.7X + .9t) cos(1.3Y - .7t) + .5 sin(2.3(X+Y) + 1.3t); curl = (dpsi/dy, -dpsi/dx)
    const dpy = -1.3 * Math.sin(1.7 * X + 0.9 * t) * Math.sin(1.3 * Y - 0.7 * t) + 0.5 * 2.3 * Math.cos(2.3 * (X + Y) + 1.3 * t);
    const dpx = 1.7 * Math.cos(1.7 * X + 0.9 * t) * Math.cos(1.3 * Y - 0.7 * t) + 0.5 * 2.3 * Math.cos(2.3 * (X + Y) + 1.3 * t);
    return [dpy, -dpx];
  }
  function sampleText(text, font, px, n, seed) {
    return memo(`ttp:${text}:${font}:${px}:${n}:${seed}`, () => {
      const f = font.replace('{}', px), m = mkCanvas(8, 8).getContext('2d'); m.font = f;
      const w = Math.ceil(m.measureText(text).width + px * 0.2), h = Math.ceil(px * 1.4), g = mkCanvas(w, h).getContext('2d', { willReadFrequently: true });
      g.font = f; g.textBaseline = 'middle'; g.textAlign = 'center'; g.fillStyle = '#fff'; g.fillText(text, w / 2, h / 2);
      const d = g.getImageData(0, 0, w, h).data, pts = [], step = Math.max(1, Math.round(px / 120));
      for (let y = 0; y < h; y += step) for (let x = 0; x < w; x += step) if (d[(y * w + x) * 4 + 3] > 140) pts.push([x - w / 2, y - h / 2]);
      const r = rng(seed); for (let i = pts.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [pts[i], pts[j]] = [pts[j], pts[i]]; }
      const out = []; for (let i = 0; i < n; i++) { const p = pts[i % pts.length]; out.push(i < pts.length ? p : [p[0] + (r() - 0.5) * step, p[1] + (r() - 0.5) * step]); }
      return { pts: out, w, h };
    });
  }
  // Particles fly in from `from` ('scatter' over the frame, or {x, y, r} a burst point) on staggered springs and
  // settle into the text; curl noise swirls them and fades out as each one lands. t1 (optional) sends them out again.
  function textToParticles(c, t, { text, font = '800 {}px sans-serif', px = 200, x, y, t0 = 0, t1 = null, n = 5000, seed = 'ttp', colors = ['#fff'],
    dot = null, spread = 0.55, from = 'scatter', swirl = 1, preset = { duration: 1.0, bounce: 0.06 } }) {
    const [W, H] = size(c), { pts } = sampleText(text, font, px, n, seed), r = rng(seed + ':p'), d = dot ?? Math.max(1.5, px / 90);
    const buckets = colors.map(() => []), cs = Math.min(W, H);
    for (let i = 0; i < n; i++) {
      const tx = x + pts[i][0], ty = y + pts[i][1];
      const sx = from === 'scatter' ? r() * W * 1.2 - W * 0.1 : from.x + (r() - 0.5) * (from.r || 10), sy = from === 'scatter' ? r() * H * 1.2 - H * 0.1 : from.y + (r() - 0.5) * (from.r || 10);
      const delay = spread * (0.65 * ((pts[i][0] / (px * text.length * 0.6)) + 0.5) + 0.35 * r()), ci = Math.floor(r() * colors.length), sz = d * (0.7 + 0.6 * r());
      const ex = r() * TAU, er = 0.3 + r() * 0.7;
      let p = spring(t - t0 - delay, preset), px_ = sx + (tx - sx) * p, py_ = sy + (ty - sy) * p;
      const fade = (1 - clamp(p)) ** 2;
      let [cx, cy] = curl(px_, py_, t - t0 + i * 1e-4);
      px_ += cx * cs * 0.08 * swirl * fade; py_ += cy * cs * 0.08 * swirl * fade;
      if (t1 != null && t > t1) { // leave: drift outward on the same field, accelerating
        const q = clamp((t - t1 - delay * 0.4) / 0.9), e = q * q;
        const [ux, uy] = curl(tx, ty, t1 - t0 + 2);
        px_ += (Math.cos(ex) * er + ux * 0.6) * cs * 0.6 * e; py_ += (Math.sin(ex) * er + uy * 0.6) * cs * 0.6 * e;
        if (q >= 1) continue;
      }
      if (t - t0 - delay < 0 && from !== 'scatter') continue;
      buckets[ci].push(px_, py_, sz);
    }
    buckets.forEach((b, ci) => { c.fillStyle = colors[ci]; c.beginPath(); for (let i = 0; i < b.length; i += 3) c.rect(b[i] - b[i + 2] / 2, b[i + 1] - b[i + 2] / 2, b[i + 2], b[i + 2]); c.fill(); });
  }

  // ---------- 8. light layer with bloom ----------
  // draw(g) paints light (and black occluders) into a transparent layer; it is added to c with 'lighter', then
  // 1/4 and 1/16 copies, blurred, are added on top: glow that reads as light, not as a drop shadow.
  function lightLayer(c, draw, { bloom = [4, 16], strength = [0.9, 0.75], radius = [3, 4], core = 1, key = 'light' } = {}) {
    const [W, H] = size(c), g = scratch(key, W, H); draw(g);
    c.save(); c.globalCompositeOperation = 'lighter';
    if (core > 0) { c.globalAlpha = core; c.drawImage(g.canvas, 0, 0); }
    bloom.forEach((f, i) => {
      const s = scratch(`${key}:${f}`, W / f, H / f); s.imageSmoothingQuality = 'high'; s.filter = `blur(${radius[i] ?? 3}px)`;
      s.drawImage(g.canvas, 0, 0, W, H, 0, 0, s.canvas.width, s.canvas.height);
      c.globalAlpha = strength[i] ?? 0.6; c.imageSmoothingQuality = 'high'; c.drawImage(s.canvas, 0, 0, s.canvas.width, s.canvas.height, 0, 0, W, H);
    });
    c.restore();
  }

  // ---------- 9. glitch ----------
  // Channel split + seeded horizontal slice shifts on whatever is on c. Each glitch state is held 2-4 frames
  // (lengths seeded from t0), so it reads as a broken signal, not per-frame static. amount 0..1 (drive with hitPulse).
  function glitch(c, t, { amount = 1, t0 = 0, seed = 'glitch', fps = 60, split = 8, slices = 5, shift = 0.06 } = {}) {
    if (amount <= 0.002) return;
    const [W, H] = size(c);
    let f = Math.max(0, Math.floor((t - t0) * fps)), i = 0, s0 = 0; while (true) { const len = 2 + Math.floor(hash(`${seed}:len:${i}`) * 3); if (s0 + len > f) break; s0 += len; i++; }
    const r = rng(`${seed}:${i}`), src = scratch('glitch:src', W, H); src.drawImage(c.canvas, 0, 0);
    const chan = (col, k) => { const b = scratch('glitch:' + k, W, H); b.drawImage(src.canvas, 0, 0); b.globalCompositeOperation = 'multiply'; b.fillStyle = col; b.fillRect(0, 0, W, H); return b.canvas; };
    const d = split * amount * (0.5 + r()), dy = (r() - 0.5) * split * amount * 0.4;
    c.save(); c.globalCompositeOperation = 'copy'; c.drawImage(chan('#f00', 'r'), -d, dy); c.globalCompositeOperation = 'lighter'; c.drawImage(chan('#0f0', 'g'), 0, 0); c.drawImage(chan('#00f', 'b'), d, -dy); c.restore();
    const split2 = scratch('glitch:mix', W, H); split2.drawImage(c.canvas, 0, 0);
    const ns = Math.round(slices * (0.6 + 0.8 * r()));
    for (let k = 0; k < ns; k++) {
      const sy = Math.floor(r() * H), sh = Math.ceil(H * (0.01 + 0.09 * r() * r())), sx = (r() - 0.5) * 2 * shift * W * amount;
      c.drawImage(split2.canvas, 0, sy, W, sh, sx, sy, W, sh);
      if (r() < 0.3 * amount) { c.save(); c.globalCompositeOperation = 'difference'; c.globalAlpha = 0.5 * amount; c.fillStyle = '#fff'; c.fillRect(0, sy, W, Math.max(1, sh * 0.15)); c.restore(); }
    }
  }

  // ---------- 10. boil ----------
  // a random stream reseeded `hz` times a second, per element key: moving one element never re-rolls the others
  const boil = (key, t, hz = 12) => rng(`${key}:${Math.floor(t * hz + 1e-6)}`);
  function boilPts(pts, key, t, amp = 2, hz = 12) { const r = boil(key, t, hz); return pts.map(([x, y]) => [x + (r() - 0.5) * 2 * amp, y + (r() - 0.5) * 2 * amp]); }
  const onTwos = (t, fps = 24) => Math.floor(t * fps / 2 + 1e-6) * 2 / fps;

  // ---------- 11. hitPulse ----------
  // 0 before the cue, peaks `attack` after it (2 frames), decays with tau (about 5 frames). cue may be an array.
  function hitPulse(t, cue, { attack = 2 / 60, tau = 5 / 60 } = {}) {
    if (Array.isArray(cue)) return cue.reduce((m, q) => Math.max(m, hitPulse(t, q, { attack, tau })), 0);
    const dt = t - cue; if (dt < 0) return 0;
    return dt < attack ? M.smooth(dt / attack) : Math.exp(-(dt - attack) / tau);
  }

  // ---------- 12. cursor ----------
  // path: [[time, x, y], ...] targets (track springs, so retargeting never kinks); the cursor travels on `preset`,
  // so put each move ~0.35 s before its click and it arrives 2-3 frames early. clicks: [time]; holds: [[down, up]].
  const CUR = 'M0,0 L0,23 L5.6,17.6 L9.4,26.4 L13.2,24.8 L9.5,16.2 L17,16.2 Z';
  function cursorState(t, { path, clicks = [], holds = [], preset = { duration: 0.42, bounce: 0.06 } }) {
    const [x, y] = M.track(t, path.map(([kt, px, py, pr]) => [kt, [px, py], pr]), preset);
    let down = holds.some(([a, b]) => t >= a && t <= b), press = 0;
    for (const q of clicks) { const dt = t - q; if (dt >= 0 && dt < 3 / 60) down = true; if (dt >= 0) press = Math.max(press, dt < 3 / 60 ? 1 : Math.exp(-(dt - 3 / 60) / 0.06)); }
    for (const [a, b] of holds) { if (t >= a) press = Math.max(press, t <= b ? M.spring(t - a, M.S.snappy) : 1 - M.spring(t - b, M.S.snappy)); }
    return { x, y, down, press: clamp(press) };
  }
  function cursor(c, t, o) {
    const st = cursorState(t, o), s = (o.size || 1) * (1 - 0.06 * st.press);
    for (const q of o.ring === false ? [] : o.clicks || []) { // click ring (ring: false = none; the arrow still squashes)
      const dt = t - q; if (dt < 0 || dt > 0.45) continue; const p = ease.out(dt / 0.45);
      c.save(); c.strokeStyle = o.ring || 'rgba(255,255,255,0.7)'; c.globalAlpha = 1 - p; c.lineWidth = 2 * (o.size || 1);
      c.beginPath(); c.arc(st.x, st.y, (6 + 26 * p) * (o.size || 1), 0, TAU); c.stroke(); c.restore();
    }
    c.save(); c.translate(st.x, st.y); c.scale(s, s);
    const p = new Path2D(CUR); c.shadowColor = 'rgba(0,0,0,0.35)'; c.shadowBlur = 6; c.shadowOffsetY = 2;
    c.fillStyle = o.color || '#111'; c.fill(p); c.shadowColor = 'transparent'; c.lineJoin = 'round'; c.lineWidth = 1.6; c.strokeStyle = o.outline || '#fff'; c.stroke(p);
    c.restore();
    return st;
  }
  // direct manipulation: between grab (t0) and release (t1) the value moves 1:1 with follow(t) (the cursor), with no
  // jump at the grab; after release it springs from wherever it was to `rest` (or `to`). Numbers or [x, y].
  function drag(t, { t0, t1, follow, rest, to = null, preset = { duration: 0.55, bounce: 0.25 } }) {
    if (t < t0) return rest;
    const g0 = follow(t0), held = tt => add(rest, sub(follow(tt), g0));
    if (t <= t1) return held(t);
    return mix(held(t1), to ?? rest, spring(t - t1, M.S[preset] || preset));
  }
  const add = (a, b) => typeof a === 'number' ? a + b : a.map((v, i) => v + b[i]);
  const sub = (a, b) => typeof a === 'number' ? a - b : a.map((v, i) => v - b[i]);

  // ---------- 13. scrambleNumber ----------
  // glyph noise that locks into `text` one character at a time (left to right by default), a lock every `step` s
  // (a 16th note at 120 BPM = 0.125). Non-digits (comma, %, $) are fixed from the start. Returns the string.
  // noise: the characters shown while a digit is unresolved (default: random digits). In a data film random digits read
  // as real values ("$7.4T"), so pass noise: '–' (or '#%&') to show only placeholders, never a number that isn't true.
  // before: what shows before t0 - lead (default zeros; with noise set, the placeholders).
  function scrambleNumber(t, { t0, text, step = 0.07, hz = 30, seed = 'scr', glyphs = '0123456789', order = 'ltr', lead = 0.25, noise = null, before = null }) {
    const s = String(text), idx = [...s].map((ch, i) => i).filter(i => glyphs.includes(s[i])), out = [...s], nz = noise ?? glyphs;
    if (t < t0 - lead) return before ?? (noise ? [...s].map((ch, i) => idx.includes(i) ? nz[0] : ch).join('') : s.replace(/[0-9]/g, '0'));
    const q = Math.floor(t * hz + 1e-6), seq = order === 'rtl' ? idx.slice().reverse() : idx;
    seq.forEach((i, k) => { if (t < t0 + k * step) out[i] = nz[Math.floor(hash(`${seed}:${i}:${q}`) * nz.length)]; });
    return out.join('');
  }
  // draw a string in fixed-width cells so scrambling digits never jitter the line; returns its width
  function drawTabular(c, str, x, y, { cell = null, align = 'left', locked = null } = {}) {
    const w = cell ?? c.measureText('0').width, chars = [...str], ws = chars.map(ch => /[0-9]/.test(ch) ? w : c.measureText(ch).width);
    const total = ws.reduce((a, b) => a + b, 0); let px = align === 'center' ? x - total / 2 : align === 'right' ? x - total : x;
    const ta = c.textAlign, a0 = c.globalAlpha; c.textAlign = 'center';
    chars.forEach((ch, i) => { if (locked) c.globalAlpha = a0 * locked(i); c.fillText(ch, px + ws[i] / 2, y); px += ws[i]; });
    c.textAlign = ta; c.globalAlpha = a0; return total;
  }

  // ---------- 14. lightReveal ----------
  // draw(g) paints the subject (type, a logo) into a mask. Before the sweep it sits at `dim`; a slanted band of light
  // crosses it in `dur` (<= 1.3 s) on the camera curve, leaving it fully lit; the band itself adds a glint
  // (`band` = its width as a fraction of the box, keep <= 0.2).
  function lightReveal(c, t, { t0, dur = 1.1, x, y, w, h, draw, angle = 18, band = 0.18, glint = 0.85, dim = 0.1, color = '#fff', key = 'reveal' }) {
    const [W, H] = size(c), p = ease.cam(clamp((t - t0) / dur));
    if (p >= 1) { c.save(); draw(c); c.restore(); return; }
    const m = scratch(key + ':m', W, H); draw(m);
    const a = angle * Math.PI / 180, dx = Math.cos(a), dy = Math.sin(a), span = w * dx + h * Math.abs(dy), bw = band * span;
    const pos = -bw + (span + 2 * bw) * p, ox = x, oy = dy < 0 ? y + h : y;
    const grad = (g, stops) => { const gr = g.createLinearGradient(ox + dx * pos - dx * bw, oy + dy * pos - dy * bw, ox + dx * pos + dx * bw, oy + dy * pos + dy * bw); stops.forEach(([o, col]) => gr.addColorStop(o, col)); return gr; };
    c.save(); c.globalAlpha = dim; c.drawImage(m.canvas, 0, 0); c.restore();
    const lit = scratch(key + ':l', W, H); lit.drawImage(m.canvas, 0, 0); lit.globalCompositeOperation = 'destination-in';
    lit.fillStyle = grad(lit, [[0, 'rgba(0,0,0,1)'], [0.5, 'rgba(0,0,0,0.6)'], [1, 'rgba(0,0,0,0)']]); lit.fillRect(0, 0, W, H);
    c.drawImage(lit.canvas, 0, 0);
    const gl = scratch(key + ':g', W, H); gl.drawImage(m.canvas, 0, 0); gl.globalCompositeOperation = 'source-in';
    gl.fillStyle = grad(gl, [[0, 'rgba(255,255,255,0)'], [0.5, color], [1, 'rgba(255,255,255,0)']]); gl.fillRect(0, 0, W, H);
    c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = glint; c.drawImage(gl.canvas, 0, 0); c.restore();
  }

  // ---------- 15. toast caption ----------
  // A caption as a UI toast: rises with one small overshoot (back 1.3), sits, and leaves by moving down and shrinking
  // (a designed exit, not a fade). (x, y) = bottom centre. Returns the pill's rect.
  function toast(c, t, { t0, t1 = null, text, x, y, px = 28, font = '600 {}px sans-serif', bg = 'rgba(24,24,28,0.92)', ink = '#f4f2ec', accent = '#34c759', icon = 'check' }) {
    if (t < t0) return null;
    const pin = back(clamp((t - t0) / 0.38)), pout = t1 != null && t > t1 ? ease.in(clamp((t - t1) / 0.28)) : 0;
    if (pout >= 1) return null;
    c.save(); c.font = font.replace('{}', px);
    const tw = c.measureText(text).width, ih = px * 1.05, pad = px * 0.7, hh = px * 2.1, ww = tw + pad * 2 + (icon ? ih + px * 0.45 : 0);
    const oy = (1 - pin) * hh * 0.9 + pout * hh * 0.7, s = (0.92 + 0.08 * pin) * (1 - 0.06 * pout);
    c.globalAlpha = clamp(pin * 3) * (1 - pout);
    c.translate(x, y - hh / 2 + oy); c.scale(s, s);
    c.shadowColor = 'rgba(0,0,0,0.35)'; c.shadowBlur = px; c.shadowOffsetY = px * 0.3;
    c.fillStyle = bg; rrect(c, -ww / 2, -hh / 2, ww, hh, hh / 2); c.fill(); c.shadowColor = 'transparent';
    c.strokeStyle = 'rgba(255,255,255,0.08)'; c.lineWidth = 1; c.stroke();
    let tx = -ww / 2 + pad;
    if (icon) {
      const ip = M.spring(t - t0 - 0.12, M.S.playful), cx = tx + ih / 2;
      c.fillStyle = accent; c.beginPath(); c.arc(cx, 0, ih / 2 * ip, 0, TAU); c.fill();
      if (icon === 'check') { c.strokeStyle = '#fff'; c.lineWidth = px * 0.12; c.lineCap = 'round'; c.lineJoin = 'round'; const k = ih * 0.22 * ip; c.beginPath(); c.moveTo(cx - k, 0); c.lineTo(cx - k * 0.25, k * 0.8); c.lineTo(cx + k * 1.1, -k * 0.75); c.stroke(); }
      tx += ih + px * 0.45;
    }
    c.fillStyle = ink; c.textBaseline = 'middle'; c.fillText(text, tx, px * 0.04);
    c.restore();
    return { x, y: y + oy, w: ww * s, h: hh * s };
  }

  // ---------- 16. perspective (fake 3D) ----------
  // project a camera-space point (x right, y down, z away from the viewer) with focal length f around (cx, cy)
  const project = ([x, y, z], { cx = 0, cy = 0, f = 1200 } = {}) => { const s = f / (f + z); return { x: cx + x * s, y: cy + y * s, s }; };
  // dark-keynote 2.5D camera: scale of a layer at depth z (0 = screen plane, + towards the viewer) when the camera zoom is `zoom`
  const camScale = (zoom, z) => 1 / (1 / zoom - z);
  // A ring of n cards seen from the front, rotated by `angle` (radians). draw(g, i, w, h) paints card i once (cached
  // by key) unless animated: true. Cards are strip-rendered so each one is a true trapezoid; far cards fade into
  // `fog`; each gets a floor reflection (a flipped copy at `reflect` alpha fading over `fade` of its height).
  function carousel(c, t, { cx, cy, radius, angle = 0, n = 7, cardW, cardH, f = 1600, draw, key = 'car', animated = false, reflect = 0.25, fade = 0.45,
    gap = 0.012, fog = null, fogAmt = 0.55, strips = 40 }) {
    const [W, H] = size(c), cards = [];
    for (let i = 0; i < n; i++) {
      const th = angle + (i / n) * TAU, px = radius * Math.sin(th), pz = radius - radius * Math.cos(th);
      const nz = -Math.cos(th);  // facing the viewer when nz < 0 (cards face outward)
      if (nz > -0.05) continue;
      cards.push({ i, th, px, pz });
    }
    cards.sort((a, b) => b.pz - a.pz);
    for (const cd of cards) {
      const face = animated ? (() => { const g = scratch(`${key}:face`, cardW, cardH); draw(g, cd.i, cardW, cardH); return g.canvas; })()
        : memo(`${key}:${cd.i}:${cardW}x${cardH}`, () => { const cv = mkCanvas(cardW, cardH); draw(cv.getContext('2d'), cd.i, cardW, cardH); return cv; });
      const ax = Math.cos(cd.th), az = Math.sin(cd.th), col = [];
      for (let k = 0; k <= strips; k++) { const u = k / strips - 0.5, wx = cd.px + ax * u * cardW, wz = cd.pz + az * u * cardW, s = f / (f + wz); col.push({ x: cx + wx * s, s }); }
      const yAt = (s, v) => cy + v * cardH * s;
      const drawStrips = (g, flip) => {
        for (let k = 0; k < strips; k++) {
          const a = col[k], b = col[k + 1], s = (a.s + b.s) / 2, x0 = Math.min(a.x, b.x), x1 = Math.max(a.x, b.x) + 0.6;
          const top = yAt(s, -0.5), bot = yAt(s, 0.5), su = (k / strips) * cardW, sw = cardW / strips + 0.5;
          if (!flip) g.drawImage(face, su, 0, Math.min(sw, cardW - su), cardH, x0, top, x1 - x0, bot - top);
          else { g.save(); g.translate(0, bot + (bot - top) * gap); g.scale(1, -1); g.drawImage(face, su, 0, Math.min(sw, cardW - su), cardH, x0, -(bot - top), x1 - x0, bot - top); g.restore(); }
        }
      };
      const sMid = col[strips >> 1].s, bot = yAt(sMid, 0.5), hh = cardH * sMid;
      if (reflect > 0) {
        const g = scratch(`${key}:refl`, W, H); drawStrips(g, true);
        g.globalCompositeOperation = 'destination-in'; const gr = g.createLinearGradient(0, bot, 0, bot + hh * fade);
        gr.addColorStop(0, `rgba(0,0,0,${reflect})`); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, bot, W, hh);
        c.drawImage(g.canvas, 0, 0);
      }
      drawStrips(c, false);
      if (fog) { // depth: far cards sink into the background colour
        const k = clamp(cd.pz / (2 * radius)) * fogAmt; c.save(); c.globalAlpha = k; c.fillStyle = fog;
        c.beginPath(); c.moveTo(col[0].x, yAt(col[0].s, -0.5)); c.lineTo(col[strips].x, yAt(col[strips].s, -0.5)); c.lineTo(col[strips].x, yAt(col[strips].s, 0.5)); c.lineTo(col[0].x, yAt(col[0].s, 0.5)); c.closePath(); c.fill();
        c.restore();
      }
    }
  }

  // ---------- 17. snapGrid ----------
  // Tiles drift loose (seeded positions, tilts, scales), then snap into a cols x rows grid on snappy springs, from
  // the centre out, starting at t0. draw(g, i, w, h) paints tile i centred on the origin. Grid lines draw on as they land.
  function snapGrid(c, t, { t0, cols, rows, x, y, w, h, gap = 0.02, draw, seed = 'grid', stagger = 0.03, scatter = 1, preset = { duration: 0.42, bounce: 0.14 }, lines = 'rgba(255,255,255,0.12)' }) {
    const [W, H] = size(c), gx = w * gap, cw = (w - gx * (cols - 1)) / cols, ch = (h - gx * (rows - 1)) / rows, cells = [];
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const k = j * cols + i, r = rng(`${seed}:${k}`), tx = x + i * (cw + gx) + cw / 2, ty = y + j * (ch + gx) + ch / 2;
      const d = Math.hypot(i - (cols - 1) / 2, j - (rows - 1) / 2);
      cells.push({ k, tx, ty, sx: tx + (r() - 0.5) * W * 0.55 * scatter, sy: ty + (r() - 0.5) * H * 0.6 * scatter, sr: (r() - 0.5) * 0.9 * scatter, ss: 0.55 + r() * 0.5, delay: d * stagger + r() * stagger, ph: r() * TAU });
    }
    if (lines && t > t0) {
      const p = ease.out(clamp((t - t0) / 0.6)); c.save(); c.strokeStyle = lines; c.lineWidth = 1;
      for (let i = 1; i < cols; i++) { const lx = x + i * (cw + gx) - gx / 2; c.beginPath(); c.moveTo(lx, y - gx); c.lineTo(lx, y - gx + (h + 2 * gx) * p); c.stroke(); }
      for (let j = 1; j < rows; j++) { const ly = y + j * (ch + gx) - gx / 2; c.beginPath(); c.moveTo(x - gx, ly); c.lineTo(x - gx + (w + 2 * gx) * p, ly); c.stroke(); }
      c.restore();
    }
    for (const e of cells) {
      const p = spring(t - t0 - e.delay, preset), drift = (1 - clamp(p)) * Math.min(W, H) * 0.012;
      const px = lerp(e.sx, e.tx, p) + Math.sin(t * 1.3 + e.ph) * drift, py = lerp(e.sy, e.ty, p) + Math.cos(t * 1.1 + e.ph) * drift;
      c.save(); c.translate(px, py); c.rotate(lerp(e.sr, 0, p)); const s = lerp(e.ss, 1, p); c.scale(s, s); draw(c, e.k, cw, ch, p); c.restore();
    }
    return cells.map(e => ({ x: e.tx, y: e.ty, w: cw, h: ch }));
  }

  // ---------- 18. freeze ----------
  // freeze(t, at, dur): the time to paint with. Inside [at, at+dur] the picture holds at `at`; shift: true makes
  // the rest of the film resume where it stopped (it starts dur later), false skips ahead (time kept running).
  function freeze(t, at, dur, { shift = false } = {}) {
    if (t < at) return { t, on: false, k: 0 };
    if (t < at + dur) return { t: at, on: true, k: (t - at) / dur };
    return { t: shift ? t - dur : t, on: false, k: 1 };
  }
  // the colour of a freeze on whatever is on c: colour drains toward `sat` (0.45 = keeps about half), contrast lifts a
  // little, brightness stays (a dimmed freeze reads as a render error). A spotlight {x, y, r} keeps full colour.
  function freezeLook(c, amount, { spot = null, sat = 0.45, dim = 0, contrast = 0.1, soft = 0.08 } = {}) {
    if (amount <= 0) return;
    const [W, H] = size(c), g = scratch('freeze', W, H); g.drawImage(c.canvas, 0, 0);
    c.save(); c.filter = `saturate(${1 - amount * (1 - sat)}) contrast(${1 + contrast * amount}) brightness(${1 - dim * amount})`; c.globalCompositeOperation = 'copy'; c.drawImage(g.canvas, 0, 0); c.restore();
    if (spot) {
      const m = scratch('freeze:spot', W, H); m.drawImage(g.canvas, 0, 0); m.globalCompositeOperation = 'destination-in';
      const gr = m.createRadialGradient(spot.x, spot.y, spot.r * (1 - soft), spot.x, spot.y, spot.r); gr.addColorStop(0, '#000'); gr.addColorStop(1, 'rgba(0,0,0,0)');
      m.fillStyle = gr; m.fillRect(0, 0, W, H); c.save(); c.globalAlpha = amount; c.drawImage(m.canvas, 0, 0); c.restore();
    }
  }
  // The whole freeze, drawn over the held picture (paint the scene at FX.freeze(...).t first). Inside [at, at+dur]:
  //   in    hard, on the frame: a 3-frame decaying flash, colour drains at once, a thin viewfinder frame draws in from the
  //         corners (0.12 s), SMPTE timecode of the held frame top-left, a hold counter top-right that keeps running
  //   hold  the held frame creeps in by `creep` (1.5 %): time is stopped, the camera is not
  //   out   hard at at+dur: frame and type vanish, colour snaps back, the picture kicks in by `punch` and settles in
  //         0.18 s, with a second 3-frame flash. No fades anywhere: a freeze that fades reads as a stall.
  // Cut music and effects to digital silence for the hold, and put a hit on the release.
  function freezeFrame(c, t, { at, dur, fps = 60, spot = null, sat = 0.45, creep = 0.015, punch = 0.03, flash = 0.22, frame = true, timecode = true,
    label = 'HOLD', ink = 'rgba(255,255,255,0.92)', accent = '#ff3b30', font = '500 {}px "SF Mono", Menlo, monospace' }) {
    const lt = t - at, out = lt - dur;
    if (lt < 0 || out > 0.2) return { on: false };
    const [W, H] = size(c), on = lt < dur, s0 = Math.min(W, H);
    const zoom = on ? 1 + creep * ease.out(clamp(lt / dur)) : 1 + punch * (1 - ease.out(clamp(out / 0.18)));
    if (zoom !== 1) { const g = scratch('freeze:z', W, H); g.drawImage(c.canvas, 0, 0); c.save(); c.globalCompositeOperation = 'copy'; c.translate(W / 2, H / 2); c.scale(zoom, zoom); c.drawImage(g.canvas, -W / 2, -H / 2); c.restore(); }
    if (on) freezeLook(c, 1, { spot, sat });
    const fk = x => (x < 3 / fps ? [1, 0.55, 0.25][Math.floor(x * fps)] : 0);   // a 3-frame flash: reads as a cut, not a glitch
    const fl = on ? flash * fk(lt) : flash * 0.8 * fk(out);
    if (fl > 0) { c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = `rgba(255,255,255,${fl})`; c.fillRect(0, 0, W, H); c.restore(); }
    if (!on) return { on: false, release: true };
    const m = s0 * 0.045, lw = Math.max(1, s0 / 720), x0 = m, y0 = m, x1 = W - m, y1 = H - m;
    if (frame) { // thin frame: four lines growing from the corners, brighter corner brackets; a dark under-stroke keeps
      // it visible on any picture, light or dark
      const p = ease.out(clamp(lt / 0.12)), hx = (x1 - x0) / 2 * p, hy = (y1 - y0) / 2 * p, br = s0 * 0.035;
      const C4 = [[x0, y0, 1, 1], [x1, y0, -1, 1], [x0, y1, 1, -1], [x1, y1, -1, -1]];
      const lines = () => { c.beginPath(); C4.forEach(([x, y, sx, sy]) => { c.moveTo(x, y); c.lineTo(x + sx * hx, y); c.moveTo(x, y); c.lineTo(x, y + sy * hy); }); c.stroke(); };
      const brackets = () => { c.beginPath(); C4.forEach(([x, y, sx, sy]) => { c.moveTo(x + sx * br, y); c.lineTo(x, y); c.lineTo(x, y + sy * br); }); c.stroke(); };
      c.save(); c.lineCap = 'square';
      c.strokeStyle = 'rgba(0,0,0,0.28)'; c.lineWidth = lw * 3; lines(); c.lineWidth = lw * 5.5; brackets();
      c.strokeStyle = ink; c.globalAlpha = 0.7; c.lineWidth = lw; lines(); c.globalAlpha = 1; c.lineWidth = lw * 2.5; brackets();
      c.restore();
    }
    if (timecode) { // HUD chips: type on a dark glass pill, so it reads over any picture
      const px = Math.round(s0 * 0.019), f = Math.round(at * fps), tc = [Math.floor(f / fps / 3600), Math.floor(f / fps / 60) % 60, Math.floor(f / fps) % 60, f % fps].map(v => String(v).padStart(2, '0')).join(':');
      const chip = (text, x, right, dot) => {
        c.font = font.replace('{}', px); const tw = c.measureText(text).width, pad = px * 0.6, dw = dot ? px * 1.1 : 0, w = tw + pad * 2 + dw, h = px * 1.9;
        const bx = right ? x - w : x, by = y0 + m * 0.4;
        c.fillStyle = 'rgba(12,12,14,0.62)'; rrect(c, bx, by, w, h, px * 0.35); c.fill();
        if (dot) { c.fillStyle = accent; c.beginPath(); c.arc(bx + pad + px * 0.3, by + h / 2, px * 0.3, 0, TAU); c.fill(); }   // the one accent, steady
        c.fillStyle = ink; c.textBaseline = 'middle'; c.fillText(text, bx + pad + dw, by + h / 2 + px * 0.04);
      };
      c.save(); chip(`TC ${tc}`, x0 + m * 0.4, false, false); chip(`${label} ${lt.toFixed(2)}`, x1 - m * 0.4, true, true); c.restore();
    }
    return { on: true, k: lt / dur };
  }

  window.FX = {
    // buffers and curves
    memo, scratch, bez, ease, back, rrect, poly, shape, sdRoundRect,
    // transitions
    floodContract, iris,
    // material and light
    goo, liquidGlass, aurora, lightLeak, grain, lightLayer, lightReveal,
    // shape and type
    resample, morph, textToParticles, curl, scrambleNumber, drawTabular,
    // texture of time
    glitch, boil, boilPts, onTwos, hitPulse, freeze, freezeLook, freezeFrame,
    // UI
    cursor, cursorState, drag, toast, snapGrid,
    // fake 3D
    project, camScale, carousel,
  };
})();
