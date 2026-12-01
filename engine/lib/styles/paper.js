// lib/styles/paper.js: paper / cut-out collage, shot as stop-motion. window.STYLES.paper
// Load after lib/motion.js. Every function is a pure function of its arguments (seeded randomness, textures cached by
// key), so frames still render out of order. Recipe: ready-vids/style-paper/project/RECIPE.md; example: style-paper.
//
// Time
//   onTwos(t, fps=12)                  t held per pose: 12 = "on twos" at 24 fps, 8 = "on threes". Feed every spring
//                                      and boil this value, not t, or the film slides like 60 fps tweening.
//   boil(t, id, {fps=12, rot=0.5, pos=1.2})  per-pose re-placement of a piece: {dx, dy (px), dr (rad)}; rot in degrees.
//                                      id must be unique per piece (siblings never share a seed).
// Shapes (closed point lists in local px, centred on 0,0)
//   rect(w, h) · roundRect(w, h, r, n=6) · ellipse(rx, ry, n=64) · blob(rx, ry, {seed, n=72, wob=0.06, freq=3})
//   torn(pts, {seed, amp=4, step=5, jag=0.45, offset=0, edges})  the outline torn: resampled every `step` px, each
//                                      point pushed along its normal by low noise + a per-point jag (amp px); `offset`
//                                      grows it outward (the paper-core rim); `edges` = array of booleans per input
//                                      edge, false keeps that edge as cut (straight).
//   cut(pts, {seed, amp=0.6})          scissor edge: the outline with a sub-pixel hand wobble only.
// Material
//   texture(color, {seed='paper', size=384, fibres=1, speckle=1})  canvas tile: flat colour + fibres + speckle.
//   pattern(c, color, opts)            CanvasPattern of that tile (cached). Fill in the piece's local coords so the
//                                      grain travels with the piece.
//   shadow(lift, u)                    {ox, oy, blur, a}: light from top-left; lift 0 = lying on the ground
//                                      (0.3 u offset, 0.3 u blur), 1 = held up (2.6 u offset, 3.5 u blur, lighter).
// Pieces
//   piece(c, {pts, x, y, rot=0, sx=1, sy=1, color, u, lift=0, rim=null, rimPts, shade=0, inside, tex, shadowOff})
//                                      one cut-out: shadow (from lift), optional rim (torn core, drawn under), the
//                                      textured fill, `shade` (0..1 flat darkening, e.g. a flap's underside), and
//                                      `inside(c)` drawn clipped to the piece in its local coords. Returns nothing.
//   tape(c, {x, y, w, h, rot=0, seed, u, color='rgba(232,220,186,0.86)'})  masking tape: zig-zag torn ends,
//                                      translucent, faint fibre streaks, tight shadow.
//   pin(c, {x, y, r, color, u, seed})  push pin from above: flat head + flat highlight disc + cast shadow.
//   strip(c, {x, y, w, h, rot, seed, u, color, text, font, ink, chars, pad})  torn label strip with typewriter
//                                      text; `chars` = how many letters are typed so far (Infinity = all).
// Type
//   cutType(c, {text, x, y, size, font, color, u, t, t0, stagger=1/12, seed, align='left', tracking=0, rotAmp=4,
//               drop=1, backing=null, ink})  hand-set letters, each its own piece with seeded rotation and baseline
//                                      jitter; letter i lands from lift `drop` at t0 + i*stagger on a `base` spring
//                                      (scale 1.14 -> 1, rotation + 10° -> seeded). Returns {w, h, x0} of the set.
// Photo
//   photocopy(src, {key, mode='halftone'|'copy', cell=7, angle=45, ink, paper, contrast=1.25, gamma=1, seed})
//                                      flat two-colour print of any image/canvas, cached by key. halftone = rotated
//                                      dot screen; copy = threshold with toner speckle and roller streaks.
// Transition and finish
//   tearWipe(c, t, {at, dur=0.5, L, out: c=>..., in: c=>..., seed, y=0.5, slant=0.06, rim, u, gap=0.22})
//                                      the outgoing frame rips along a jagged line (tear runs across in the first
//                                      `gap` of dur), then both halves are yanked apart (top up-left, bottom
//                                      down-right) with growing lift shadows; the incoming frame lies underneath.
//                                      Draws the outgoing scene into a scratch canvas; returns the progress 0..1.
//   flicker(c, t, L, {amount=0.016, fps=12, seed='exp'})  per-pose exposure flicker (flat white/black veil).
(() => {
  const P = {};
  const cache = new Map();
  const memo = (k, f) => { if (!cache.has(k)) cache.set(k, f()); return cache.get(k); };
  P.memo = memo;
  const h = (...a) => M.hash(a.join('|'));
  const DEG = Math.PI / 180;

  // ---------- time ----------
  P.onTwos = (t, fps = 12) => Math.floor(t * fps + 1e-6) / fps;
  P.boil = (t, id, { fps = 12, rot = 0.5, pos = 1.2 } = {}) => {
    const k = Math.floor(t * fps + 1e-6);
    return { dx: (h(id, k, 'x') - 0.5) * 2 * pos, dy: (h(id, k, 'y') - 0.5) * 2 * pos, dr: (h(id, k, 'r') - 0.5) * 2 * rot * DEG };
  };

  // ---------- shapes ----------
  P.rect = (w, hh) => [[-w / 2, -hh / 2], [w / 2, -hh / 2], [w / 2, hh / 2], [-w / 2, hh / 2]];
  P.roundRect = (w, hh, r, n = 6) => {
    r = Math.min(r, w / 2, hh / 2); const out = [];
    const cs = [[w / 2 - r, -hh / 2 + r, -90], [w / 2 - r, hh / 2 - r, 0], [-w / 2 + r, hh / 2 - r, 90], [-w / 2 + r, -hh / 2 + r, 180]];
    for (const [cx, cy, a0] of cs) for (let i = 0; i <= n; i++) { const a = (a0 + (90 * i) / n) * DEG; out.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); }
    return out;
  };
  P.ellipse = (rx, ry, n = 64) => Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; return [rx * Math.cos(a), ry * Math.sin(a)]; });
  P.blob = (rx, ry, { seed = 'blob', n = 72, wob = 0.06, freq = 3 } = {}) => Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2, k = 1 + wob * (M.noise((i / n) * freq * 4, h(seed) * 99) * 0.7 + (h(seed, i) - 0.5) * 0.3);
    return [rx * k * Math.cos(a), ry * k * Math.sin(a)];
  });

  const area = pts => { let s = 0; for (let i = 0; i < pts.length; i++) { const [x0, y0] = pts[i], [x1, y1] = pts[(i + 1) % pts.length]; s += x0 * y1 - x1 * y0; } return s / 2; };

  P.torn = (pts, { seed = 'torn', amp = 4, step = 5, jag = 0.45, offset = 0, edges = null } = {}) => {
    const out = [], sgn = area(pts) >= 0 ? 1 : -1, s0 = h(seed) * 1000;
    let d = 0;
    for (let i = 0; i < pts.length; i++) {
      const [x0, y0] = pts[i], [x1, y1] = pts[(i + 1) % pts.length];
      const len = Math.hypot(x1 - x0, y1 - y0), nx = sgn * (y1 - y0) / (len || 1), ny = -sgn * (x1 - x0) / (len || 1);
      const rough = !edges || edges[i];
      const n = Math.max(1, Math.round(len / step));
      for (let j = 0; j < n; j++) {
        const p = j / n, x = x0 + (x1 - x0) * p, y = y0 + (y1 - y0) * p, dd = d + len * p;
        let o = offset;
        if (rough) o += amp * ((1 - jag) * M.noise(dd / (step * 6), s0) + jag * (h(seed, Math.round(dd / step)) * 2 - 1));
        else o += offset ? 0 : 0;
        out.push([x + nx * o, y + ny * o]);
      }
      d += len;
    }
    return out;
  };
  P.cut = (pts, { seed = 'cut', amp = 0.6 } = {}) => P.torn(pts, { seed, amp, step: 40, jag: 0.2 });

  const path = pts => { const p = new Path2D(); pts.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y))); p.closePath(); return p; };
  P.path = path;

  // ---------- material ----------
  P.texture = (color, { seed = 'paper', size = 384, fibres = 1, speckle = 1 } = {}) => memo(`tex|${color}|${seed}|${size}|${fibres}|${speckle}`, () => {
    const cv = document.createElement('canvas'); cv.width = cv.height = size;
    const g = cv.getContext('2d'); g.fillStyle = color; g.fillRect(0, 0, size, size);
    const r = M.rng('tex' + color + seed);
    if (speckle) {
      const im = g.getImageData(0, 0, size, size), d = im.data;
      for (let i = 0; i < d.length; i += 4) { const v = (r() - 0.5) * 14 * speckle; d[i] += v; d[i + 1] += v; d[i + 2] += v * 0.9; }
      g.putImageData(im, 0, 0);
    }
    // fibres: short curved hairs, lighter and darker than the sheet; drawn wrapped so the tile repeats
    const nf = Math.round((size * size) / 900 * fibres);
    for (let i = 0; i < nf; i++) {
      const x = r() * size, y = r() * size, len = 4 + r() * 22, a = r() * Math.PI * 2, bend = (r() - 0.5) * 0.8;
      g.strokeStyle = r() < 0.55 ? `rgba(255,250,240,${0.07 + r() * 0.12})` : `rgba(40,25,10,${0.05 + r() * 0.09})`;
      g.lineWidth = 0.5 + r() * 0.9;
      for (const ox of [-size, 0, size]) for (const oy of [-size, 0, size]) {
        if (x + ox < -30 || x + ox > size + 30 || y + oy < -30 || y + oy > size + 30) continue;
        g.beginPath(); g.moveTo(x + ox, y + oy);
        g.quadraticCurveTo(x + ox + Math.cos(a + bend) * len * 0.5, y + oy + Math.sin(a + bend) * len * 0.5, x + ox + Math.cos(a) * len, y + oy + Math.sin(a) * len);
        g.stroke();
      }
    }
    // a few flat inclusions (wood chips in kraft, ink flecks in newsprint)
    const ni = Math.round((size * size) / 12000 * fibres);
    for (let i = 0; i < ni; i++) { g.fillStyle = `rgba(30,20,10,${0.12 + r() * 0.15})`; g.fillRect(r() * size, r() * size, 1 + r() * 1.6, 1 + r() * 1.2); }
    return cv;
  });
  const patterns = new Map();
  P.pattern = (c, color, opts = {}) => {
    const k = color + JSON.stringify(opts);
    if (!patterns.has(k)) patterns.set(k, c.createPattern(P.texture(color, opts), 'repeat'));
    return patterns.get(k);
  };

  P.shadow = (lift, u) => {
    const l = M.clamp(lift, 0, 1.5);
    return { ox: u * (0.22 + 1.6 * l), oy: u * (0.3 + 2.3 * l), blur: u * (0.3 + 3.2 * l), a: 0.42 - 0.16 * Math.min(1, l) };
  };

  // ---------- pieces ----------
  P.piece = (c, o) => {
    const { pts, x = 0, y = 0, rot = 0, sx = 1, sy = 1, color, u = 10, lift = 0, rim = null, shade = 0, inside, tex = {}, shadowOff = false } = o;
    const pth = o.path || path(pts), rimPath = rim ? (o.rimPath || path(o.rimPts || pts)) : null;
    c.save(); c.translate(x, y); c.rotate(rot); c.scale(sx, sy);
    if (!shadowOff) {
      const s = P.shadow(lift, u);
      c.save(); c.shadowColor = `rgba(28,18,10,${s.a})`; c.shadowBlur = s.blur; c.shadowOffsetX = s.ox; c.shadowOffsetY = s.oy;
      c.fillStyle = color; c.fill(rimPath || pth); c.restore();
    }
    if (rimPath) { c.fillStyle = P.pattern(c, rim, { seed: 'rim', fibres: 0.6 }); c.fill(rimPath); }
    c.fillStyle = P.pattern(c, color, tex); c.fill(pth);
    if (shade) { c.fillStyle = `rgba(30,20,12,${0.12 * shade})`; c.fill(pth); }
    if (inside) { c.save(); c.clip(pth); inside(c); c.restore(); }
    c.restore();
  };

  P.tape = (c, { x, y, w, h: hh, rot = 0, seed = 'tape', u = 10, color = 'rgba(232,220,186,0.86)' }) => {
    const pts = [], z = Math.max(3, Math.round(hh / (u * 0.7)));
    pts.push([-w / 2, -hh / 2], [w / 2, -hh / 2]);
    for (let i = 1; i < z; i++) pts.push([w / 2 + (i % 2 ? 1 : -1) * u * 0.35 * (0.5 + h(seed, 'r', i)), -hh / 2 + (hh * i) / z]);
    pts.push([w / 2, hh / 2], [-w / 2, hh / 2]);
    for (let i = z - 1; i > 0; i--) pts.push([-w / 2 + (i % 2 ? -1 : 1) * u * 0.35 * (0.5 + h(seed, 'l', i)), -hh / 2 + (hh * i) / z]);
    const pth = path(pts);
    c.save(); c.translate(x, y); c.rotate(rot);
    c.save(); c.shadowColor = 'rgba(28,18,10,0.18)'; c.shadowBlur = u * 0.25; c.shadowOffsetX = u * 0.12; c.shadowOffsetY = u * 0.16;
    c.fillStyle = color; c.fill(pth); c.restore();
    c.save(); c.clip(pth); c.strokeStyle = 'rgba(255,250,235,0.25)'; c.lineWidth = 1;
    for (let i = 0; i < 7; i++) { const yy = -hh / 2 + hh * h(seed, 's', i); c.beginPath(); c.moveTo(-w / 2, yy); c.lineTo(w / 2, yy + (h(seed, 'd', i) - 0.5) * 3); c.stroke(); }
    c.restore(); c.restore();
  };

  P.pin = (c, { x, y, r, color, u = 10, seed = 'pin' }) => {
    c.save(); c.translate(x, y);
    c.fillStyle = 'rgba(28,18,10,0.35)'; c.beginPath(); c.ellipse(r * 0.55, r * 0.75, r * 1.05, r * 0.9, 0.5, 0, Math.PI * 2); c.fill();
    c.fillStyle = color; c.beginPath(); c.arc(0, 0, r, 0, Math.PI * 2); c.fill();
    c.fillStyle = 'rgba(255,255,255,0.28)'; c.beginPath(); c.arc(-r * 0.3, -r * 0.32, r * 0.38, 0, Math.PI * 2); c.fill();
    c.restore();
  };

  P.strip = (c, { x, y, w, h: hh, rot = 0, seed = 'strip', u = 10, color, rim = '#F6F1E4', text = '', font, ink, chars = Infinity, pad = 1.6, lift = 0 }) => {
    const base = P.rect(w, hh);
    const pts = memo(`strip|${seed}|${w | 0}|${hh | 0}`, () => P.torn(base, { seed, amp: u * 0.35, step: u * 0.5 }));
    const rimPts = memo(`stripr|${seed}|${w | 0}|${hh | 0}`, () => P.torn(base, { seed: seed + 'r', amp: u * 0.3, step: u * 0.45, offset: u * 0.35 }));
    P.piece(c, { pts, rimPts, rim, x, y, rot, color, u, lift, inside: g => {
      g.font = font; g.fillStyle = ink; g.textBaseline = 'middle'; g.textAlign = 'left';
      const s = [...text].slice(0, Math.max(0, Math.floor(chars))).join('');
      g.fillText(s, -w / 2 + pad * u, hh * 0.04);
    } });
  };

  // ---------- type ----------
  const meas = document.createElement('canvas').getContext('2d');
  P.cutType = (c, o) => {
    const { text, x, y, size, font, color, u = 10, t, t0 = -1, stagger = 1 / 12, seed = 'type', align = 'left', tracking = 0, rotAmp = 4, drop = 1, backing = null, ink = null } = o;
    const f = font.replace('{}', Math.round(size));
    meas.font = f;
    const chars = [...text], ws = chars.map(ch => meas.measureText(ch).width), gap = tracking * size;
    const total = ws.reduce((a, b) => a + b, 0) + gap * (chars.length - 1);
    let cx = align === 'center' ? x - total / 2 : align === 'right' ? x - total : x;
    const x0 = cx;
    chars.forEach((ch, i) => {
      const w = ws[i];
      if (ch !== ' ') {
        const lt = t - (t0 + i * stagger);
        if (lt >= 0 || t0 < 0) {
          const p = t0 < 0 ? 1 : M.spring(lt, M.S.base);
          const id = `${seed}|${i}`, b = P.boil(t, id, { pos: u * 0.12, rot: 0.5 });
          const r = (h(id, 'rot') - 0.5) * 2 * rotAmp * DEG + (1 - p) * 10 * DEG;
          const dy = (h(id, 'base') - 0.5) * 0.03 * size;
          const sc = 1 + 0.14 * (1 - p), lift = drop * (1 - p);
          const s = P.shadow(lift, u);
          c.save(); c.translate(cx + w / 2 + b.dx - (1 - p) * u * 1.5, y + dy + b.dy - (1 - p) * u * 2.5); c.rotate(r + b.dr); c.scale(sc, sc);
          c.font = f; c.textAlign = 'center'; c.textBaseline = 'alphabetic';
          if (backing) {
            const bw = w + size * 0.16, bh = size * 0.92;
            const bp = memo(`back|${id}|${bw | 0}`, () => P.torn(P.rect(bw, bh), { seed: id + 'b', amp: u * 0.3, step: u * 0.5 }));
            c.save(); c.translate(0, -size * 0.36);
            P.piece(c, { pts: bp, color: backing, u, lift });
            c.restore();
          } else {
            c.save(); c.shadowColor = `rgba(28,18,10,${s.a})`; c.shadowBlur = s.blur; c.shadowOffsetX = s.ox; c.shadowOffsetY = s.oy;
            c.fillStyle = color; c.fillText(ch, 0, 0); c.restore();
          }
          c.fillStyle = P.pattern(c, color); c.fillText(ch, 0, 0);
          if (ink) { c.fillStyle = ink; c.fillText(ch, 0, 0); }
          c.restore();
        }
      }
      cx += w + gap;
    });
    return { w: total, h: size, x0 };
  };

  // ---------- photo ----------
  P.photocopy = (src, { key, mode = 'halftone', cell = 7, angle = 45, ink = '#222', paper = '#eee', contrast = 1.25, gamma = 1, seed = 'copy' } = {}) => memo(`copy|${key}|${mode}|${cell}|${angle}|${ink}|${paper}|${contrast}|${gamma}`, () => {
    const W = src.width, H = src.height;
    const sc = document.createElement('canvas'); sc.width = W; sc.height = H;
    const sg = sc.getContext('2d'); sg.drawImage(src, 0, 0);
    const d = sg.getImageData(0, 0, W, H).data;
    const lum = (x, y) => { x = Math.max(0, Math.min(W - 1, x | 0)); y = Math.max(0, Math.min(H - 1, y | 0)); const i = (y * W + x) * 4; let v = (0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]) / 255; v = (v - 0.5) * contrast + 0.5; return Math.pow(M.clamp(v), gamma); };
    const out = document.createElement('canvas'); out.width = W; out.height = H;
    const g = out.getContext('2d'); g.fillStyle = paper; g.fillRect(0, 0, W, H); g.fillStyle = ink;
    const r = M.rng(seed);
    if (mode === 'halftone') {
      const a = angle * DEG, ca = Math.cos(a), sa = Math.sin(a), R = Math.hypot(W, H);
      for (let i = -R; i < R; i += cell) for (let j = -R; j < R; j += cell) {
        const px = W / 2 + i * ca - j * sa, py = H / 2 + i * sa + j * ca;
        if (px < -cell || py < -cell || px > W + cell || py > H + cell) continue;
        const dark = 1 - lum(px, py), rad = Math.sqrt(dark) * cell * 0.62;
        if (rad > 0.35) { g.beginPath(); g.arc(px, py, rad, 0, Math.PI * 2); g.fill(); }
      }
    } else {
      const im = g.getImageData(0, 0, W, H), o = im.data, ik = M.hex(ink).map(v => v * 255), pk = M.hex(paper).map(v => v * 255);
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const v = lum(x, y) + (r() - 0.5) * 0.18 + (M.noise(x / 3, 7) * 0.04);
        const on = v < 0.5, i = (y * W + x) * 4, k = on ? ik : pk;
        o[i] = k[0]; o[i + 1] = k[1]; o[i + 2] = k[2]; o[i + 3] = 255;
      }
      g.putImageData(im, 0, 0);
      for (let k = 0; k < 3; k++) { g.globalAlpha = 0.18; g.fillRect(r() * W, 0, 1 + r() * 2, H); }
      g.globalAlpha = 1;
      for (let k = 0; k < (W * H) / 900; k++) g.fillRect(r() * W, r() * H, 1, 1);
    }
    return out;
  });

  // ---------- transition ----------
  const scratch = new Map();
  P.scratch = (W, H, name = 'a') => {
    const k = `${name}|${W}x${H}`;
    if (!scratch.has(k)) { const cv = document.createElement('canvas'); cv.width = W; cv.height = H; scratch.set(k, cv); }
    return scratch.get(k);
  };
  P.tearWipe = (c, t, { at, dur = 0.5, L, out, in: inn, seed = 'tear', y = 0.5, slant = 0.06, rim = '#F6F1E4', u = 10, gap = 0.22 }) => {
    const p = M.clamp((t - at) / dur);
    if (t < at) { out(c); return 0; }
    if (p >= 1) { inn(c); return 1; }
    const W = L.W, H = L.H;
    inn(c);
    const sc = P.scratch(W, H, 'tear'), g = sc.getContext('2d');
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H); out(g);
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.shadowColor = 'transparent'; g.filter = 'none';
    // the tear line: jagged, slanted, long fibres
    const line = memo(`tearline|${seed}|${W}|${H}`, () => {
      const pts = [], n = Math.round(W / (u * 0.9)), s0 = h(seed) * 500;
      for (let i = 0; i <= n; i++) {
        const xx = -u * 4 + ((W + u * 8) * i) / n;
        const yy = H * y + (i / n - 0.5) * H * slant + u * 5 * M.noise(i / 9, s0) + u * 1.6 * (h(seed, i) - 0.5);
        pts.push([xx, yy]);
      }
      return pts;
    });
    const run = M.clamp(p / gap);                    // how far the rip has run across
    const sp = M.spring(Math.max(0, (t - at) - gap * dur), { duration: dur * 1.3, bounce: 0 });   // the yank
    const halves = [
      { poly: [[-W, -H], [W * 2, -H], [W * 2, line[line.length - 1][1]], ...line.slice().reverse(), [-W, line[0][1]]], dx: -W * 0.18, dy: -H * 0.75, rot: -0.16, pivot: [0, 0], rimSide: 1 },
      { poly: [[-W, line[0][1]], ...line, [W * 2, line[line.length - 1][1]], [W * 2, H * 2], [-W, H * 2]], dx: W * 0.14, dy: H * 0.75, rot: 0.12, pivot: [W, H], rimSide: -1 },
    ];
    // bottom half first: the top half was gripped and peels over it
    for (const hf of halves.slice().reverse()) {
      const e = sp, lift = Math.min(1.2, run * 0.25 + e * 2.2);
      c.save();
      c.translate(hf.pivot[0], hf.pivot[1]); c.rotate(hf.rot * e); c.translate(-hf.pivot[0] + hf.dx * e, -hf.pivot[1] + hf.dy * e);
      const pth = path(hf.poly);
      const s = P.shadow(lift, u);
      c.save(); c.shadowColor = `rgba(28,18,10,${s.a})`; c.shadowBlur = s.blur; c.shadowOffsetX = s.ox; c.shadowOffsetY = s.oy;
      c.fillStyle = rim; c.fill(pth); c.restore();
      // the white paper core along the rip, then the picture clipped short of it
      const inset = line.map(([lx, ly], i) => [lx, ly + hf.rimSide * u * (0.5 + 0.7 * h(seed, 'rim', i))]);
      const inner = hf.rimSide > 0 ? [[-W, -H], [W * 2, -H], [W * 2, inset[inset.length - 1][1]], ...inset.slice().reverse(), [-W, inset[0][1]]]
        : [[-W, inset[0][1]], ...inset, [W * 2, inset[inset.length - 1][1]], [W * 2, H * 2], [-W, H * 2]];
      c.save(); c.clip(path(inner)); c.drawImage(sc, 0, 0); c.restore();
      // before the rip has run all the way, the picture stays whole to its right
      if (run < 1) {
        const xr = -u * 4 + (W + u * 8) * run;
        c.save(); c.beginPath(); c.rect(xr, -H, W * 2, H * 3); c.clip(); c.drawImage(sc, 0, 0); c.restore();
      }
      c.restore();
    }
    return p;
  };

  P.flicker = (c, t, L, { amount = 0.016, fps = 12, seed = 'exp' } = {}) => {
    const v = (h(seed, Math.floor(t * fps + 1e-6)) - 0.5) * 2 * amount;
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0);
    c.fillStyle = v > 0 ? `rgba(255,248,235,${v})` : `rgba(20,12,6,${-v})`;
    c.fillRect(0, 0, L.W, L.H); c.restore();
  };

  window.STYLES = window.STYLES || {};
  window.STYLES.paper = P;
})();
