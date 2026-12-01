// styles/data.js: the data-story look (the numbers are the hero). One chart type per film, real data only.
// Load after lib/motion.js and lib/fx.js (needs window.M, window.FX); attaches to window.STYLES.data.
// Every function is a pure function of its arguments (time comes in as `t`); no randomness. Fonts are passed in as
// a family string; numbers are always drawn in fixed cells (FX.drawTabular), so counting digits never jitter.
// Colours come from the caller's STYLE: `color` (THE data colour), `ink`, `grid`, `mute`, `ground`, `card`.
//
// const D = STYLES.data;
//
// fmt(v, {dec=0, sep=','})                 '2,397' (thousands separators, fixed decimals, minus as U+2212).
// along(t, keys, {ends='ease'})           value along monotone-cubic keys [[t, v], ...]: e.g. the fractional data
//     index the line has reached. Speed is continuous across keys and the value never overshoots a key (so the line
//     never draws past a real data point and back). ends 'ease' starts and ends at zero speed; 'linear' does not.
// crossings(keys, {from, to, step=1})       times at which along() passes each whole value (one sound per year).
// domain(t, keys, preset='base')           an axis max that rescales on springs in LOG space: keys [[t, max], ...].
//     A 250 -> 2500 jump reads as one squeeze instead of a fast start and a crawl.
// frame(t, keys, preset='base')            the chart's box {x, y, w, h} as an M.track of rects: the camera that
//     reframes the chart. Everything (gridlines, line, labels) is laid out from this box, so type stays crisp.
// scales(box, {x0, x1, ymax, ymin=0})       -> {x(v), y(v)}: data -> px inside box.
// levelOf(v, steps)                        the largest "nice" step (1-2-5 series by default) that divides v.
// axes(c, t, {box, ymax, t0, values, steps, minGap=90, font, px, grid, ink, mute, fmtLabel, stagger=0.03,
//          mark, xTicks, xs, unit})
//     Gridlines at FIXED data values (`values`), so when ymax changes they slide and the old max squeezes to the
//     floor. A gridline is visible while its level's spacing in px >= minGap (fades over minGap/2); lines above the
//     box fade out. Draw-on: from t0 each gridline grows left -> right on a heavy-ish spring, `stagger` s apart,
//     bottom first; its label rises 0.6 u. The baseline (0) is ink and draws first. Labels sit on the line at the
//     box's left edge (inside). mark = {value, label, p} draws one line in ink with a right-hand label at alpha p
//     (the "old top" during a rescale; its label stays left of maxX when the camera pushes the box off-frame). xTicks = [{v, label}] with xs(v) -> px draws year labels under the baseline.
// line(c, pts, {upto, color, w, area=0.1, base})   polyline through px points drawn along its length up to the
//     fractional index `upto` (the head is interpolated between points); area fills to y=`base` at alpha `area`.
//     Returns the head {x, y, i: upto}.
// head(c, {x, y, r, color, ring, ringW})    the head: a solid dot with a ground-coloured ring. No glow, ever.
// liveLabel(c, {x, y, top, sub, color, mute, card, font, px, bounds, dx, dy, p=1})   a chip riding the head:
//     `top` (the value, tabular, bold, data colour) over `sub` (the year, mute). Sits up-left of (x, y) by dx, dy
//     (in px) and is clamped into `bounds` {x, y, w, h}, so it never flips sides with a jump. Returns its rect.
//     measure: true returns the rect without drawing (to hand the label's position to another element).
// countLock(t, {value, text, lock, step=0.07})   the count-up that locks on a beat: before the lock window it
//     shows fmt(value) (pass the live value: the head's), then FX.scrambleNumber locks `text` digit by digit so
//     the last digit lands exactly at `lock`. Returns {str, done, locked(i)}.
// bigNumber(c, str, x, y, {font, px, color, unit, unitColor, unitPx, track=-0.03, pulse=0, align='left'})
//     the hero number in fixed cells, plus a unit set smaller after it; pulse (0..1, e.g. FX.hitPulse) scales it
//     up to +3 % around its left baseline. Returns its width.
// callout(c, t, {t0, t1, anchor, elbow, end, text, sub, font, px, color, ink, mute, w})   annotation that arrives
//     AFTER its value: anchor dot pops (snappy), leader draws anchor -> elbow -> end in 0.3 s, the label wipes in
//     from the leader side 0.15 s later. t1 retracts it (label first, then the leader back to the anchor).
// wipeText(c, str, x, y, {p, font, color, align='left', rise=0.35})   one line revealed by a left -> right mask
//     with a small rise (p 0..1, drive with a spring). Returns its width.
// bars(c, t, {box, values, ymax, t0, stagger=0.05, color, gap=0.28, preset, labels, font, px, mute})
//     the alternative chart mode: bars grow from the baseline on springs (bounce 0.08), 40-60 ms apart.
//     Returns [{x, y, w, h}] per bar (for labels and callouts).
// units(c, t, {t0, n, cols=10, x, y, cell, gap=0.18, color, stagger=0.018, preset='snappy', slots, slotColor, r})
//     a comparison unit: n squares (1 square = some real quantity) pop in reading order on snappy springs.
//     slots draws the empty grid of `slots` outlines first (capacity). Returns {w, h, done}.
// source(c, {text, x, y, w, font, px, color, rule})   the footnote / source line, with a hairline rule above.
(() => {
  const M = window.M;
  const { clamp, lerp } = M;
  const FX = () => window.FX;

  function fmt(v, { dec = 0, sep = ',' } = {}) {
    const s = Math.abs(v).toFixed(dec), [i, d] = s.split('.');
    return (v < 0 ? '−' : '') + i.replace(/\B(?=(\d{3})+(?!\d))/g, sep) + (d ? '.' + d : '');
  }

  // monotone cubic Hermite (Fritsch-Carlson) through keys
  function along(t, keys, { ends = 'ease' } = {}) {
    const n = keys.length;
    if (t <= keys[0][0]) return keys[0][1];
    if (t >= keys[n - 1][0]) return keys[n - 1][1];
    const d = [], m = new Array(n).fill(0);
    for (let k = 0; k < n - 1; k++) d.push((keys[k + 1][1] - keys[k][1]) / (keys[k + 1][0] - keys[k][0]));
    for (let k = 1; k < n - 1; k++) m[k] = d[k - 1] * d[k] <= 0 ? 0 : (d[k - 1] + d[k]) / 2;
    if (ends === 'linear') { m[0] = d[0]; m[n - 1] = d[n - 2]; }
    for (let k = 0; k < n - 1; k++) {
      if (d[k] === 0) { m[k] = 0; m[k + 1] = 0; continue; }
      const a = m[k] / d[k], b = m[k + 1] / d[k], s = a * a + b * b;
      if (s > 9) { const tau = 3 / Math.sqrt(s); m[k] = tau * a * d[k]; m[k + 1] = tau * b * d[k]; }
    }
    let k = 0; while (t > keys[k + 1][0]) k++;
    const h = keys[k + 1][0] - keys[k][0], u = (t - keys[k][0]) / h, u2 = u * u, u3 = u2 * u;
    return (2 * u3 - 3 * u2 + 1) * keys[k][1] + (u3 - 2 * u2 + u) * h * m[k] + (-2 * u3 + 3 * u2) * keys[k + 1][1] + (u3 - u2) * h * m[k + 1];
  }
  function crossings(keys, { from, to, step = 1, o } = {}) {
    const t0 = keys[0][0], t1 = keys[keys.length - 1][0], out = [];
    from = from ?? Math.ceil(keys[0][1]); to = to ?? Math.floor(keys[keys.length - 1][1]);
    for (let v = from; v <= to + 1e-9; v += step) {
      let lo = t0, hi = t1;
      for (let i = 0; i < 40; i++) { const mid = (lo + hi) / 2; if (along(mid, keys, o) < v - 1e-9) lo = mid; else hi = mid; }
      out.push(hi);
    }
    return out;
  }

  const domain = (t, keys, preset = 'base') => Math.exp(M.track(t, keys.map(([kt, v, p]) => [kt, Math.log(v), p]), preset));
  const frame = (t, keys, preset = 'base') => M.track(t, keys, preset);
  const scales = (box, { x0, x1, ymax, ymin = 0 }) => ({
    x: v => box.x + (v - x0) / (x1 - x0) * box.w,
    y: v => box.y + box.h - (v - ymin) / (ymax - ymin) * box.h,
  });

  const STEPS = []; for (let e = -2; e <= 9; e++) for (const b of [1, 2, 5]) STEPS.push(b * 10 ** e);
  function levelOf(v, steps = STEPS) {
    let best = 0;
    for (const s of steps) { const r = v / s; if (r >= 1 - 1e-9 && Math.abs(r - Math.round(r)) < 1e-6) best = s; }
    return best;
  }

  function axes(c, t, o) {
    const { box, ymax, t0 = -10, values = [], steps = STEPS, minGap = 90, font = 'sans-serif', px = 24, grid = '#ccc',
      ink = '#111', mute = '#666', fmtLabel = v => fmt(v), stagger = 0.03, mark = null, xTicks = null, xs = null, lw = 1.5,
      unit = '', maxX = Infinity } = o;
    const yOf = v => box.y + box.h - v / ymax * box.h;
    const grow = i => clamp(M.spring(t - t0 - i * stagger, { duration: 0.7, bounce: 0 }));
    c.save(); c.font = `400 ${px}px ${font}`; c.textBaseline = 'alphabetic';
    // gridlines, bottom first
    values.forEach((v, i) => {
      const y = yOf(v), lev = levelOf(v, steps), gap = lev / ymax * box.h;
      let a = M.smooth(clamp((gap - minGap) / (minGap * 0.5)));
      a *= clamp((y - (box.y - px * 2)) / (px * 2));                 // above the box: fade out
      const g = grow(i + 1); if (a <= 0.004 || g <= 0) return;
      c.globalAlpha = a; c.fillStyle = grid; c.fillRect(box.x, Math.round(y - lw / 2), box.w * g, lw);
      const lp = clamp((g - 0.3) / 0.7);
      c.globalAlpha = M.smooth(clamp((a - 0.55) / 0.45)) * lp; c.fillStyle = mute; c.textAlign = 'left';   // labels only for settled levels
      c.fillText(fmtLabel(v) + (v === values[values.length - 1] && unit ? ' ' + unit : ''), box.x, y - px * 0.45 + (1 - lp) * px * 0.6);
    });
    c.globalAlpha = 1;
    if (mark && mark.p > 0.004) {
      const y = yOf(mark.value);
      c.globalAlpha = mark.p; c.fillStyle = ink; c.fillRect(box.x, Math.round(y - lw), box.w, lw * 2);
      c.font = `600 ${px}px ${font}`; c.textAlign = 'right'; c.fillText(mark.label, Math.min(box.x + box.w, maxX), y - px * 0.45);
      c.globalAlpha = 1; c.font = `400 ${px}px ${font}`;
    }
    // baseline
    const g0 = grow(0); c.fillStyle = ink; c.fillRect(box.x, Math.round(box.y + box.h - lw), box.w * g0, lw * 1.5);
    if (xTicks && xs) xTicks.forEach(({ v, label }, i) => {
      const x = xs(v), p = clamp((g0 * box.w - (x - box.x)) / (px * 2)), lp = clamp(M.spring(t - t0 - 0.1 - i * stagger * 2, M.S.snappy));
      if (p <= 0) return;
      c.fillStyle = ink; c.fillRect(Math.round(x - lw / 2), box.y + box.h, lw, px * 0.45 * p);
      c.globalAlpha = lp; c.fillStyle = mute; c.textAlign = i === 0 ? 'left' : i === xTicks.length - 1 ? 'right' : 'center';
      c.fillText(label, x, box.y + box.h + px * 1.55 + (1 - lp) * px * 0.5); c.globalAlpha = 1;
    });
    c.restore();
  }

  function line(c, pts, { upto = pts.length - 1, color = '#00f', w = 4, area = 0.1, base = null } = {}) {
    upto = clamp(upto, 0, pts.length - 1);
    const k = Math.floor(upto), f = upto - k, path = pts.slice(0, k + 1);
    if (f > 0 && k + 1 < pts.length) path.push([lerp(pts[k][0], pts[k + 1][0], f), lerp(pts[k][1], pts[k + 1][1], f)]);
    const hd = path[path.length - 1];
    c.save();
    if (area > 0 && base != null && path.length > 1) {
      c.globalAlpha = area; c.fillStyle = color; c.beginPath(); c.moveTo(path[0][0], base);
      path.forEach(([x, y]) => c.lineTo(x, y)); c.lineTo(hd[0], base); c.closePath(); c.fill(); c.globalAlpha = 1;
    }
    if (path.length > 1) {
      c.strokeStyle = color; c.lineWidth = w; c.lineJoin = 'round'; c.lineCap = 'round';
      c.beginPath(); path.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke();
    }
    c.restore();
    return { x: hd[0], y: hd[1], i: upto };
  }

  function head(c, { x, y, r = 10, color = '#00f', ring = '#fff', ringW = 4 }) {
    c.save(); c.fillStyle = ring; c.beginPath(); c.arc(x, y, r + ringW, 0, Math.PI * 2); c.fill();
    c.fillStyle = color; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); c.restore();
  }

  function liveLabel(c, { x, y, top, sub = '', color = '#00f', mute = '#666', card = '#fff', font = 'sans-serif', px = 30,
    bounds = null, dx = 0, dy = 0, p = 1, alpha = 1, measure = false }) {
    if (!measure && (p <= 0 || alpha <= 0)) return null;
    c.save(); c.font = `700 ${px}px ${font}`;
    const cell = c.measureText('0').width, tw = [...top].reduce((s, ch) => s + (/[0-9]/.test(ch) ? cell : c.measureText(ch).width), 0);
    c.font = `400 ${px * 0.62}px ${font}`; const sw = c.measureText(sub).width;
    const pad = px * 0.42, w = Math.max(tw, sw) + pad * 2, h = px * (sub ? 1.95 : 1.25) + pad * 0.9;
    let rx = x - w - dx, ry = y - h - dy;
    if (bounds) { rx = clamp(rx, bounds.x, bounds.x + bounds.w - w); ry = clamp(ry, bounds.y, bounds.y + bounds.h - h); }
    if (measure) { c.restore(); return { x: rx, y: ry, w, h }; }
    const s = lerp(0.6, 1, p); c.globalAlpha = alpha * clamp(p * 2);
    c.translate(rx + w, ry + h); c.scale(s, s); c.translate(-(rx + w), -(ry + h));
    c.fillStyle = card; c.beginPath(); c.roundRect(rx, ry, w, h, px * 0.22); c.fill();
    c.textBaseline = 'alphabetic'; c.textAlign = 'left';
    if (sub) { c.fillStyle = mute; c.fillText(sub, rx + pad, ry + pad * 0.6 + px * 0.62); }
    c.font = `700 ${px}px ${font}`; c.fillStyle = color;
    FX().drawTabular(c, top, rx + pad, ry + h - pad * 0.85, { cell });
    c.restore();
    return { x: rx, y: ry, w, h };
  }

  function countLock(t, { value, text, lock, step = 0.07 }) {
    const n = [...String(text)].filter(ch => /[0-9]/.test(ch)).length, t0 = lock - (n - 1) * step;
    if (t < t0) return { str: fmt(value), done: false, locked: () => 1 };
    const str = FX().scrambleNumber(t, { t0, text, step, lead: 0, seed: 'data:' + text, noise: '–' }); // placeholders, never a fake value
    return { str, done: t >= lock, locked: () => 1 };
  }

  function bigNumber(c, str, x, y, { font = 'sans-serif', px = 160, weight = 900, color = '#00f', unit = '', unitColor, unitPx,
    unitWeight = 700, track = -0.03, pulse = 0, align = 'left' } = {}) {
    c.save(); c.font = `${weight} ${px}px ${font}`; c.letterSpacing = `${track * px}px`; c.textBaseline = 'alphabetic';
    const cell = c.measureText('0').width;
    const w = [...str].reduce((s, ch) => s + (/[0-9]/.test(ch) ? cell : c.measureText(ch).width), 0);
    c.font = `${unitWeight} ${unitPx || px * 0.34}px ${font}`; const uw = unit ? c.measureText(' ' + unit).width : 0;
    const x0 = align === 'right' ? x - w - uw : align === 'center' ? x - (w + uw) / 2 : x;
    const s = 1 + 0.03 * pulse; c.translate(x0, y); c.scale(s, s); c.translate(-x0, -y);
    c.font = `${weight} ${px}px ${font}`; c.fillStyle = color;
    FX().drawTabular(c, str, x0, y, { cell });
    if (unit) { c.font = `${unitWeight} ${unitPx || px * 0.34}px ${font}`; c.fillStyle = unitColor || color; c.textAlign = 'left'; c.fillText(' ' + unit, x0 + w, y); }
    c.restore();
    return w + uw;
  }

  function wipeText(c, str, x, y, { p = 1, font = '600 30px sans-serif', color = '#111', align = 'left', rise = 0.35 } = {}) {
    if (p <= 0) return 0;
    c.save(); c.font = font; c.textBaseline = 'alphabetic';
    const w = c.measureText(str).width, px = parseFloat(font.match(/(\d+(\.\d+)?)px/)[1]);
    const x0 = align === 'right' ? x - w : align === 'center' ? x - w / 2 : x;
    c.beginPath(); c.rect(x0 - px * 0.1, y - px * 1.2, (w + px * 0.2) * clamp(p), px * 1.6); c.clip();
    c.fillStyle = color; c.textAlign = 'left'; c.fillText(str, x0, y + (1 - clamp(p)) * px * rise);
    c.restore();
    return w;
  }

  function callout(c, t, { t0, t1 = Infinity, anchor, elbow, end, text, sub = '', font = 'sans-serif', px = 30, color = '#00f',
    ink = '#111', mute = '#666', w = 2, ground = '#fff' }) {
    if (t < t0) return null;
    const out = t >= t1 ? clamp(M.spring(t - t1, { duration: 0.4, bounce: 0 })) : 0;
    if (out >= 0.999) return null;
    const dot = M.spring(t - t0, M.S.snappy), lead = clamp(M.spring(t - t0 - 0.05, { duration: 0.35, bounce: 0 }));
    const pts = [anchor, elbow, end], lens = [Math.hypot(elbow[0] - anchor[0], elbow[1] - anchor[1]), Math.hypot(end[0] - elbow[0], end[1] - elbow[1])];
    const total = lens[0] + lens[1];
    // leader drawn from `a` to `b` (fractions of the total length)
    const a = clamp(out * 1.6 - 0.6) * total, b = lead * total;
    const at = d => d <= lens[0] ? [lerp(anchor[0], elbow[0], d / lens[0]), lerp(anchor[1], elbow[1], d / lens[0])]
      : [lerp(elbow[0], end[0], (d - lens[0]) / Math.max(1, lens[1])), lerp(elbow[1], end[1], (d - lens[0]) / Math.max(1, lens[1]))];
    c.save(); c.strokeStyle = ink; c.lineWidth = w; c.lineCap = 'butt';
    if (b > a) { c.beginPath(); const p0 = at(a); c.moveTo(p0[0], p0[1]); if (a < lens[0] && b > lens[0]) c.lineTo(elbow[0], elbow[1]); const p1 = at(b); c.lineTo(p1[0], p1[1]); c.stroke(); }
    const dr = px * 0.22 * dot * (1 - out);
    if (dr > 0.2) { c.fillStyle = ground; c.beginPath(); c.arc(anchor[0], anchor[1], dr + w * 1.5, 0, Math.PI * 2); c.fill(); c.fillStyle = ink; c.beginPath(); c.arc(anchor[0], anchor[1], dr, 0, Math.PI * 2); c.fill(); }
    c.restore();
    const lp = clamp(M.spring(t - t0 - 0.2, { duration: 0.45, bounce: 0 })) * (1 - clamp(out * 2.5));
    const left = end[0] < elbow[0], tx = end[0] + (left ? -px * 0.4 : px * 0.4);
    const tw = wipeText(c, text, tx, end[1] + px * 0.36, { p: lp, font: `700 ${px}px ${font}`, color, align: left ? 'right' : 'left' });
    if (sub) wipeText(c, sub, tx, end[1] + px * 1.5, { p: clamp(lp * 1.2 - 0.2), font: `400 ${px * 0.66}px ${font}`, color: mute, align: left ? 'right' : 'left' });
    return { x: left ? tx - tw : tx, y: end[1] - px, w: tw, h: px * 2 };
  }

  function bars(c, t, { box, values, ymax, t0, stagger = 0.05, color = '#00f', gap = 0.28, preset = { duration: 0.5, bounce: 0.08 } }) {
    const n = values.length, bw = box.w / n, out = [];
    values.forEach((v, i) => {
      const p = M.spring(M.stagger(t, t0, i, stagger), preset), h = Math.max(0, v / ymax * box.h * p);
      const r = { x: box.x + i * bw + bw * gap / 2, y: box.y + box.h - h, w: bw * (1 - gap), h };
      if (h > 0.5) { c.fillStyle = color; c.fillRect(r.x, r.y, r.w, r.h); }
      out.push(r);
    });
    return out;
  }

  function units(c, t, { t0, n, cols = 10, x, y, cell, gap = 0.18, color = '#00f', stagger = 0.018, preset = 'snappy', slots = 0,
    slotColor = '#ccc', slotT0 = null, r = 0.12, lw = 1.5 }) {
    const s = cell * (1 - gap), rows = Math.ceil(Math.max(n, slots) / cols);
    c.save();
    for (let i = 0; i < slots; i++) {
      const p = clamp(M.spring(M.stagger(t, slotT0 ?? t0 - 0.3, i, 0.006), { duration: 0.3, bounce: 0 }));
      if (p <= 0) continue;
      const cx = x + (i % cols) * cell + s / 2, cy = y + Math.floor(i / cols) * cell + s / 2;
      c.globalAlpha = p; c.strokeStyle = slotColor; c.lineWidth = lw; c.strokeRect(cx - s / 2 + lw / 2, cy - s / 2 + lw / 2, s - lw, s - lw);
    }
    c.globalAlpha = 1; c.fillStyle = color;
    let done = 0;
    for (let i = 0; i < n; i++) {
      const p = M.spring(M.stagger(t, t0, i, stagger), M.S[preset] || preset);
      if (p <= 0) continue; if (p >= 0.98) done++;
      const cx = x + (i % cols) * cell + s / 2, cy = y + Math.floor(i / cols) * cell + s / 2, k = s * Math.max(0, p);
      c.beginPath(); c.roundRect(cx - k / 2, cy - k / 2, k, k, s * r * p); c.fill();
    }
    c.restore();
    return { w: cols * cell - cell * gap, h: rows * cell - cell * gap, done };
  }

  function source(c, { text, x, y, w, font = 'sans-serif', px = 22, color = '#666', rule = null, lw = 1 }) {
    c.save();
    if (rule) { c.fillStyle = rule; c.fillRect(x, y - px * 1.5, w, lw); }
    c.font = `400 ${px}px ${font}`; c.fillStyle = color; c.textAlign = 'left'; c.textBaseline = 'alphabetic';
    c.fillText(text, x, y); c.restore();
  }

  window.STYLES = window.STYLES || {};
  window.STYLES.data = { fmt, along, crossings, domain, frame, scales, levelOf, axes, line, head, liveLabel, countLock, bigNumber, callout, wipeText, bars, units, source };
})();
