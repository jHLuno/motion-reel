// styles/blocks.js: the colour-block poster look (Swiss / constructivist / Bauhaus graphic motion).
// Load after lib/motion.js (needs window.M); attaches to window.STYLES.blocks. Every function is a pure function
// of its arguments (time comes in as `t` or a progress `p`); no randomness at all. Hard edges only: nothing here
// draws a gradient, a shadow, a blur or partial opacity.
//
// const BL = STYLES.blocks;
//
// grid(L, {cols=12, rows=8, gutter=1.2, box=L.safe})            -> g   modular grid every block snaps to
//     gutter is in L.u. g.x(c) left edge of column c (0..cols, fractions allowed), g.y(r) top of row r,
//     g.xe(c) / g.ye(r) the right / bottom edge of the c-th column / r-th row (1-based count: xe(12) = box right),
//     g.rect(c, r, cs=1, rs=1) -> {x, y, w, h} spanning cs columns and rs rows (gutters inside, not outside),
//     g.cw, g.rh (one column / row), g.gut, g.box, g.frame ({x:0, y:0, w:W, h:H}).
// gridLines(c, g, {p=1, color, w=0.12 (u), cols=true, rows=false, L})   the grid drawn as hairlines that grow
//     from the top/left edge with p (a reveal device: "the poster is being set"). Use for <= 0.6 s, then remove.
// cover(t, t0, preset='cover')  progress 0..1 of a hard wipe that starts at t0, clamped (no visible overshoot on
//     a covering plane). 'cover' = {duration: 0.42, bounce: 0.1}: the leading edge crosses the frame in ~0.2 s.
// plane(c, p, {rect, color, from='left', mode='wipe'})   a flat rect revealed from one edge.
//     mode 'wipe': the rect is masked, its edge travels from `from` across it; 'slide': the whole rect travels in
//     from outside the frame along `from` (needs L via rect.L or the frame size in rect.W/H; defaults to wipe).
//     from: 'left' | 'right' | 'top' | 'bottom'. Returns the clip rect used (for drawing content inside it).
// blockWipe(c, t, {at, from='left', color, drawOut, drawIn, mode='wipe', preset='cover', edge, corner, dir, fromRect, L})
//     The signature transition: a plane of `color` crosses the frame and IS the next poster's ground. Paints
//     drawOut() under it, then clips to the plane, fills `color` and calls drawIn() inside the clip, so the next
//     poster arrives already inside its own background. mode 'wipe' (edge from `from`), 'swing' (a quadrant
//     rotates 90 deg around frame corner `corner` = 'tl'|'tr'|'bl'|'br', `dir` = 1 or -1 picks the sweep side),
//     'split' (two half-planes from opposite edges meet in the middle; from = 'left' means left+right),
//     'grow' (a plane already on screen, fromRect = {x, y, w, h}, grows to fill the frame: a bar becomes the ground).
//     edge = {color, w (in u)} draws an ink bar on the leading edge (constructivist). Returns {p, done}.
// arc(c, {x, y, r, span=2PI, rot=0, color})   circle (span 2PI), half-circle (span PI, flat side at angle rot),
//     quarter (PI/2). Morph circle <-> half by springing `span`; the flat side stays put.
// bar(c, {x, y, w, h, p=1, from='left', color})   a bar that extends along its length from one end with p.
// tri(c, {x, y, w, h, corner='bl', p=1, color})   right triangle filling the rect; the right angle sits at
//     `corner`; p scales it from that corner (0 -> nothing, 1 -> full).
// stripes(c, {x, y, w, h, n, gap=0.5, color, p=1, from='left'})   n horizontal bars with gaps (gap = fraction of
//     bar height); the Bauhaus "sun over water" device when drawn over a circle in the ground colour.
// fitType(L, text, {family, weight=900, track=-0.02, w, max})   px size at which `text` fits width w with tracking.
// text(c, str, {x, y, size, family, weight=900, color, track=-0.02, p=1, align='left', mask=true, rise=1})
//     One line of uppercase type, baseline at y. With mask, the line is clipped to its own box and rises
//     from below its baseline as p goes 0 -> 1 (rise = how many line heights it travels). Returns the width.
// lines(c, t, rows, {at, stagger=0.045, preset='heavy', ...text options})   rows = [{s, x, y, size, color, ...}];
//     each row rises on its own spring, `stagger` s apart. Returns the widths.
// band(c, t, {x, y, len, h, angle=0, color, ink, text, size, family, weight=700, speed=120, p=1, sep='  /  '})
//     A rotated strip (x, y = start of its centre line), length len*p, with `text` repeated and scrolling at
//     `speed` px/s along it. The "rotated text band" of constructivist posters.
// swaps(t, times)    how many palette swaps have passed at t (hard swaps: the count steps, nothing blends).
// rotate(list, k)    list rotated by k: rotate([cobalt, red, yellow], 1) -> [red, yellow, cobalt]. With swaps():
//     const [ground, shape, accent] = BL.rotate(P, BL.swaps(t, T.swaps));
// breathe(G, t, amt=0.015, tau=0.18)   1 + amt * beat pulse: the life of a settled poster.
(() => {
  const M = window.M;
  const TAU = Math.PI * 2;
  const PRESETS = { cover: { duration: 0.42, bounce: 0.1 } };
  const pr = p => (typeof p === 'string' ? (PRESETS[p] || M.S[p]) : p) || PRESETS.cover;

  function grid(L, { cols = 12, rows = 8, gutter = 1.2, box = L.safe } = {}) {
    const gut = gutter * L.u;
    const cw = (box.w - (cols - 1) * gut) / cols, rh = (box.h - (rows - 1) * gut) / rows;
    const x = c => box.l + c * (cw + gut), y = r => box.t + r * (rh + gut);
    return {
      cols, rows, gut, cw, rh, box, x, y,
      xe: c => x(c) - gut, ye: r => y(r) - gut,
      rect: (c, r, cs = 1, rs = 1) => ({ x: x(c), y: y(r), w: cs * cw + (cs - 1) * gut, h: rs * rh + (rs - 1) * gut }),
      frame: { x: 0, y: 0, w: L.W, h: L.H },
    };
  }

  function gridLines(c, g, { p = 1, color = '#111', w = 0.12, cols = true, rows = false, L } = {}) {
    if (p <= 0) return;
    const lw = Math.max(1, w * (L ? L.u : 10.8)), H = g.frame.h, W = g.frame.w;
    c.fillStyle = color;
    if (cols) for (let i = 0; i <= g.cols; i++) {
      const pi = M.clamp(p * 1.4 - i * 0.03), xs = [i === 0 ? g.x(0) : g.xe(i), i < g.cols ? g.x(i) : null];
      for (const xx of xs) if (xx != null) c.fillRect(Math.round(xx - lw / 2), 0, lw, H * pi);
    }
    if (rows) for (let j = 0; j <= g.rows; j++) {
      const pj = M.clamp(p * 1.4 - j * 0.04), y = j === 0 ? g.y(0) : g.ye(j);
      c.fillRect(0, Math.round(y - lw / 2), W * pj, lw);
    }
  }

  const cover = (t, t0, preset = 'cover') => M.clamp(M.spring(t - t0, pr(preset)));

  // the part of rect revealed at progress p, travelling from `from`
  function wipeRect(r, p, from) {
    p = M.clamp(p);
    if (from === 'left') return { x: r.x, y: r.y, w: r.w * p, h: r.h };
    if (from === 'right') return { x: r.x + r.w * (1 - p), y: r.y, w: r.w * p, h: r.h };
    if (from === 'top') return { x: r.x, y: r.y, w: r.w, h: r.h * p };
    return { x: r.x, y: r.y + r.h * (1 - p), w: r.w, h: r.h * p };
  }

  function plane(c, p, { rect, color, from = 'left', mode = 'wipe' }) {
    let r;
    if (mode === 'slide') {
      const W = rect.W || 1e4, H = rect.H || 1e4, q = 1 - p;
      const dx = from === 'left' ? -(rect.x + rect.w) * q : from === 'right' ? (W - rect.x) * q : 0;
      const dy = from === 'top' ? -(rect.y + rect.h) * q : from === 'bottom' ? (H - rect.y) * q : 0;
      r = { x: rect.x + dx, y: rect.y + dy, w: rect.w, h: rect.h };
    } else r = wipeRect(rect, p, from);
    if (r.w > 0 && r.h > 0) { c.fillStyle = color; c.fillRect(r.x, r.y, r.w, r.h); }
    return r;
  }

  function blockWipe(c, t, { at, from = 'left', color, drawOut, drawIn, mode = 'wipe', preset = 'cover', edge, corner = 'bl', dir = 1, fromRect, L }) {
    const W = L ? L.W : c.canvas.width, H = L ? L.H : c.canvas.height, u = L ? L.u : Math.min(W, H) / 100;
    const p = t < at ? 0 : cover(t, at, preset);
    if (p >= 1) { c.save(); c.fillStyle = color; c.fillRect(0, 0, W, H); drawIn && drawIn(); c.restore(); return { p, done: true }; }
    if (p <= 0) { drawOut && drawOut(); return { p, done: false }; }
    drawOut && drawOut();
    c.save();
    c.beginPath();
    let edgeFn = null;
    if (mode === 'swing') {
      const px = corner[1] === 'l' ? 0 : W, py = corner[0] === 't' ? 0 : H;
      const sx = corner[1] === 'l' ? 1 : -1, sy = corner[0] === 't' ? 1 : -1, big = (W + H) * 2;
      const a = dir * (Math.PI / 2) * (1 - p);
      const cs = Math.cos(a), sn = Math.sin(a);
      const pt = (x, y) => [px + x * cs - y * sn, py + x * sn + y * cs];
      const q = [pt(0, 0), pt(sx * big, 0), pt(sx * big, sy * big), pt(0, sy * big)];
      c.moveTo(...q[0]); q.slice(1).forEach(v => c.lineTo(...v)); c.closePath();
      edgeFn = () => { const ew = (edge.w || 1.2) * u; c.save(); c.translate(px, py); c.rotate(a); c.fillStyle = edge.color; c.fillRect(0, sy > 0 ? 0 : -ew, sx * big, ew); c.restore(); };
      // the leading edge is the side that sweeps into the frame: the x axis of the quadrant when dir and sy agree
    } else if (mode === 'grow') {
      const f = fromRect, r = { x: M.lerp(f.x, 0, p), y: M.lerp(f.y, 0, p), w: M.lerp(f.w, W, p), h: M.lerp(f.h, H, p) };
      c.rect(r.x, r.y, r.w, r.h);
      edgeFn = () => {};
    } else if (mode === 'split') {
      const horiz = from === 'left' || from === 'right';
      const a = wipeRect({ x: 0, y: 0, w: horiz ? W / 2 : W, h: horiz ? H : H / 2 }, p, horiz ? 'left' : 'top');
      const b = wipeRect({ x: horiz ? W / 2 : 0, y: horiz ? 0 : H / 2, w: horiz ? W / 2 : W, h: horiz ? H : H / 2 }, p, horiz ? 'right' : 'bottom');
      c.rect(a.x, a.y, a.w, a.h); c.rect(b.x, b.y, b.w, b.h);
      edgeFn = () => { const ew = (edge.w || 1.2) * u; c.fillStyle = edge.color; if (horiz) { c.fillRect(a.x + a.w - ew, 0, ew, H); c.fillRect(b.x, 0, ew, H); } else { c.fillRect(0, a.y + a.h - ew, W, ew); c.fillRect(0, b.y, W, ew); } };
    } else {
      const r = wipeRect({ x: 0, y: 0, w: W, h: H }, p, from);
      c.rect(r.x, r.y, r.w, r.h);
      edgeFn = () => {
        const ew = (edge.w || 1.2) * u; c.fillStyle = edge.color;
        if (from === 'left') c.fillRect(r.x + r.w - ew, 0, ew, H); else if (from === 'right') c.fillRect(r.x, 0, ew, H);
        else if (from === 'top') c.fillRect(0, r.y + r.h - ew, W, ew); else c.fillRect(0, r.y, W, ew);
      };
    }
    c.clip();
    c.fillStyle = color; c.fillRect(0, 0, W, H);
    drawIn && drawIn();
    if (edge) edgeFn();
    c.restore();
    return { p, done: false };
  }

  function arc(c, { x, y, r, span = TAU, rot = 0, color }) {
    if (r <= 0 || span <= 0) return;
    c.fillStyle = color; c.beginPath();
    if (span >= TAU - 0.12) c.arc(x, y, r, 0, TAU);   // snap the last sliver shut: a hairline wedge reads as a crack
    else { c.moveTo(x, y); c.arc(x, y, r, rot + Math.PI - span, rot + Math.PI); c.closePath(); }
    c.fill();
  }

  function bar(c, { x, y, w, h, p = 1, from = 'left', color }) {
    const r = wipeRect({ x, y, w, h }, p, from);
    if (r.w > 0 && r.h > 0) { c.fillStyle = color; c.fillRect(r.x, r.y, r.w, r.h); }
  }

  function tri(c, { x, y, w, h, corner = 'bl', p = 1, color }) {
    if (p <= 0) return;
    const cx = corner[1] === 'l' ? x : x + w, cy = corner[0] === 't' ? y : y + h;
    const ox = corner[1] === 'l' ? x + w : x, oy = corner[0] === 't' ? y + h : y;
    c.fillStyle = color; c.beginPath();
    c.moveTo(cx, cy); c.lineTo(M.lerp(cx, ox, p), cy); c.lineTo(cx, M.lerp(cy, oy, p)); c.closePath(); c.fill();
  }

  function stripes(c, { x, y, w, h, n, gap = 0.5, color, p = 1, from = 'left' }) {
    const bh = h / (n + (n - 1) * gap);
    for (let i = 0; i < n; i++) bar(c, { x, y: y + i * bh * (1 + gap), w, h: bh, p: M.clamp(p * 1.3 - i * 0.06), from: i % 2 ? (from === 'left' ? 'right' : 'left') : from, color });
  }

  const meas = document.createElement('canvas').getContext('2d');
  function fitType(L, text, { family, weight = 900, track = -0.02, w, max = 1e4 }) {
    meas.font = `${weight} 100px ${family}`; meas.letterSpacing = `${track * 100}px`;
    const tw = meas.measureText(text).width; meas.letterSpacing = '0px';
    return Math.min(max, Math.floor((100 * w) / Math.max(1, tw)));
  }

  function text(c, str, { x, y, size, family, weight = 900, color, track = -0.02, p = 1, align = 'left', mask = true, rise = 1, capH = 0.78 }) {
    c.save();
    c.font = `${weight} ${size}px ${family}`; c.letterSpacing = `${(track * size).toFixed(2)}px`;
    c.textBaseline = 'alphabetic'; c.textAlign = 'left';
    const w = c.measureText(str).width - track * size;
    const x0 = align === 'left' ? x : align === 'right' ? x - w : x - w / 2;
    if (p <= 0) { c.restore(); return w; }
    if (mask) { c.beginPath(); c.rect(x0 - size * 0.1, y - size * (capH + 0.12), w + size * 0.2, size * (capH + 0.12) + size * 0.08); c.clip(); }
    c.fillStyle = color;
    c.fillText(str, x0, y + (mask ? (1 - p) * size * (capH + 0.2) * rise : 0));
    c.restore();
    return w;
  }

  function lines(c, t, rows, { at, stagger = 0.045, preset = 'heavy', ...o }) {
    return rows.map((r, i) => text(c, r.s, { ...o, ...r, p: M.spring(t - (at + i * stagger + (r.delay || 0)), M.S[preset] || preset) }));
  }

  function band(c, t, { x, y, len, h, angle = 0, color, ink, text: str, size, family, weight = 700, speed = 120, p = 1, sep = '  /  ', track = 0.04 }) {
    if (p <= 0) return;
    c.save(); c.translate(x, y); c.rotate(angle);
    const l = len * M.clamp(p);
    c.fillStyle = color; c.fillRect(0, -h / 2, l, h);
    if (str) {
      c.beginPath(); c.rect(0, -h / 2, l, h); c.clip();
      const fs = size || h * 0.62;
      c.font = `${weight} ${fs}px ${family}`; c.letterSpacing = `${(track * fs).toFixed(2)}px`;
      c.textBaseline = 'middle'; c.fillStyle = ink;
      const unit = str + sep, uw = c.measureText(unit).width;
      let off = -((t * speed) % uw); if (off > 0) off -= uw;
      for (let xx = off; xx < len; xx += uw) c.fillText(unit, xx, fs * 0.04);
    }
    c.restore();
  }

  const swaps = (t, times) => times.filter(s => t >= s).length;
  const rotate = (list, k) => list.map((_, i) => list[(((i + k) % list.length) + list.length) % list.length]);
  const breathe = (G, t, amt = 0.015, tau = 0.18) => 1 + amt * G.pulse(t, tau);

  window.STYLES = window.STYLES || {};
  window.STYLES.blocks = { grid, gridLines, cover, plane, blockWipe, arc, bar, tri, stripes, fitType, text, lines, band, swaps, rotate, breathe, PRESETS };
})();
