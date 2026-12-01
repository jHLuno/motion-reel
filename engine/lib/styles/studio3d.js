// lib/styles/studio3d.js: photoreal 3D product hero, Blender lane. window.STYLES.studio3d
// The 3D is baked by scripts/blender/studio_shots.py (one JPEG sequence + points.js per shot); this file composites
// those shots and puts the 2D layer on top: callouts pinned to projected 3D points, a light-lit name lockup, the
// backlight bloom, a grade. Load after lib/motion.js and lib/footage.js, and each shot's points.js before scene.js.
// Every function is a pure function of its arguments. Recipe: ready-vids/style-studio3d/project/RECIPE.md.
//
// Footage
//   add(name, {dir, fps, count, pattern='%04d.jpg'})   register a baked shot (Footage.add, no loop: holds the
//                                      last frame). count defaults to STUDIO_POINTS[name].count when points exist.
//   view(L, {zoom=1, zoomRate=0, tl=0, cx=0.5, cy=0.5, w, h})  the cover transform of a full-frame shot, with an
//                                      optional 2D zoom (zoom x (1 + zoomRate tl)) about (cx, cy): {s, ox, oy}.
//                                      w, h = the render's size (default VIDEO size). Use one view for the draw and
//                                      every point of the shot, so callouts stay glued.
//   draw(ctx, name, tl, L, view)      await: draws shot-local time tl through the view.
//   point(name, key, tl, view)        the projected 3D point at tl (linear between baked frames), in canvas px:
//                                      {x, y, depth, vis}; null when the shot has no such point.
// Overlays
//   callout(c, t, {p, t0, t1=Infinity, label, sub, side=1, run, rise=0, u, font, subFont, color, accent, line})
//                                      a ring at p, a leader that draws on (snappy, 0.3 s) up/down by `rise` then
//                                      sideways by `run` toward `side` (1 right, -1 left), the label wiping in behind
//                                      it 60 ms later; retracts the same way from t1. Returns the label box or null.
//   bloom(c, p, {r, color, amount})   additive soft glow at a point (a backlight, an LED). amount 0..1.
//   sweepBand(t, t0, dur, {from=-0.25, to=1.25})  position 0..1 of a light band across a box (for type lit by the
//                                      same sweep the 3D used); NaN outside the pass.
//   lockup(c, t, {text, x, y, size, font, color, dim, t0, track0=0.42, track1=0.30, settle=3, band, bandW=0.18,
//                 align='center'})   the name: letter-spacing closes slowly (track0 -> track1 em over `settle` s,
//                                      constant-speed then easing out, never a pop), and its fill is lit by a band
//                                      at `band` (0..1 across the word, from sweepBand): letters under the band go to
//                                      `color`, the rest rest at `dim`. Returns {w, h, x0}.
//   swatches(c, t, {x, y, u, items:[{name, color}], keys:[[t, index]], font, color, accent, t0})  a colourway row:
//                                      one dot per colourway, the active one ringed in the accent; the ring slides
//                                      between dots on a base spring (M.track) and the label under it swaps.
// Finish
//   grade(c, L, {vignette=0.55, lift='#000', tint=null, tintAmt=0.06})  radial vignette to black and an optional
//                                      overlay tint (soft-light) for the shadows' hue.
//   leak(c, L, t, {color='#9fb8d6', amount=0.12, x=0.95, y=0.2, r=0.6, drift=0.02})  a slow soft light at a frame
//                                      edge (screen blend), drifting a few % over the shot; never more than 0.2.
(() => {
  const S3 = {};
  const PT = () => window.STUDIO_POINTS || {};
  S3.add = (name, { dir, fps, count, pattern = '%04d.jpg' }) => {
    const c = count ?? (PT()[name] && PT()[name].count);
    Footage.add(name, { dir, fps, count: c, pattern, loop: false });
  };
  S3.view = (L, { zoom = 1, zoomRate = 0, tl = 0, cx = 0.5, cy = 0.5, w = VIDEO.width, h = VIDEO.height } = {}) => {
    const base = Math.max(L.W / w, L.H / h), z = zoom * (1 + zoomRate * Math.max(0, tl)), s = base * z;
    const px = L.W * cx, py = L.H * cy;
    const ox0 = (L.W - w * base) / 2, oy0 = (L.H - h * base) / 2;   // cover placement, then zoom about (px, py)
    return { s, ox: px + (ox0 - px) * z, oy: py + (oy0 - py) * z, w, h };
  };
  S3.draw = async (ctx, name, tl, L, v) => {
    const im = await Footage.frame(name, tl), iw = im.naturalWidth || im.width, k = v.w / iw;
    ctx.drawImage(im, v.ox, v.oy, v.w * v.s, v.h * v.s);
    return im && k;
  };
  S3.point = (name, key, tl, v) => {
    const P = PT()[name]; if (!P || !P.pts[key]) return null;
    const a = P.pts[key], f = Math.max(0, Math.min(a.length - 1, tl * P.fps)), i = Math.floor(f), j = Math.min(a.length - 1, i + 1), r = f - i;
    const A = a[i], B = a[j], sx = v.w / P.w;
    return { x: v.ox + (A[0] + (B[0] - A[0]) * r) * sx * v.s, y: v.oy + (A[1] + (B[1] - A[1]) * r) * sx * v.s, depth: A[2] + (B[2] - A[2]) * r, vis: A[3] && B[3] };
  };

  S3.callout = (c, t, { p, t0, t1 = Infinity, label, sub = '', side = 1, run = 22, rise = 0, u, font, subFont, color = '#d9dde2', accent = '#5fe3cf', line = 0.16 }) => {
    if (!p || t < t0) return null;
    const inP = M.spring(t - t0, M.S.snappy), out = t > t1 ? M.spring(t - t1, M.S.snappy) : 0, k = Math.max(0, inP - out);
    if (k <= 0.001) return null;
    const lw = line * u, ex = p.x, ey = p.y - rise * u, lx = ex + side * run * u;
    c.save();
    // ring + dot at the 3D point
    c.strokeStyle = accent; c.fillStyle = accent; c.lineWidth = lw;
    c.globalAlpha = Math.min(1, k * 1.5);
    c.beginPath(); c.arc(p.x, p.y, 0.55 * u * (0.6 + 0.4 * k), 0, Math.PI * 2); c.fill();
    c.beginPath(); c.arc(p.x, p.y, 1.6 * u * k, 0, Math.PI * 2); c.stroke();
    // leader: vertical part then horizontal part, drawn as one length
    const l1 = Math.abs(rise * u), l2 = run * u, L = (l1 + l2) * k;
    c.strokeStyle = color; c.globalAlpha = 0.85;
    c.beginPath(); c.moveTo(p.x, p.y - Math.sign(rise) * 1.6 * u);
    if (L <= l1) c.lineTo(p.x, p.y - Math.sign(rise) * L);
    else { c.lineTo(ex, ey); c.lineTo(ex + side * (L - l1), ey); }
    c.stroke();
    // label: wipes in from the line's end, 60 ms behind it
    const kl = Math.max(0, M.spring(t - t0 - 0.06 - 0.12, M.S.base) - out);
    c.globalAlpha = 1; c.fillStyle = color; c.font = font; c.textBaseline = 'alphabetic'; c.textAlign = side > 0 ? 'left' : 'right';
    const tx = lx + side * 1.4 * u, w = Math.max(c.measureText(label).width, sub ? (c.font = subFont || font, c.measureText(sub).width) : 0);
    c.save(); c.beginPath();
    const cw = w * kl + 2 * u; c.rect(side > 0 ? tx - u : tx - cw + u, ey - 6 * u, cw, 12 * u); c.clip();
    c.font = font; c.fillText(label, tx, ey - 0.9 * u);
    if (sub) { c.font = subFont || font; c.globalAlpha = 0.6; c.fillText(sub, tx, ey + 3.2 * u); }
    c.restore(); c.restore();
    return { text: label, x: side > 0 ? tx : tx - w, y: ey - 4 * u, w, h: 8 * u };
  };

  S3.bloom = (c, p, { r = 20, color = '#5fe3cf', amount = 1 } = {}) => {
    if (!p || amount <= 0) return;
    c.save(); c.globalCompositeOperation = 'screen'; c.globalAlpha = Math.min(1, amount);
    const g = c.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
    g.addColorStop(0, color); g.addColorStop(0.35, M.mixColor(color, '#000000', 0.55)); g.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = g; c.fillRect(p.x - r, p.y - r, 2 * r, 2 * r); c.restore();
  };

  S3.sweepBand = (t, t0, dur, { from = -0.25, to = 1.25 } = {}) => {
    const p = (t - t0) / dur; if (p < 0 || p > 1) return NaN; return from + (to - from) * p;
  };

  S3.lockup = (c, t, { text, x, y, size, font, color = '#eef0f2', dim = '#4a4f57', t0 = 0, track0 = 0.42, track1 = 0.3, settle = 3, band = NaN, bandW = 0.18, lit = 1, align = 'center' }) => {
    const lt = Math.max(0, t - t0), q = Math.min(1, lt / settle), e = q < 0.6 ? q / 0.6 * 0.75 : 0.75 + 0.25 * Math.sin((q - 0.6) / 0.4 * Math.PI / 2);
    const tr = (track0 + (track1 - track0) * e) * size;
    c.save(); c.font = font.replace('{}', Math.round(size)); c.textBaseline = 'alphabetic'; c.textAlign = 'left';
    const ws = [...text].map(ch => c.measureText(ch).width), W = ws.reduce((a, b) => a + b, 0) + tr * (ws.length - 1);
    let cx = align === 'center' ? x - W / 2 : align === 'right' ? x - W : x; const x0 = cx;
    [...text].forEach((ch, i) => {
      const mid = (cx + ws[i] / 2 - x0) / W, d = isNaN(band) ? 1 : Math.abs(mid - band) / bandW;
      const under = isNaN(band) ? 0 : Math.max(0, 1 - d * d);
      const base = Math.min(1, lit), k = Math.min(1, Math.max(base, under));
      c.fillStyle = M.mixColor(dim, color, k); c.fillText(ch, cx, y); cx += ws[i] + tr;
    });
    c.restore();
    return { w: W, h: size * 0.75, x0 };
  };

  S3.swatches = (c, t, { x, y, u, items, keys, font, color = '#d9dde2', accent = '#5fe3cf', t0 = 0, gap = 9 }) => {
    if (t < t0) return null;
    const k = M.spring(t - t0, M.S.base), n = items.length, x0 = x - ((n - 1) * gap * u) / 2;
    const idx = M.track(t, keys.map(([tt, i]) => [tt, i]), 'base');
    const cur = keys.reduce((a, [tt, i]) => (t >= tt ? i : a), keys[0][1]);
    c.save(); c.globalAlpha = Math.min(1, k * 1.3);
    items.forEach((it, i) => {
      const cx = x0 + i * gap * u, cy = y + (1 - k) * 3 * u * (1 + i * 0.3);
      c.fillStyle = it.color; c.beginPath(); c.arc(cx, cy, 1.5 * u, 0, Math.PI * 2); c.fill();
      c.strokeStyle = 'rgba(255,255,255,0.18)'; c.lineWidth = 0.12 * u; c.stroke();
    });
    const rx = x0 + idx * gap * u;
    c.strokeStyle = accent; c.lineWidth = 0.2 * u; c.beginPath(); c.arc(rx, y + (1 - k) * 3 * u, 2.5 * u, 0, Math.PI * 2); c.stroke();
    c.fillStyle = color; c.font = font; c.textAlign = 'center'; c.textBaseline = 'alphabetic';
    const label = items[cur].name, ky = keys.find(([tt, i]) => i === cur)[0], kk = M.spring(t - ky, M.S.snappy);
    c.save(); c.beginPath(); c.rect(x - 30 * u, y + 4.6 * u, 60 * u, 5 * u); c.clip();
    c.fillText(label, rx, y + 8 * u + (1 - kk) * 4 * u); c.restore();
    c.restore();
    return { text: label, x: rx - 8 * u, y: y + 4.6 * u, w: 16 * u, h: 5 * u };
  };

  S3.grade = (c, L, { vignette = 0.55, tint = null, tintAmt = 0.06 } = {}) => {
    c.save();
    if (tint) { c.globalCompositeOperation = 'soft-light'; c.globalAlpha = tintAmt; c.fillStyle = tint; c.fillRect(0, 0, L.W, L.H); }
    c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
    const r = Math.hypot(L.W, L.H) / 2, g = c.createRadialGradient(L.W / 2, L.H * 0.48, r * 0.35, L.W / 2, L.H / 2, r);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(0,0,0,${vignette})`);
    c.fillStyle = g; c.fillRect(0, 0, L.W, L.H); c.restore();
  };

  S3.leak = (c, L, t, { color = '#9fb8d6', amount = 0.12, x = 0.95, y = 0.2, r = 0.6, drift = 0.02 } = {}) => {
    const a = Math.min(0.2, amount) * (0.85 + 0.15 * Math.sin(t * 0.9)), px = L.W * (x + drift * Math.sin(t * 0.35)), py = L.H * (y + drift * Math.cos(t * 0.27));
    const R = Math.max(L.W, L.H) * r;
    c.save(); c.globalCompositeOperation = 'screen'; c.globalAlpha = a;
    const g = c.createRadialGradient(px, py, 0, px, py, R); g.addColorStop(0, color); g.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = g; c.fillRect(0, 0, L.W, L.H); c.restore();
  };

  window.STYLES = window.STYLES || {};
  window.STYLES.studio3d = S3;
})();
