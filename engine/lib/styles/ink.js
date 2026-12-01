// styles/ink.js: the hand-drawn ink explainer look (ink or pencil line on paper, watercolour washes). window.STYLES.ink
// Load after lib/motion.js and lib/fx.js. Every function is a pure function of its arguments (and so of t): textures
// are built once per key with FX.memo, work buffers come from FX.scratch, randomness is seeded (M.rng / M.hash).
//
// Time
//   HZ                         12: redraws per second ("on twos" at 24 fps). Pass the same hz everywhere.
//   twos(t, hz=12)             t held for 1/hz s. Animate with twos(t) so draw-ons, springs and boil step together.
//   inkEase(p)                 pen speed: lands slow, cruises, lifts slow (cubic-bezier .45,.05,.25,1).
//   drawOn(t, t0, dur)         0..1 progress of a stroke drawn from t0 over dur s, with inkEase.
//
// Geometry (control points, sparse; stroke() splines them)
//   pts.line(a, b, {n=4, bow=0, wobble=0.004, seed})   a hand line from a to b; bow = sideways sag in px.
//   pts.circle(cx, cy, r, {n=16, start=-2.3, sweep=TAU*1.07, wobble=0.025, seed})
//                              a hand circle: starts at `start`, overshoots its own start by 7 % (pen overlap).
//   pts.arc(cx, cy, r, a0, a1, {n, wobble, seed})       an open arc from angle a0 to a1.
//   pts.wave(a, b, {len, amp, phase=0, perLen=6})        a sine wave travelling from a to b: wavelength len px,
//                              amplitude amp px; phase in radians (animate it to make the wave run).
//   spline(ctrl, step)         Catmull-Rom through the control points, about `step` px between output points.
//
// Line
//   stroke(c, ctrl, {w, color, alpha=1, p=1, taper=[0.12, 0.3], min=0.12, pressure=0.22, seed=0, key, t, boil=0})
//                              variable-width brush/pen stroke: width w px at full pressure, tapering to min*w over
//                              the first taper[0] and last taper[1] of its length, pressure noise +-pressure.
//                              p draws it on along its arc length (the head is round while drawing; the tail taper
//                              shows only when the pen reaches the end). key + t + boil (px) jitter the control
//                              points on twos with FX.boilPts, one stream per key. Returns the head point [x, y].
//   arrowHead(c, ctrl, {w, color, size, p, key, t, boil})  two short strokes at the end of ctrl when p reaches 1.
//
// Fill
//   hatch(c, shape, {angle=-0.8, gap=10, w=1.6, color, p=1, cross=0, range=[0, 1], key='hatch', t, boil=0.8,
//         over=0.35, alpha=0.9})
//                              hatching inside the closed shape (control points), each line a tapered stroke cut to
//                              the shape with a random over/under-shoot of over*gap. range keeps only the lines
//                              between those fractions of the shape's width across the hatch direction (0.45-1 =
//                              the shadow side). cross adds a second layer at angle+cross, drawn after the first.
//                              p sweeps the lines on in order. Lines boil per key on twos.
//   wash(c, shape, {key, color, alpha=0.5, p=1, from=[x, y], seed=1, layers=26, gran=0.5, edge=0.35, t})
//                              watercolour wash in the closed shape, composited with multiply: the outline is warped
//                              in a smooth 2D noise field (7.5 % of the shape's size), then ~26 layers each warped again
//                              (2 %) at 5 % alpha give the bleeding edge, a darker dried edge, granulation specks and paper-tooth
//                              holes. Built once per key. p spreads it from `from` with a noisy wet front that is
//                              darker than the body. Keep to 1-2 washes per shot.
//
// Type
//   word(c, text, {x, y, px, font, color, t, t0, dur, key, jitter=1, align='left', slant=0.3})
//                              hand-lettered word: per-letter baseline, size and angle irregularity (seeded) plus a
//                              boil on twos; each letter is revealed by a slanted mask sweeping left to right, letters
//                              overlapping by ~40 %. Returns {x, y, w, h} (the text box, for texts()).
//
// Ground and transitions
//   paperCanvas(W, H, {color, fibre=1, seed=7})  the off-white paper texture (mottling, fibres, tooth), memoised.
//   paper(c, opts)             draws it full-frame.
//   layer(key, W, H, paint)    a scratch canvas painted by paint(ctx): render a whole shot off-screen for pageTurn.
//   erase(c, p, {W, H, paper, color, alpha=0.07, passes=4, seed, tool=true, fill})
//                              an eraser rubs the frame back to paper in a zigzag of `passes` sweeps (p 0..1),
//                              leaving a soft graphite smudge along the band's edge; tool draws the eraser itself
//                              (ink outline, hatched sleeve) at the head of the band.
//   pageTurn(c, p, A, B, {W, H, back, shade=0.3, edge})
//                              page A (a canvas) peels from the bottom-right corner over B; the flap shows the paper's
//                              back with a fold highlight, casts a shadow on A and B. p 0..1 (0.6-0.8 s, inkEase).
(() => {
  if (!window.M || !window.FX) throw new Error('styles/ink.js needs lib/motion.js and lib/fx.js first');
  const { clamp, lerp, hash, rng } = M;
  const TAU = Math.PI * 2, HZ = 12;

  // ---------- time ----------
  const twos = (t, hz = HZ) => Math.floor(t * hz + 1e-6) / hz;
  const inkEase = FX.bez(0.45, 0.05, 0.25, 1);
  const drawOn = (t, t0, dur) => inkEase(clamp((t - t0) / dur));

  // ---------- geometry ----------
  const dist = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
  const pts = {
    line(a, b, { n = 4, bow = 0, wobble = 0.004, seed = 0 } = {}) {
      const r = rng('line:' + seed), L = dist(a, b), nx = -(b[1] - a[1]) / (L || 1), ny = (b[0] - a[0]) / (L || 1), out = [];
      for (let i = 0; i <= n; i++) {
        const s = i / n, off = Math.sin(Math.PI * s) * bow + (i && i < n ? (r() - 0.5) * 2 * wobble * L : 0);
        out.push([lerp(a[0], b[0], s) + nx * off, lerp(a[1], b[1], s) + ny * off]);
      }
      return out;
    },
    circle(cx, cy, r, { n = 16, start = -2.3, sweep = TAU * 1.07, wobble = 0.025, seed = 0 } = {}) {
      const g = rng('circle:' + seed), out = [];
      for (let i = 0; i <= n; i++) {
        const s = i / n, a = start + sweep * s, rr = r * (1 + (g() - 0.5) * 2 * wobble + 0.03 * s);
        out.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]);
      }
      return out;
    },
    arc(cx, cy, r, a0, a1, { n = 10, wobble = 0.02, seed = 0 } = {}) {
      const g = rng('arc:' + seed), out = [];
      for (let i = 0; i <= n; i++) { const a = lerp(a0, a1, i / n), rr = r * (1 + (g() - 0.5) * 2 * wobble); out.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]); }
      return out;
    },
    wave(a, b, { len = 60, amp = 10, phase = 0, perLen = 6 } = {}) {
      const L = dist(a, b), ux = (b[0] - a[0]) / (L || 1), uy = (b[1] - a[1]) / (L || 1), n = Math.max(2, Math.ceil(L / len * perLen)), out = [];
      for (let i = 0; i <= n; i++) {
        const s = (i / n) * L, o = Math.sin(s / len * TAU - phase) * amp;
        out.push([a[0] + ux * s - uy * o, a[1] + uy * s + ux * o]);
      }
      return out;
    },
  };

  function spline(ctrl, step = 4) {
    if (ctrl.length < 3) {
      const [a, b] = ctrl, n = Math.max(1, Math.ceil(dist(a, b) / step)), out = [];
      for (let i = 0; i <= n; i++) out.push([lerp(a[0], b[0], i / n), lerp(a[1], b[1], i / n)]);
      return out;
    }
    const out = [];
    for (let i = 0; i < ctrl.length - 1; i++) {
      const p0 = ctrl[i - 1] || ctrl[i], p1 = ctrl[i], p2 = ctrl[i + 1], p3 = ctrl[i + 2] || p2;
      const n = Math.max(1, Math.ceil(dist(p1, p2) / step));
      for (let k = 0; k < n; k++) {
        const s = k / n, s2 = s * s, s3 = s2 * s;
        out.push([0, 1].map(j => 0.5 * (2 * p1[j] + (-p0[j] + p2[j]) * s + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * s2 + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * s3)));
      }
    }
    out.push(ctrl[ctrl.length - 1].slice());
    return out;
  }

  // ---------- line ----------
  const ss = x => x * x * (3 - 2 * x);
  function stroke(c, ctrl, o = {}) {
    const { w = 4, color = '#1b2030', alpha = 1, p = 1, taper = [0.12, 0.3], min = 0.12, pressure = 0.22, seed = 0, key, t = 0, boil = 0 } = o;
    if (p <= 0 || !ctrl || ctrl.length < 2) return null;
    const cp = key && boil ? FX.boilPts(ctrl, key, t, boil, HZ) : ctrl;
    const P = spline(cp, Math.max(1.5, Math.min(6, w * 0.7)));
    const S = [0];
    for (let i = 1; i < P.length; i++) S.push(S[i - 1] + dist(P[i - 1], P[i]));
    const len = S[S.length - 1]; if (len < 0.5) return null;
    const end = len * clamp(p), Q = [], U = [];
    for (let i = 0; i < P.length; i++) {
      if (S[i] <= end) { Q.push(P[i]); U.push(S[i] / len); continue; }
      const k = (end - S[i - 1]) / Math.max(1e-6, S[i] - S[i - 1]);
      Q.push([lerp(P[i - 1][0], P[i][0], k), lerp(P[i - 1][1], P[i][1], k)]); U.push(end / len); break;
    }
    if (Q.length < 2) return null;
    const sd = hash('stroke:' + seed) * 100;
    const width = u => {
      const tin = taper[0] > 0 ? ss(clamp(u / taper[0])) : 1, tout = taper[1] > 0 ? ss(clamp((1 - u) / taper[1])) : 1;
      return w * (min + (1 - min) * Math.min(Math.sqrt(tin), Math.sqrt(tout))) * (1 + pressure * M.noise(u * len / Math.max(20, w * 12) + sd, sd));
    };
    const Lf = [], Rt = [], H = [];
    for (let i = 0; i < Q.length; i++) {
      const a = Q[Math.max(0, i - 1)], b = Q[Math.min(Q.length - 1, i + 1)];
      let dx = b[0] - a[0], dy = b[1] - a[1]; const d = Math.hypot(dx, dy) || 1; dx /= d; dy /= d;
      const hw = Math.max(0.35, width(U[i]) / 2);
      H.push([hw, Math.atan2(dx, -dy)]);   // angle of the normal (-dy, dx)
      Lf.push([Q[i][0] - dy * hw, Q[i][1] + dx * hw]); Rt.push([Q[i][0] + dy * hw, Q[i][1] - dx * hw]);
    }
    c.save(); c.globalAlpha *= alpha; c.fillStyle = color; c.beginPath();
    c.moveTo(Lf[0][0], Lf[0][1]);
    for (let i = 1; i < Lf.length; i++) c.lineTo(Lf[i][0], Lf[i][1]);
    const e = Q.length - 1; c.arc(Q[e][0], Q[e][1], H[e][0], H[e][1], H[e][1] + Math.PI, true);
    for (let i = e; i >= 0; i--) c.lineTo(Rt[i][0], Rt[i][1]);
    c.arc(Q[0][0], Q[0][1], H[0][0], H[0][1] + Math.PI, H[0][1], true);
    c.closePath(); c.fill(); c.restore();
    return Q[e];
  }

  function arrowHead(c, ctrl, o = {}) {
    const { w = 3, size = 18, p = 1 } = o; if (p < 1 || ctrl.length < 2) return;
    const P = spline(ctrl, 4), b = P[P.length - 1], a = P[Math.max(0, P.length - 6)], ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
    const q = clamp(o.q ?? 1);
    for (const s of [-1, 1]) {
      const g = ang + Math.PI + s * 0.5;
      stroke(c, [b, [b[0] + Math.cos(g) * size, b[1] + Math.sin(g) * size]], { ...o, w, p: q, taper: [0.05, 0.6], key: o.key && o.key + ':ah' + s });
    }
  }

  // ---------- fill ----------
  function bbox(P) { let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity; for (const [x, y] of P) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); } return { x0, y0, x1, y1, w: x1 - x0, h: y1 - y0 }; }

  function hatch(c, shape, o = {}) {
    const { angle = -0.8, gap = 10, w = 1.6, color = '#1b2030', p = 1, cross = 0, range = [0, 1], key = 'hatch', t = 0, boil = 0.8, over = 0.35, alpha = 0.9 } = o;
    if (p <= 0) return;
    const poly = spline(shape, 6), layers = cross ? [angle, angle + cross] : [angle];
    const lines = [];
    layers.forEach((ang, li) => {
      const ux = Math.cos(ang), uy = Math.sin(ang), nx = -uy, ny = ux;
      let lo = Infinity, hi = -Infinity; for (const [x, y] of poly) { const d = x * nx + y * ny; lo = Math.min(lo, d); hi = Math.max(hi, d); }
      const d0 = lerp(lo, hi, range[0]), d1 = lerp(lo, hi, range[1]), g = gap * (li ? 1.15 : 1);
      for (let d = d0 + g * 0.5, i = 0; d < d1; d += g, i++) {
        const ts = [];   // intersections of the line {q: q.n = d} with the polygon, as positions along u
        for (let k = 0; k < poly.length; k++) {
          const a = poly[k], b = poly[(k + 1) % poly.length], da = a[0] * nx + a[1] * ny - d, db = b[0] * nx + b[1] * ny - d;
          if ((da < 0) !== (db < 0)) { const s = da / (da - db), x = lerp(a[0], b[0], s), y = lerp(a[1], b[1], s); ts.push(x * ux + y * uy); }
        }
        ts.sort((x, y) => x - y);
        for (let k = 0; k + 1 < ts.length; k += 2) {
          const h1 = hash(`${key}:${li}:${i}:${k}`), h2 = hash(`${key}:${li}:${i}:${k}:b`);
          const sA = ts[k] + (h1 - 0.6) * over * gap * 2, sB = ts[k + 1] + (h2 - 0.6) * over * gap * 2;
          if (sB - sA < gap * 0.3) continue;
          const A = [nx * d + ux * sA, ny * d + uy * sA], B = [nx * d + ux * sB, ny * d + uy * sB];
          lines.push({ li, ctrl: [A, [lerp(A[0], B[0], 0.5) + nx * (h1 - 0.5) * gap * 0.25, lerp(A[1], B[1], 0.5) + ny * (h1 - 0.5) * gap * 0.25], B], id: `${key}:${li}:${i}:${k}` });
        }
      }
    });
    const n = lines.length, spread = 5;
    lines.forEach((ln, j) => {
      const q = clamp((p * (n + spread) - j) / spread);
      if (q > 0) stroke(c, ln.ctrl, { w, color, alpha, p: inkEase(q), taper: [0.08, 0.3], min: 0.25, pressure: 0.3, seed: ln.id, key: ln.id, t, boil });
    });
  }

  // 2D value noise 0..1 and a smooth displacement field: washes bleed by warping their outline in it
  const h2 = (i, j, sd) => hash(i * 127.1 + j * 311.7 + sd * 74.7);
  function vn2(x, y, sd = 0) {
    const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, ux = ss(fx), uy = ss(fy);
    return lerp(lerp(h2(i, j, sd), h2(i + 1, j, sd), ux), lerp(h2(i, j + 1, sd), h2(i + 1, j + 1, sd), ux), uy);
  }
  function warp(P, amp, freq, jitter, sd, r) {
    return P.map(([x, y]) => [x + (vn2(x * freq, y * freq, sd) - 0.5) * 2 * amp + (r() - 0.5) * jitter, y + (vn2(x * freq, y * freq, sd + 9) - 0.5) * 2 * amp + (r() - 0.5) * jitter]);
  }
  const fillPoly = (g, P) => { g.beginPath(); g.moveTo(P[0][0], P[0][1]); for (let i = 1; i < P.length; i++) g.lineTo(P[i][0], P[i][1]); g.closePath(); g.fill(); };

  function buildWash(shape, { color, seed = 1, layers = 26, gran = 0.5, edge = 0.35 }) {
    const poly = spline(shape, 24), bb = bbox(poly), pad = Math.max(40, Math.min(bb.w, bb.h) * 0.08);
    const W = Math.ceil(bb.w + pad * 2), H = Math.ceil(bb.h + pad * 2), ox = bb.x0 - pad, oy = bb.y0 - pad;
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d', { willReadFrequently: true });
    const r = rng('wash:' + seed), local = poly.map(([x, y]) => [x - ox, y - oy]), size = Math.sqrt(bb.w * bb.h), sd = hash('ws' + seed) * 97;
    const base = warp(local, size * 0.075, 2.5 / size, 0, sd, r);          // the shape the brush actually laid down
    g.fillStyle = color;
    for (let i = 0; i < layers; i++) { g.globalAlpha = 0.05; fillPoly(g, warp(base, size * 0.022, 7 / size, size * 0.006, sd + 1 + i, r)); }
    g.globalAlpha = 0.18; fillPoly(g, warp(base, size * 0.008, 9 / size, 0, sd + 50, r));            // body
    // dried edge: pigment collects at the boundary
    g.globalAlpha = edge; g.strokeStyle = color; g.lineWidth = Math.max(2, pad * 0.06); g.filter = 'blur(2px)';
    g.beginPath(); const e = warp(base, size * 0.008, 9 / size, 0, sd + 50, r); g.moveTo(e[0][0], e[0][1]); e.forEach(q => g.lineTo(q[0], q[1])); g.closePath(); g.stroke(); g.filter = 'none';
    // back-runs / blooms: soft lighter patches
    g.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < 5; i++) {
      const x = W * (0.15 + r() * 0.7), y = H * (0.15 + r() * 0.7), rad = Math.min(W, H) * (0.12 + r() * 0.2);
      const gr = g.createRadialGradient(x, y, 0, x, y, rad); gr.addColorStop(0, 'rgba(0,0,0,0.1)'); gr.addColorStop(0.6, 'rgba(0,0,0,0.06)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.globalAlpha = 1; g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    }
    // granulation (pigment specks in the tooth) and paper-tooth holes, on pixels
    g.globalCompositeOperation = 'source-over';
    const img = g.getImageData(0, 0, W, H), d = img.data;
    for (let k = 0; k < d.length; k += 4) {
      if (!d[k + 3]) continue;
      const pi = k >> 2, x = pi % W, y = (pi / W) | 0, h = hash(x * 7.31 + y * 1931.7 + seed);
      const tooth = 0.65 * vn2(x * 0.45, y * 0.45, seed) + 0.35 * vn2(x * 0.11, y * 0.11, seed + 5);
      let a = d[k + 3] * (1 + gran * (tooth * 0.55 + (h > 0.93 ? 0.9 : 0)));
      if (h < 0.035 * gran) a *= 0.35;
      d[k + 3] = Math.min(255, a);
    }
    g.putImageData(img, 0, 0);
    return { cv, x: ox, y: oy, w: W, h: H, poly: local };
  }

  function wash(c, shape, o = {}) {
    const { key = 'wash', color = '#2f62b0', alpha = 0.5, p = 1, from, seed = 1, t = 0 } = o;
    if (p <= 0) return;
    const tex = FX.memo(`ink:wash:${key}:${color}:${seed}`, () => buildWash(shape, o));
    c.save(); c.globalCompositeOperation = 'multiply'; c.globalAlpha *= alpha;
    if (p >= 1) { c.drawImage(tex.cv, tex.x, tex.y); c.restore(); return; }
    const m = FX.scratch(`ink:wash:${key}:m`, tex.w, tex.h);
    const f = from ? [from[0] - tex.x, from[1] - tex.y] : [tex.w / 2, tex.h / 2];
    const R = Math.max(...[[0, 0], [tex.w, 0], [0, tex.h], [tex.w, tex.h]].map(q => dist(q, f))) * 1.08 * inkEase(clamp(p));
    // the front's lobes keep a fixed size along the arc (~140 px), so a large wash still spreads with a ragged edge
    const N = Math.round(clamp(R * TAU / 18, 72, 720)), front = [], tq = twos(t), sd = hash(key) * 50, arc = Math.max(1, R * TAU / 140);
    for (let i = 0; i < N; i++) {
      const a = i / N * TAU, x = a / TAU * arc, n = 0.6 * M.noise(x + sd, 1) + 0.25 * M.noise(x * 3.1 + sd, 2) + 0.08 * M.noise(x * 2 + tq * 2, 3);
      const rr = Math.max(0, R + n * Math.min(R * 0.22, 120));
      front.push([f[0] + Math.cos(a) * rr, f[1] + Math.sin(a) * rr]);
    }
    m.fillStyle = '#000'; fillPoly(m, front);
    m.globalCompositeOperation = 'source-in'; m.drawImage(tex.cv, 0, 0);
    // the wet front: pigment piles up at the spreading edge
    m.globalCompositeOperation = 'source-atop'; m.strokeStyle = color; m.globalAlpha = 0.35; m.lineWidth = Math.max(3, Math.min(tex.w, tex.h) * 0.012); m.filter = 'blur(3px)';
    m.beginPath(); m.moveTo(front[0][0], front[0][1]); front.forEach(q => m.lineTo(q[0], q[1])); m.closePath(); m.stroke();
    c.drawImage(m.canvas, tex.x, tex.y); c.restore();
  }

  // ---------- type ----------
  const measure = document.createElement('canvas').getContext('2d');
  function word(c, text, o = {}) {
    const { x = 0, y = 0, px = 80, font = 'serif', color = '#1b2030', t = 0, t0 = 0, key = text, jitter = 1, align = 'left', slant = 0.3, alpha = 1 } = o;
    const n = [...text].length, dur = o.dur ?? 0.1 * n + 0.25, F = `${px}px ${font}`;
    measure.font = F;
    const chars = [...text], xs = chars.map((_, i) => measure.measureText(chars.slice(0, i).join('')).width), tw = measure.measureText(text).width;
    const x0 = align === 'center' ? x - tw / 2 : align === 'right' ? x - tw : x;
    const box = { x: x0, y: y - px * 0.8, w: tw, h: px };
    if (t < t0) return box;
    c.save(); c.font = F; c.fillStyle = color; c.textBaseline = 'alphabetic'; c.globalAlpha *= alpha;
    chars.forEach((ch, i) => {
      if (ch === ' ') return;
      const cw = measure.measureText(ch).width, ci0 = t0 + (dur * 0.62) * (i / Math.max(1, n - 1)), q = drawOn(t, ci0, dur * 0.38 + 0.08);
      if (q <= 0) return;
      const sd = `${key}:${i}`, b = FX.boil(sd, t, HZ);
      const rot = (hash(sd + 'r') - 0.5) * 0.09 * jitter + (b() - 0.5) * 0.025 * jitter;
      const sc = 1 + (hash(sd + 's') - 0.5) * 0.08 * jitter;
      const dx = (b() - 0.5) * px * 0.02 * jitter, dy = (hash(sd + 'y') - 0.5) * px * 0.06 * jitter + (b() - 0.5) * px * 0.02 * jitter;
      c.save(); c.translate(x0 + xs[i] + cw / 2 + dx, y + dy); c.rotate(rot); c.scale(sc, sc);
      if (q < 1) {
        const pad = px * 0.25, edge = -cw / 2 - pad + q * (cw + pad * 2 + px * slant);
        c.beginPath(); c.moveTo(-cw / 2 - pad - px * slant, px * 0.4); c.lineTo(edge - px * slant, px * 0.4); c.lineTo(edge, -px * 1.1); c.lineTo(-cw / 2 - pad, -px * 1.1); c.closePath(); c.clip();
      }
      c.fillText(ch, -cw / 2, 0); c.restore();
    });
    c.restore();
    return box;
  }

  // ---------- ground ----------
  function paperCanvas(W, H, { color = '#f2f0ea', fibre = 1, seed = 7 } = {}) {
    return FX.memo(`ink:paper:${W}x${H}:${color}:${fibre}:${seed}`, () => {
      const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d', { willReadFrequently: true });
      const r = rng('paper:' + seed), s = Math.min(W, H);
      g.fillStyle = color; g.fillRect(0, 0, W, H);
      for (let i = 0; i < 160; i++) {          // mottling: large soft light and dark clouds
        const x = r() * W, y = r() * H, rad = s * (0.05 + r() * 0.22), dark = r() < 0.5;
        const gr = g.createRadialGradient(x, y, 0, x, y, rad); gr.addColorStop(0, dark ? 'rgba(90,80,60,0.018)' : 'rgba(255,255,255,0.035)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
      }
      g.lineCap = 'round';
      for (let i = 0; i < 2600 * fibre * (W * H) / (1920 * 1080); i++) {   // fibres: short curved hairs
        const x = r() * W, y = r() * H, len = s * (0.005 + r() * 0.025), a = r() * TAU, bend = (r() - 0.5) * 1.2, dark = r() < 0.55;
        g.strokeStyle = dark ? `rgba(70,62,50,${0.05 + r() * 0.08})` : `rgba(255,255,255,${0.25 + r() * 0.3})`;
        g.lineWidth = 0.5 + r() * 0.9; g.beginPath(); g.moveTo(x, y);
        g.quadraticCurveTo(x + Math.cos(a + bend) * len * 0.5, y + Math.sin(a + bend) * len * 0.5, x + Math.cos(a) * len, y + Math.sin(a) * len); g.stroke();
      }
      const img = g.getImageData(0, 0, W, H), d = img.data;          // tooth: fine luminance noise
      for (let k = 0; k < d.length; k += 4) { const pi = k >> 2, v = (hash(pi * 1.37 + seed) - 0.5) * 9 + M.noise((pi % W) * 0.08 + ((pi / W) | 0) * 0.31, seed) * 3; d[k] += v; d[k + 1] += v; d[k + 2] += v * 0.95; }
      g.putImageData(img, 0, 0);
      return cv;
    });
  }
  const paper = (c, o = {}) => c.drawImage(paperCanvas(o.W ?? c.canvas.width, o.H ?? c.canvas.height, o), 0, 0);
  function layer(key, W, H, paint) { const g = FX.scratch('ink:layer:' + key, W, H); paint(g); return g.canvas; }

  // ---------- transitions ----------
  function erase(c, p, o = {}) {
    const { W = c.canvas.width, H = c.canvas.height, color = '#1b2030', alpha = 0.07, passes = 4, seed = 3, tool = true } = o;
    if (p <= 0) return;
    const r = rng('erase:' + seed), zig = [];
    for (let k = 0; k <= passes; k++) {   // near-horizontal rubs joined off-frame, so the band edges leave no wedges
      const y = lerp(-0.05, 1.05, k / passes) * H, L0 = -W * (0.2 + r() * 0.05), R0 = W * (1.2 + r() * 0.05), dy = (r() - 0.5) * H * 0.06;
      if (k % 2) zig.push([L0, y], [R0, y + dy]); else zig.push([R0, y], [L0, y + dy]);
    }
    zig.reverse();
    const wid = (H * 1.1 / passes) * 1.5, q = clamp(p);
    const base = { p: q, taper: [0.01, 0.01], min: 0.9, pressure: 0.12 };
    c.save(); c.filter = `blur(${Math.round(wid * 0.06)}px)`;            // graphite smudge just outside the rubbed band
    stroke(c, zig, { ...base, w: wid * 1.18, color, alpha: alpha * (1 - q ** 4), seed: 'erase-smear' }); c.restore();
    const m = FX.scratch('ink:erase', W, H);
    const head = stroke(m, zig, { ...base, w: wid, color: '#000', seed: 'erase' });
    m.globalCompositeOperation = 'source-in'; m.drawImage(o.paper || paperCanvas(W, H), 0, 0);
    c.drawImage(m.canvas, 0, 0);
    if (tool && head && q < 1) {   // the eraser itself, drawn in ink, rubbing at the head of the band
      const P = spline(zig, 8), S = [0]; for (let i = 1; i < P.length; i++) S.push(S[i - 1] + dist(P[i - 1], P[i]));
      const at = S[S.length - 1] * q; let i = 1; while (i < P.length - 1 && S[i] < at) i++;
      const ang = Math.atan2(P[i][1] - P[i - 1][1], P[i][0] - P[i - 1][0]) + Math.PI / 2 + 0.25, ew = wid * 0.42, eh = wid * 0.95;
      const rub = Math.sin(q * 90) * wid * 0.02, lw = Math.max(2, H * 0.004);
      c.save(); c.translate(head[0] + rub, head[1]); c.rotate(ang);
      const box = [[-ew / 2, -eh / 2], [ew / 2, -eh / 2], [ew / 2, eh / 2], [-ew / 2, eh / 2], [-ew / 2, -eh / 2]];
      c.fillStyle = o.fill || '#f7f5f0'; c.beginPath(); box.forEach(([x, y], k) => k ? c.lineTo(x, y) : c.moveTo(x, y)); c.fill();
      stroke(c, box.map(([x, y]) => [x, y]).flatMap((v, k, A) => k < A.length - 1 ? [v, [(v[0] + A[k + 1][0]) / 2, (v[1] + A[k + 1][1]) / 2]] : [v]), { w: lw, color, taper: [0.05, 0.05], min: 0.5, key: 'erase-tool', t: q * 6, boil: lw * 0.6 });
      stroke(c, [[-ew / 2, -eh * 0.12], [0, -eh * 0.1], [ew / 2, -eh * 0.14]], { w: lw * 0.8, color, key: 'erase-band', t: q * 6, boil: lw * 0.6 });
      hatch(c, [[-ew / 2, -eh * 0.12], [ew / 2, -eh * 0.14], [ew / 2, -eh / 2], [-ew / 2, -eh / 2]], { angle: -0.9, gap: lw * 3.5, w: lw * 0.6, color, key: 'erase-sleeve', t: q * 6, boil: lw * 0.3 });
      c.restore();
    }
  }

  function clipHalf(P, keep) {   // Sutherland-Hodgman against one half-plane; keep(q) >= 0 is inside
    const out = [];
    for (let i = 0; i < P.length; i++) {
      const a = P[i], b = P[(i + 1) % P.length], fa = keep(a), fb = keep(b);
      if (fa >= 0) out.push(a);
      if ((fa >= 0) !== (fb >= 0)) { const s = fa / (fa - fb); out.push([lerp(a[0], b[0], s), lerp(a[1], b[1], s)]); }
    }
    return out;
  }
  const pathPoly = (g, P) => { g.beginPath(); g.moveTo(P[0][0], P[0][1]); for (let i = 1; i < P.length; i++) g.lineTo(P[i][0], P[i][1]); g.closePath(); };

  function pageTurn(c, p, A, B, o = {}) {
    const { W = c.canvas.width, H = c.canvas.height, back = '#e4e0d6', shade = 0.3, edge = 'rgba(27,32,48,0.35)' } = o;
    if (p <= 0) { c.drawImage(A, 0, 0); return; }
    if (p >= 1) { c.drawImage(B, 0, 0); return; }
    const C0 = [W, H], q = clamp(p);
    const Pt = [W - q * 2.35 * W, H - q * 1.25 * H - Math.sin(Math.PI * q) * 0.12 * H];
    const mid = [(C0[0] + Pt[0]) / 2, (C0[1] + Pt[1]) / 2], dl = dist(C0, Pt) || 1, n = [(C0[0] - Pt[0]) / dl, (C0[1] - Pt[1]) / dl];
    const side = v => (v[0] - mid[0]) * n[0] + (v[1] - mid[1]) * n[1];
    const rect = [[0, 0], [W, 0], [W, H], [0, H]];
    const near = clipHalf(rect, v => -side(v)), far = clipHalf(rect, side);
    const flap = far.map(v => { const s = side(v); return [v[0] - 2 * s * n[0], v[1] - 2 * s * n[1]]; });
    c.drawImage(B, 0, 0);
    if (far.length > 2) {   // shadow the fold casts on the next page
      c.save(); pathPoly(c, far); c.clip();
      const gr = c.createLinearGradient(mid[0], mid[1], mid[0] + n[0] * W * 0.09, mid[1] + n[1] * W * 0.09);
      gr.addColorStop(0, `rgba(20,22,30,${shade})`); gr.addColorStop(1, 'rgba(20,22,30,0)'); c.fillStyle = gr; c.fillRect(0, 0, W, H); c.restore();
    }
    if (near.length > 2) {
      c.save(); pathPoly(c, near); c.clip(); c.drawImage(A, 0, 0);
      if (flap.length > 2) { c.filter = `blur(${Math.round(W * 0.008)}px)`; c.fillStyle = `rgba(20,22,30,${shade * 0.6})`; pathPoly(c, flap.map(v => [v[0] - n[0] * W * 0.01, v[1] - n[1] * W * 0.01])); c.fill(); c.filter = 'none'; }
      c.restore();
    }
    if (flap.length > 2) {   // the back of the page, lit at the fold
      c.save(); pathPoly(c, flap); c.fillStyle = back; c.fill(); c.clip();
      const gr = c.createLinearGradient(mid[0], mid[1], mid[0] - n[0] * W * 0.35, mid[1] - n[1] * W * 0.35);
      gr.addColorStop(0, 'rgba(255,255,255,0.45)'); gr.addColorStop(0.25, 'rgba(255,255,255,0)'); gr.addColorStop(1, `rgba(20,22,30,${shade * 0.45})`);
      c.fillStyle = gr; c.fillRect(0, 0, W, H);
      c.restore();
      c.save(); pathPoly(c, flap); c.strokeStyle = edge; c.lineWidth = 1.2; c.stroke(); c.restore();
    }
  }

  window.STYLES = window.STYLES || {};
  window.STYLES.ink = { vn2, HZ, twos, inkEase, drawOn, pts, spline, stroke, arrowHead, hatch, wash, word, paperCanvas, paper, layer, erase, pageTurn, bbox };
})();
