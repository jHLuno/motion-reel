// scene.js: "Hand-off". One shape, never cut, carries a file from Upload to Link copied and back. See SPEC.md.
// World units: px at camera zoom 1. Every value is a pure function of t; loop tracks wrap their tail to t < 0.

// ---------- 1. STYLE (style_guide.md) ----------
const STYLE = {
  stage: '#EBECE7', stageLift: '#F2F2EF',
  ink: '#0B0B0C', paper: '#FFFFFF', accent: '#3A2BFF',
  mute: '#8A8A86', muteDark: '#7C7C80',
  line: '#E6E6E2', bar: '#DCDCD7', hover: '#F0F0ED', lineDark: '#26262A', btnDark: '#232327',
  font: 'SFD',
  stroke: 2.4,
};

// ---------- 2. TIME: the grid and every named moment ----------
const DUR = VIDEO.duration;
const G = B.grid({ bpm: VIDEO.bpm, duration: DUR + 4 });
const b = n => G.at(n);
const SP = {
  morph: { duration: 0.42, bounce: 0.06 },
  cam: { duration: 0.7, bounce: 0 },
  cur: { duration: 0.34, bounce: 0.04 },
  glide: { duration: 0.85, bounce: 0 },
  slow: { duration: 1.5, bounce: 0 },
  snap: { duration: 0.26, bounce: 0.12 },
  lag: { duration: 0.5, bounce: 0 },
  roll: { duration: 0.38, bounce: 0.1 },
  count: { duration: 0.5, bounce: 0 },
  in: { duration: 0.3, bounce: 0 },
  out: { duration: 0.14, bounce: 0 },
};

const T = {
  press1: b(1), ring: b(1) + 0.1,
  up1: b(2), up2: b(2.75), up3: b(3.25), up4: b(3.75),
  check: b(4),
  notif: b(5), n2: b(6), n3: b(7), fan: b(8), fanGo: b(8) + 0.1,
  pickN: b(9), cal: b(9) + 0.2,
  day7: b(10.5), dragGo: b(11), release: b(12.25), set: b(13), stepper: b(13) + 0.2,
  plus1: b(14), plus2: b(14.5), plus3: b(15),
  tabs: b(16), review: b(16.5), live: b(17.25),
  chart: b(18), hoverIn: b(19.6), scrub: b(20), hoverOut: b(22),
  palette: b(22.5), type0: b(23), enter: b(24.5),
  toast: b(25), back: b(26.75), glideIn: b(27.3),
};
const TYPE_STEP = 0.18, QUERY = 'share';

// ---------- loop-aware track ----------
// keys: [time, value, preset?]. The last 2.5 s are also placed at time - DUR, so frame 0 carries the same
// in-flight springs as frame DUR (the seam is invisible, cursor speed included). keys[0] must equal the end state.
function LT(keys, p) {
  const W = 2.5, tail = keys.filter(k => k[0] > DUR - W), prior = keys.filter(k => k[0] <= DUR - W).pop();
  const ext = [[-1e3, prior[1]], ...tail.map(k => [k[0] - DUR, k[1], k[2]]), ...keys];
  return t => M.track(t, ext, p);
}
// presence 0..1 over windows [in, out]; exit is fast, enter springs in. Windows may sit at negative time (loop).
function presence(t, wins) {
  let v = 0;
  for (const [a, z, d] of wins) v = Math.max(v, M.clamp(M.spring(t - a, d ? { duration: d, bounce: 0 } : SP.in)) * (1 - M.clamp(M.spring(t - z, SP.out))));
  return v;
}
const pulse = (t, t0, up = 0.09) => M.clamp(M.spring(t - t0, SP.snap)) - M.clamp(M.spring(t - t0 - up, SP.snap));

// ---------- 3. THE SHAPE: geometry, colour, camera ----------
// wb: 0 ink .. 1 paper; ac: 0..1 towards accent
const S = (w, h, r, wb, ac = 0, y = 0) => ({ w, h, r, wb, ac, y });
const SHAPE = LT([
  [0, S(300, 92, 46, 0)],
  [T.ring, S(140, 140, 70, 0)],
  [T.check, S(140, 140, 70, 0, 1), SP.snap],
  [T.notif, S(520, 116, 30, 1)],
  [T.fanGo, S(520, 116, 30, 1, 0, -150)],
  [T.cal, S(520, 560, 38, 1, 0, 0)],
  [T.stepper, S(430, 104, 52, 0)],
  [T.tabs, S(480, 92, 46, 1)],
  [T.chart, S(640, 480, 40, 1)],
  [T.palette, S(620, 360, 30, 1)],
  [T.type0 + 0.05, S(620, 304, 30, 1)],
  [T.type0 + TYPE_STEP + 0.05, S(620, 248, 30, 1)],
  [T.toast, S(380, 92, 46, 0)],
  [T.back, S(300, 92, 46, 0)],
], SP.morph);
// colour on its own fast spring, so a fill change never lingers in a muddy middle
const COLR = LT([[0, { wb: 0, ac: 0 }], [T.check, { wb: 0, ac: 1 }], [T.notif, { wb: 1, ac: 0 }, { duration: 0.14, bounce: 0 }], [T.stepper + 0.12, { wb: 0, ac: 0 }, { duration: 0.14, bounce: 0 }],
  [T.tabs, { wb: 1, ac: 0 }], [T.toast, { wb: 0, ac: 0 }]], { duration: 0.2, bounce: 0 });
// the check badge: the whole shape at the check, then it flies into the notification's icon slot (match morph)
const BADGE = LT([[0, { x: 0, s: 140, r: 70 }], [T.notif, { x: -206, s: 56, r: 16 }]], SP.morph);
const CAM = LT([
  [0, { z: 2.0, y: 0 }],
  [T.ring + 0.04, { z: 2.9, y: 0 }],
  [T.notif + 0.04, { z: 1.75, y: 10 }],
  [T.fanGo + 0.04, { z: 1.55, y: -10 }],
  [T.cal + 0.04, { z: 1.7, y: 0 }],
  [T.stepper + 0.04, { z: 1.95, y: 0 }],
  [T.tabs + 0.04, { z: 1.85, y: 0 }],
  [T.chart + 0.04, { z: 1.6, y: 0 }],
  [T.palette + 0.04, { z: 1.62, y: 0 }],
  [T.type0 + 0.3, { z: 1.8, y: 0 }],
  [T.toast + 0.04, { z: 2.0, y: 0 }],
  [T.back + 0.04, { z: 2.0, y: 0 }],
], SP.cam);

// ---------- calendar geometry (local to the 520x560 card) ----------
const CAL = { cell: 64, rowH: 60, x0: -224, top: -280 };
CAL.colX = i => CAL.x0 + CAL.cell / 2 + i * CAL.cell;
CAL.rowY = i => CAL.top + 130 + 32 + i * CAL.rowH;
CAL.selY = CAL.rowY(1);
// ---------- chart geometry (local to the 640x480 card) ----------
const BARS = [420, 380, 510, 470, 620, 560, 690, 760, 640, 820, 910, 870, 1040, 1204];
const CH = { x0: -320 + 44, step: (640 - 88) / 14, bw: 24, base: 240 - 46, maxH: 250 };
CH.barX = i => CH.x0 + CH.step * (i + 0.5);

// ---------- the cursor (world coords; drawn at a fixed screen size) ----------
const CUR = LT([
  [0, [96, 30]],
  [T.press1 + 0.3, [170, 120]],
  [T.notif + 0.3, [205, 112]],
  [T.fan - 0.3, [120, 22]],
  [T.fanGo + 0.45, [150, -132]],
  [T.cal + 0.55, [CAL.colX(0) + 6, CAL.selY + 8]],
  [T.dragGo, [CAL.colX(4) + 16, CAL.selY + 10], SP.glide],
  [T.release + 0.12, [196, 236]],
  [T.stepper + 0.35, [170, 8]],
  [T.tabs + 0.1, [6, 8]],
  [T.review + 0.25, [152, 8]],
  [T.chart + 0.1, [250, 120]],
  [T.hoverIn - 0.25, [CH.barX(3) + 4, 120]],
  [T.scrub, [CH.barX(12) + 4, 112], SP.slow],
  [T.hoverOut, [262, 150]],
  [T.palette + 0.1, [250, 170]],
  [T.enter - 0.45, [-40, 18]],
  [T.toast + 0.25, [230, 150]],
  [T.glideIn, [96, 30], SP.glide],
], SP.cur);
const drift = t => [3 * Math.sin((2 * Math.PI * 2 * t) / DUR) + 2 * Math.sin((2 * Math.PI * 5 * t) / DUR), 2.5 * Math.cos((2 * Math.PI * 3 * t) / DUR)];
const cursorAt = t => { const p = CUR(t), d = drift(t); return [p[0] + d[0], p[1] + d[1]]; };

// clicks: time, how much the main shape squashes
const CLICKS = [[T.press1, 1], [T.fan, 1], [T.pickN, 1], [T.day7, 0.25], [T.set, 0.35], [T.plus1, 0.3], [T.plus2, 0.3], [T.plus3, 0.3], [T.review, 0.3], [T.live, 0.3], [T.enter, 0.2]];
const HELD = [T.day7, T.release];

// drag: the range's right edge follows the cursor while held, then springs to the cell
const SEL_L = CAL.colX(0) - 26;
function selR(t) {
  if (t < T.day7) return CAL.colX(0) + 26;
  if (t < T.release) return Math.max(CAL.colX(0) + 26, CUR(t)[0] + 22);
  const from = Math.max(CAL.colX(0) + 26, CUR(T.release)[0] + 22);
  return M.to(t, T.release, from, CAL.colX(4) + 26, SP.snap);
}
// cells crossed while dragging, and bars crossed while hovering: found once by sampling (deterministic)
function crossings(f, a, z, step = 1 / 240) {
  const out = []; let prev = f(a);
  for (let t = a; t <= z; t += step) { const v = f(t); if (v !== prev) { out.push([t, v]); prev = v; } }
  return out;
}
const DAY_CROSS = crossings(t => Math.round((selR(t) - 26 - SEL_L) / CAL.cell), T.dragGo, T.release + 0.3);
const DAYS_K = [[0, 1], ...DAY_CROSS.map(([t, v]) => [t, v + 1])];
const DAYS = LT(DAYS_K.map(([t, v]) => [t, v]), SP.roll);
const hoverIdx = t => Math.max(0, Math.min(13, Math.round((CUR(t)[0] - CH.x0) / CH.step - 0.5)));
const BAR_CROSS = crossings(hoverIdx, T.hoverIn, T.hoverOut - 0.05);
const TIPX = LT([[0, CH.barX(hoverIdx(T.hoverIn))], ...BAR_CROSS.map(([t, v]) => [t, CH.barX(v), SP.snap])], SP.snap);
const TIPV = LT([[0, BARS[hoverIdx(T.hoverIn)]], ...BAR_CROSS.map(([t, v]) => [t, BARS[v], SP.roll])], SP.roll);
const hovered = t => { let v = hoverIdx(T.hoverIn); for (const [tc, i] of BAR_CROSS) if (t >= tc) v = i; return v; };

// small value tracks
const PROG = LT([[0, 0], [T.up1, 0.31], [T.up2, 0.58], [T.up3, 0.83], [T.up4, 1]], SP.snap);
const COUNT = LT([[0, 2], [T.plus1 + 0.08, 3], [T.plus2 + 0.08, 4], [T.plus3 + 0.08, 5]], SP.roll);
const TABL = LT([[0, -222], [T.review + 0.08, -74, SP.lag], [T.live + 0.08, 74, SP.lag]], SP.snap);
const TABR = LT([[0, -74], [T.review + 0.08, 74, SP.snap], [T.live + 0.08, 222, SP.snap]], SP.snap);
// tabs component inside the shape: full size in the pill, small at the top of the chart card
const TABPOS = LT([[0, { s: 1, k: 0 }], [T.chart, { s: 0.7, k: 1 }]], SP.morph);
const VIEWS = LT([[0, 0], [T.chart + 0.12, 12480, SP.count]], SP.count);
// notification stack cards behind the main shape
const CARD1 = LT([[0, { y: 0, s: 1, a: 0 }], [T.n2, { y: 0, s: 1, a: 1 }, { duration: 0.01, bounce: 0 }], [T.n2 + 0.02, { y: 18, s: 0.94, a: 1 }],
  [T.n3 + 0.02, { y: 32, s: 0.88, a: 1 }], [T.fanGo + 0.04, { y: 150, s: 1, a: 1 }], [T.pickN + 0.05, { y: -140, s: 0.88, a: 1 }], [T.cal + 0.2, { y: -140, s: 0.88, a: 0 }, { duration: 0.1, bounce: 0 }]], SP.morph);
const CARD2 = LT([[0, { y: 0, s: 1, a: 0 }], [T.n3, { y: 0, s: 1, a: 1 }, { duration: 0.01, bounce: 0 }], [T.n3 + 0.02, { y: 18, s: 0.94, a: 1 }],
  [T.fanGo + 0.02, { y: 0, s: 1, a: 1 }], [T.pickN + 0.05, { y: -140, s: 0.9, a: 1 }], [T.cal + 0.2, { y: -140, s: 0.9, a: 0 }, { duration: 0.1, bounce: 0 }]], SP.morph);

// ---------- shots and cues (cues read T) ----------
[[0, 'upload'], [T.ring, 'ring'], [T.check, 'check'], [T.notif, 'notifications'], [T.fanGo, 'stack fanned'], [T.cal, 'date picker'],
 [T.stepper, 'stepper'], [T.tabs, 'tabs'], [T.chart, 'chart'], [T.palette, 'palette'], [T.toast, 'toast'], [T.back, 'back to upload']]
  .forEach(([t, l]) => shot(t, l));
cue(T.press1, 'click', { vol: 0.55 });
[T.up1, T.up2, T.up3, T.up4].forEach((t, i) => cue(t, 'tick', { vol: 0.4, pitch: 1 + i * 0.12 }));
cue(T.check, 'pop', { vol: 0.55 }); cue(T.check + 0.05, 'chime', { vol: 0.25 });
cue(T.notif, 'swoosh', { vol: 0.35 });
cue(T.n2, 'bloop', { vol: 0.42 }); cue(T.n3, 'bloop', { vol: 0.42, pitch: 1.12 });
cue(T.fan, 'click', { vol: 0.5 }); cue(T.fanGo, 'swipe', { vol: 0.3 });
cue(T.pickN, 'click', { vol: 0.5 }); cue(T.cal, 'swoosh', { vol: 0.35 });
cue(T.day7, 'click', { vol: 0.5 });
DAY_CROSS.forEach(([t], i) => cue(t, 'tick', { vol: 0.35, pitch: 1 + i * 0.08 }));
cue(T.release, 'tick', { vol: 0.35, pitch: 0.8 });
cue(T.set, 'click', { vol: 0.5 }); cue(T.stepper, 'swoosh', { vol: 0.3 });
[T.plus1, T.plus2, T.plus3].forEach((t, i) => cue(t, 'click', { vol: 0.45, pitch: 1 + i * 0.1 }));
cue(T.tabs, 'swipe', { vol: 0.3 }); cue(T.review, 'click', { vol: 0.45 }); cue(T.live, 'click', { vol: 0.45, pitch: 1.1 });
cue(T.chart, 'whoosh', { vol: 0.35 });
BAR_CROSS.forEach(([t], i) => cue(t, 'tick', { vol: 0.22, pitch: 0.9 + i * 0.05 }));
cue(T.palette, 'swoosh', { vol: 0.32 });
for (let i = 0; i < QUERY.length; i++) cue(T.type0 + i * TYPE_STEP, 'type', { vol: 0.45, pitch: 0.9 + M.hash(i + 3) * 0.3 });
cue(T.enter, 'click', { vol: 0.55 });
cue(T.toast, 'pop', { vol: 0.5 }); cue(T.back, 'swoosh', { vol: 0.3 });

// ---------- drawing helpers ----------
function rr(c, x, y, w, h, r) {
  r = Math.max(0, Math.min(r, w / 2, h / 2));
  c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}
function font(c, size, weight = 500, ls = -0.01) { c.font = `${weight} ${size}px ${STYLE.font}`; c.letterSpacing = `${(ls * size).toFixed(2)}px`; }
function text(c, s, x, y, size, weight, color, align = 'left', ls = -0.01) {
  font(c, size, weight, ls); c.fillStyle = color; c.textAlign = align; c.textBaseline = 'alphabetic'; c.fillText(s, x, y);
}
const tw = (c, s, size, weight, ls = -0.01) => { font(c, size, weight, ls); return c.measureText(s).width; };
function strokeStyle(c, color, w = STYLE.stroke) { c.strokeStyle = color; c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round'; }
// two-layer soft shadow (canvas shadows are in screen px, so they scale with the camera by hand)
function shadowFill(c, z, dark, fill) {
  const k = z / 1.8;
  c.save(); c.shadowColor = `rgba(0,0,0,${dark ? 0.22 : 0.13})`; c.shadowBlur = 70 * k; c.shadowOffsetY = 28 * k; fill(); c.restore();
  c.save(); c.shadowColor = `rgba(0,0,0,${dark ? 0.14 : 0.08})`; c.shadowBlur = 10 * k; c.shadowOffsetY = 4 * k; fill(); c.restore();
}
// content layer: alpha + blur + a small lift while entering / leaving
function layer(c, p, draw) {
  if (p <= 0.002) return;
  c.save(); c.globalAlpha *= p;
  if (p < 0.995) { c.filter = `blur(${((1 - p) * 10).toFixed(2)}px)`; c.translate(0, (1 - p) * 8); }
  draw(); c.restore();
}
// rolling number: every digit is a strip of 0-9 in a fixed slot. v may be fractional (the roll).
function roll(c, v, x, y, size, weight, color, { align = 'left', cols = 1, comma = false, fadeLead = true } = {}) {
  if (Math.abs(v - Math.round(v)) < 0.02) v = Math.round(v);   // a settled counter sits exactly on its digits
  font(c, size, weight, -0.02); const dw = c.measureText('0').width, cw = c.measureText(',').width;
  const slots = [];
  for (let k = cols - 1; k >= 0; k--) {
    const a = k === 0 || !fadeLead ? 1 : M.clamp(v - (10 ** k - 1));
    const lower = k ? ((v % 10 ** k) + 10 ** k) % 10 ** k : 0;   // odometer: a column turns only while the one below rolls over
    slots.push({ k, a, pos: k ? (Math.floor(v / 10 ** k) % 10) + Math.max(0, lower - (10 ** k - 1)) : ((v % 10) + 10) % 10 });
    if (comma && k === 3) slots.push({ comma: true, a });
  }
  const W = slots.reduce((s, q) => s + (q.comma ? cw : dw) * q.a, 0);
  let cx = align === 'left' ? x : align === 'right' ? x - W : x - W / 2;
  c.fillStyle = color; c.textAlign = 'center'; c.textBaseline = 'alphabetic';
  for (const q of slots) {
    const w = (q.comma ? cw : dw) * q.a;
    if (q.a > 0.01) {
      c.save(); c.globalAlpha *= q.a; c.beginPath(); c.rect(cx - 2, y - size * 0.8, w + 4, size * 0.92); c.clip();
      if (q.comma) c.fillText(',', cx + w / 2, y);
      else { const i = Math.floor(q.pos), f = q.pos - i; for (const [d, o] of [[i, -f], [i + 1, 1 - f]]) if (Math.abs(o) < 1) c.fillText(String(d % 10), cx + w / 2, y + o * size * 1.04); }
      c.restore();
    }
    cx += w;
  }
  return W;
}

// ---------- icons (one stroke width, round caps) ----------
const ICON = {
  arrowUp(c, x, y, s, col) { strokeStyle(c, col, s * 0.13); c.beginPath(); c.moveTo(x, y + s * 0.42); c.lineTo(x, y - s * 0.42); c.moveTo(x - s * 0.34, y - s * 0.08); c.lineTo(x, y - s * 0.42); c.lineTo(x + s * 0.34, y - s * 0.08); c.stroke(); },
  check(c, x, y, s, col, p = 1, w) {
    strokeStyle(c, col, w || s * 0.14); const pts = [[-0.36, 0.02], [-0.1, 0.28], [0.4, -0.26]];
    const l1 = Math.hypot(0.26, 0.26), l2 = Math.hypot(0.5, 0.54), L = (l1 + l2) * p;
    c.beginPath(); c.moveTo(x + pts[0][0] * s, y + pts[0][1] * s);
    if (L <= l1) { const q = L / l1; c.lineTo(x + (pts[0][0] + 0.26 * q) * s, y + (pts[0][1] + 0.26 * q) * s); }
    else { c.lineTo(x + pts[1][0] * s, y + pts[1][1] * s); const q = (L - l1) / l2; c.lineTo(x + (pts[1][0] + 0.5 * q) * s, y + (pts[1][1] - 0.54 * q) * s); }
    if (p > 0.001) c.stroke();
  },
  search(c, x, y, s, col) { strokeStyle(c, col); c.beginPath(); c.arc(x - s * 0.08, y - s * 0.08, s * 0.32, 0, Math.PI * 2); c.moveTo(x + s * 0.16, y + s * 0.16); c.lineTo(x + s * 0.42, y + s * 0.42); c.stroke(); },
  link(c, x, y, s, col) { strokeStyle(c, col); c.save(); c.translate(x, y); c.rotate(-Math.PI / 4); rr(c, -s * 0.5, -s * 0.18, s * 0.56, s * 0.36, s * 0.18); c.stroke(); rr(c, -s * 0.06, -s * 0.18, s * 0.56, s * 0.36, s * 0.18); c.stroke(); c.restore(); },
  cal(c, x, y, s, col) { strokeStyle(c, col); rr(c, x - s * 0.42, y - s * 0.34, s * 0.84, s * 0.78, s * 0.16); c.stroke(); c.beginPath(); c.moveTo(x - s * 0.42, y - s * 0.06); c.lineTo(x + s * 0.42, y - s * 0.06); c.moveTo(x - s * 0.2, y - s * 0.48); c.lineTo(x - s * 0.2, y - s * 0.24); c.moveTo(x + s * 0.2, y - s * 0.48); c.lineTo(x + s * 0.2, y - s * 0.24); c.stroke(); },
  users(c, x, y, s, col) { strokeStyle(c, col); c.beginPath(); c.arc(x - s * 0.12, y - s * 0.16, s * 0.18, 0, Math.PI * 2); c.moveTo(x - s * 0.44, y + s * 0.4); c.quadraticCurveTo(x - s * 0.12, y - s * 0.06, x + s * 0.2, y + s * 0.4); c.moveTo(x + s * 0.22, y - s * 0.32); c.arc(x + s * 0.2, y - s * 0.14, s * 0.16, -Math.PI / 2, Math.PI / 2); c.moveTo(x + s * 0.3, y + s * 0.08); c.quadraticCurveTo(x + s * 0.44, y + s * 0.2, x + s * 0.46, y + s * 0.4); c.stroke(); },
  doc(c, x, y, s, col) { strokeStyle(c, col); c.beginPath(); c.moveTo(x - s * 0.32, y - s * 0.44); c.lineTo(x + s * 0.1, y - s * 0.44); c.lineTo(x + s * 0.34, y - s * 0.2); c.lineTo(x + s * 0.34, y + s * 0.44); c.lineTo(x - s * 0.32, y + s * 0.44); c.closePath(); c.moveTo(x - s * 0.14, y + s * 0.06); c.lineTo(x + s * 0.16, y + s * 0.06); c.moveTo(x - s * 0.14, y + s * 0.22); c.lineTo(x + s * 0.1, y + s * 0.22); c.stroke(); },
  chevron(c, x, y, s, col, dir) { strokeStyle(c, col); c.beginPath(); c.moveTo(x - dir * s * 0.12, y - s * 0.24); c.lineTo(x + dir * s * 0.12, y); c.lineTo(x - dir * s * 0.12, y + s * 0.24); c.stroke(); },
  minus(c, x, y, s, col) { strokeStyle(c, col, 3); c.beginPath(); c.moveTo(x - s * 0.3, y); c.lineTo(x + s * 0.3, y); c.stroke(); },
  plus(c, x, y, s, col) { strokeStyle(c, col, 3); c.beginPath(); c.moveTo(x - s * 0.3, y); c.lineTo(x + s * 0.3, y); c.moveTo(x, y - s * 0.3); c.lineTo(x, y + s * 0.3); c.stroke(); },
  enter(c, x, y, s, col) { strokeStyle(c, col, 2); c.beginPath(); c.moveTo(x + s * 0.3, y - s * 0.3); c.lineTo(x + s * 0.3, y + s * 0.1); c.lineTo(x - s * 0.3, y + s * 0.1); c.moveTo(x - s * 0.12, y - s * 0.08); c.lineTo(x - s * 0.3, y + s * 0.1); c.lineTo(x - s * 0.12, y + s * 0.28); c.stroke(); },
};

// ---------- content of each state (local coords: origin at the shape centre, box w x h) ----------
function drawUpload(c, box, t) {
  const lw = tw(c, 'Upload', 30, 600), gw = 22 + 12 + lw, x0 = -gw / 2;
  ICON.arrowUp(c, x0 + 11, -1 - 3.5 * G.pulse(t, 0.14), 22, STYLE.paper);   // the arrow nudges on every beat while idle
  text(c, 'Upload', x0 + 34, 10.5, 30, 600, STYLE.paper);
}
function drawRing(c, box, t) {
  const p = PROG(t), R = 47;
  c.lineCap = 'round';
  c.strokeStyle = 'rgba(255,255,255,0.14)'; c.lineWidth = 7; c.beginPath(); c.arc(0, 0, R, 0, Math.PI * 2); c.stroke();
  c.strokeStyle = STYLE.accent; c.lineWidth = 7; c.beginPath(); c.arc(0, 0, R, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * M.clamp(p, 0.001, 1.04)); c.stroke();
  const v = p * 100, w = roll(c, v, 0, 9, 26, 600, STYLE.paper, { align: 'center', cols: 3 });
  text(c, '%', w / 2 + 1, 9, 14, 600, STYLE.muteDark);
}
function drawCheck(c, box, t) { ICON.check(c, 0, 2, 80, STYLE.paper, M.clamp(M.spring(t - T.check - 0.03, { duration: 0.34, bounce: 0 })), 9); }
const NOTES = [
  { title: 'brief.fig uploaded', meta: '2.4 MB · just now', icon: 'ok' },
  { title: 'Mara left 2 comments', meta: 'on frame 3 · now', icon: 'avatar' },
  { title: 'Review due', meta: 'pick a window for the team', icon: 'cal' },
];
function drawNote(c, box, n, noIcon = false) {
  const x = -box.w / 2 + 26, s = 56, ix = x + s / 2;
  if (n.icon === 'ok' && !noIcon) { c.fillStyle = STYLE.accent; rr(c, x, -s / 2, s, s, 16); c.fill(); ICON.check(c, ix, 1, 34, STYLE.paper, 1, 4); }
  if (n.icon === 'avatar') { c.fillStyle = STYLE.ink; c.beginPath(); c.arc(ix, 0, s / 2, 0, Math.PI * 2); c.fill(); text(c, 'M', ix, 9, 24, 600, STYLE.paper, 'center'); }
  if (n.icon === 'cal') { c.fillStyle = STYLE.ink; rr(c, x, -s / 2, s, s, 16); c.fill(); ICON.cal(c, ix, 2, 30, STYLE.paper); }
  text(c, n.title, x + s + 18, -4, 23, 600, STYLE.ink);
  text(c, n.meta, x + s + 18, 22, 17, 500, STYLE.mute);
  text(c, 'now', box.w / 2 - 26, -4, 15, 500, STYLE.mute, 'right');
}
function drawCalendar(c, box, t) {
  const top = -box.h / 2, L = -box.w / 2;
  text(c, 'December', L + 32, top + 56, 28, 700, STYLE.ink, 'left', -0.02);
  text(c, '2026', L + 32 + tw(c, 'December ', 28, 700, -0.02), top + 56, 28, 700, STYLE.mute, 'left', -0.02);
  ICON.chevron(c, box.w / 2 - 82, top + 47, 26, STYLE.mute, -1); ICON.chevron(c, box.w / 2 - 40, top + 47, 26, STYLE.ink, 1);
  'MTWTFSS'.split('').forEach((d, i) => text(c, d, CAL.colX(i), top + 106, 15, 600, STYLE.mute, 'center'));
  // selection pill (scale-in on the click, right edge from the drag)
  const sIn = M.spring(t - T.day7 - 0.04, SP.snap), R = selR(t);
  const day = (dd, i, r, col) => text(c, String(dd), CAL.colX(i), CAL.rowY(r) + 8, 21, 500, col, 'center');
  // December 2026 starts on a Tuesday; Monday-first columns: col = d % 7, row = floor(d / 7)
  for (let d = 1; d <= 31; d++) day(d, d % 7, Math.floor(d / 7), d % 7 >= 5 ? STYLE.mute : STYLE.ink);
  if (t > T.day7) {
    const cx = (SEL_L + R) / 2, w = (R - SEL_L) * M.clamp(sIn, 0, 1.2), h = 48 * sIn;
    c.save(); c.fillStyle = STYLE.accent; rr(c, cx - w / 2, CAL.selY - h / 2, w, h, h / 2); c.fill(); c.clip();
    for (let d = 7; d <= 13; d++) day(d, d % 7, 1, STYLE.paper);
    c.restore();
  }
  // footer
  c.fillStyle = STYLE.line; c.fillRect(L + 24, box.h / 2 - 96, box.w - 48, 1.5);
  const fy = box.h / 2 - 40, pf = M.clamp(M.spring(t - T.day7 - 0.05, SP.in));
  layer(c, 1 - pf, () => text(c, 'Pick a review window', L + 32, fy + 7, 20, 500, STYLE.mute));
  layer(c, pf, () => {
    const n = DAYS(t);
    let x = L + 32; text(c, '7 – ', x, fy + 7, 20, 600, STYLE.ink); x += tw(c, '7 – ', 20, 600);
    x += roll(c, 6 + n, x, fy + 7, 20, 600, STYLE.ink, { cols: 2 }); text(c, ' Dec', x, fy + 7, 20, 600, STYLE.ink); x += tw(c, ' Dec  ', 20, 600);
    x += roll(c, n, x, fy + 7, 20, 500, STYLE.mute, { cols: 1 }); text(c, ' days', x, fy + 7, 20, 500, STYLE.mute);
  });
  const sp = 1 - 0.06 * pulse(t, T.set);
  c.save(); c.translate(box.w / 2 - 76, fy); c.scale(sp, sp); c.fillStyle = STYLE.ink; rr(c, -46, -22, 92, 44, 22); c.fill();
  text(c, 'Set', 0, 7, 18, 600, STYLE.paper, 'center'); c.restore();
}
function drawStepper(c, box, t) {
  const L = -box.w / 2, R = box.w / 2;
  text(c, 'Reviewers', L + 40, 9, 25, 600, STYLE.paper);
  const bx = R - 44, mx = R - 172;
  c.fillStyle = STYLE.btnDark; c.beginPath(); c.arc(mx, 0, 28, 0, Math.PI * 2); c.fill();
  ICON.minus(c, mx, 0, 24, STYLE.muteDark);
  const fl = Math.max(pulse(t, T.plus1, 0.1), pulse(t, T.plus2, 0.1), pulse(t, T.plus3, 0.1));
  c.save(); c.translate(bx, 0); c.scale(1 - 0.08 * fl, 1 - 0.08 * fl);
  c.fillStyle = M.mixColor(STYLE.btnDark, '#3A3A40', fl); c.beginPath(); c.arc(0, 0, 28, 0, Math.PI * 2); c.fill();
  ICON.plus(c, 0, 0, 24, STYLE.paper); c.restore();
  roll(c, COUNT(t), (mx + bx) / 2, 12, 34, 700, STYLE.paper, { align: 'center', cols: 1 });
}
function drawTabs(c, t) {
  const labels = ['Draft', 'Review', 'Live'], xs = [-148, 0, 148];
  const l = TABL(t), r = TABR(t);
  labels.forEach((s, i) => text(c, s, xs[i], 9, 25, 600, STYLE.mute, 'center'));
  c.save(); c.fillStyle = STYLE.ink; rr(c, l + 6, -36, r - l - 12, 72, 36); c.fill(); c.clip();
  labels.forEach((s, i) => text(c, s, xs[i], 9, 25, 600, STYLE.paper, 'center'));
  c.restore();
}
function drawChart(c, box, t) {
  const L = -box.w / 2, top = -box.h / 2;
  c.save(); c.globalAlpha *= M.clamp((t - T.chart - 0.1) / 0.12); roll(c, VIEWS(t), L + 40, top + 156, 66, 700, STYLE.ink, { cols: 5, comma: true }); c.restore();
  text(c, 'views today', L + 42, top + 190, 18, 500, STYLE.mute);
  const hv = presence(t, [[T.hoverIn, T.hoverOut]]), hi = hovered(t);
  for (let i = 0; i < BARS.length; i++) {
    const g = M.spring(t - (T.chart + 0.12 + i * 0.03), SP.morph), h = Math.max(0, (BARS[i] / 1204) * CH.maxH * g);
    let col = i === 13 ? STYLE.accent : STYLE.bar;
    if (i === hi && i !== 13) col = M.mixColor(STYLE.bar, STYLE.ink, hv);
    c.fillStyle = col; rr(c, CH.barX(i) - CH.bw / 2, CH.base - h, CH.bw, h, Math.min(7, h / 2)); c.fill();
  }
  c.fillStyle = STYLE.line; c.fillRect(L + 40, CH.base + 10, box.w - 80, 1.5);
  // tooltip
  layer(c, hv, () => {
    const x = TIPX(t), h = (BARS[hi] / 1204) * CH.maxH, y = CH.base - Math.max(h, 0) - 40;
    c.fillStyle = STYLE.ink; rr(c, x - 44, y - 20, 88, 38, 19); c.fill();
    roll(c, TIPV(t), x, y + 7, 18, 600, STYLE.paper, { align: 'center', cols: 4, comma: true });
  });
}
const ROWS = [['Share link', 'link'], ['Schedule review', 'cal'], ['Share to team', 'users'], ['Export PDF', 'doc']];
const typed = t => QUERY.slice(0, Math.max(0, Math.min(QUERY.length, Math.floor((t - T.type0) / TYPE_STEP) + 1)));
const ROW_HIDE = ROWS.map(([name]) => { for (let i = 1; i <= QUERY.length; i++) if (!name.toLowerCase().includes(QUERY.slice(0, i))) return T.type0 + (i - 1) * TYPE_STEP; return Infinity; });
function drawPalette(c, box, t) {
  const L = -box.w / 2, top = -box.h / 2, q = typed(t);
  ICON.search(c, L + 40, top + 46, 26, STYLE.ink);
  if (!q) text(c, 'Type a command…', L + 70, top + 55, 24, 500, STYLE.mute);
  else text(c, q, L + 70, top + 55, 24, 500, STYLE.ink);
  const cw = q ? tw(c, q, 24, 500) : 0;
  if (Math.floor(t * 2.6) % 2 === 0 || t < T.enter) { c.fillStyle = STYLE.ink; c.fillRect(L + 71 + cw, top + 32, 2.2, 30); }
  c.fillStyle = STYLE.hover; rr(c, box.w / 2 - 74, top + 28, 48, 34, 10); c.fill();
  text(c, '⌘K', box.w / 2 - 50, top + 51, 16, 600, STYLE.mute, 'center');
  c.fillStyle = STYLE.line; c.fillRect(L, top + 88, box.w, 1.5);
  let y = top + 104;
  const sel = M.clamp(M.spring(t - T.enter, SP.snap)), hl = presence(t, [[T.palette + 0.3, 99]]);
  ROWS.forEach(([name, icon], i) => {
    const vis = 1 - M.clamp(M.spring(t - ROW_HIDE[i], SP.morph)), h = 56 * vis;
    if (vis > 0.01) {
      c.save(); c.globalAlpha *= M.clamp(vis * 1.6 - 0.3); const cy = y + h / 2;
      if (i === 0) { c.fillStyle = M.mixColor(STYLE.hover, STYLE.ink, sel); c.globalAlpha *= hl; rr(c, L + 12, y + 2, box.w - 24, 52, 14); c.fill(); c.globalAlpha /= hl || 1; }
      const col = i === 0 ? M.mixColor(STYLE.ink, STYLE.paper, sel) : STYLE.ink;
      ICON[icon](c, L + 44, cy, 22, i === 0 ? M.mixColor(STYLE.ink, STYLE.paper, sel) : STYLE.mute);
      text(c, name, L + 76, cy + 7, 21, 500, col);
      if (i === 0) ICON.enter(c, box.w / 2 - 40, cy, 18, M.mixColor(STYLE.mute, STYLE.paper, sel));
      c.restore();
    }
    y += h;
  });
}
function drawToast(c, box, t) {
  const L = -box.w / 2;
  c.fillStyle = STYLE.accent; c.beginPath(); c.arc(L + 48, 0, 22, 0, Math.PI * 2); c.fill();
  ICON.check(c, L + 48, 1, 26, STYLE.paper, M.clamp(M.spring(t - T.toast - 0.1, { duration: 0.3, bounce: 0 })), 3.6);
  text(c, 'Link copied', L + 86, 9.5, 27, 600, STYLE.paper);
}

// content windows (enter, exit); exits lead enters by ~60 ms
const WIN = {
  upload: [[T.back + 0.06 - DUR, T.press1 + 0.1], [T.back + 0.06, 99]],
  ring: [[T.ring + 0.06, T.check]],
  check: [[T.check, T.notif]],
  n1: [[T.notif + 0.08, T.n2]], n2: [[T.n2 + 0.06, T.n3]], n3: [[T.n3 + 0.06, T.cal]],
  cal: [[T.cal + 0.02, T.set + 0.1, 0.2]],
  stepper: [[T.stepper + 0.08, T.tabs]],
  tabs: [[T.tabs + 0.06, T.palette]],
  chart: [[T.chart + 0.12, T.palette]],
  palette: [[T.palette + 0.1, T.toast]],
  toast: [[T.toast + 0.06, T.back]],
};

// ---------- the cursor ----------
function drawCursor(c, x, y, s) {
  c.save(); c.translate(x, y); c.scale(s, s);
  c.beginPath(); c.moveTo(0, 0); c.lineTo(0, 30); c.lineTo(7.2, 23.4); c.lineTo(12, 34); c.lineTo(16.4, 32); c.lineTo(11.8, 21.8); c.lineTo(21.4, 21.4); c.closePath();
  c.shadowColor = 'rgba(0,0,0,0.28)'; c.shadowBlur = 8; c.shadowOffsetY = 3;
  c.fillStyle = STYLE.paper; c.strokeStyle = STYLE.paper; c.lineWidth = 4.2; c.lineJoin = 'round'; c.stroke(); c.fill();
  c.shadowColor = 'transparent'; c.fillStyle = STYLE.ink; c.fill();
  c.restore();
}

// ---------- 4. the frame ----------
window.preload = async () => { for (const w of [400, 500, 600, 700]) await document.fonts.load(`${w} 20px ${STYLE.font}`); };

scene((t, L) => {
  const c = L.ctx, W = L.W, H = L.H;
  // stage
  c.fillStyle = STYLE.stage; c.fillRect(0, 0, W, H);
  const g = c.createRadialGradient(W / 2, H * 0.18, 0, W / 2, H * 0.18, W * 0.85);
  g.addColorStop(0, STYLE.stageLift); g.addColorStop(1, 'rgba(235,236,231,0)'); c.fillStyle = g; c.fillRect(0, 0, W, H);

  const cam = CAM(t), z = cam.z * (W / 1440), sh = SHAPE(t);
  const toScreen = ([x, y]) => [W / 2 + x * z, H / 2 + (y - cam.y) * z];
  c.setTransform(z, 0, 0, z, W / 2, H / 2 - cam.y * z);

  // squash on press, pop on the check
  let sq = 1; for (const [tc, k] of CLICKS) sq -= 0.035 * k * pulse(t, tc, 0.08);
  const pop = 1 + 0.1 * (M.spring(t - T.check, { duration: 0.22, bounce: 0 }) - M.spring(t - T.check - 0.09, { duration: 0.5, bounce: 0.25 }));
  const col = COLR(t); sh.wb = col.wb; sh.ac = col.ac;
  const base = M.mixColor(STYLE.ink, STYLE.paper, sh.wb).match(/\d+/g).slice(0, 3).map(v => (+v).toString(16).padStart(2, '0')).join('');
  const fill = M.mixColor('#' + base, STYLE.accent, sh.ac);
  const dark = sh.wb < 0.5;

  // notification stack cards (behind)
  for (const [card, note] of [[CARD1, NOTES[0]], [CARD2, NOTES[1]]]) {
    const k = card(t); if (k.a < 0.01 || t < T.n2 - 0.01 || t > T.cal + 0.6) continue;
    c.save(); c.translate(0, k.y); c.scale(k.s, k.s); c.globalAlpha = M.clamp(k.a);
    const box = { w: 520, h: 116 };
    shadowFill(c, z * k.s, false, () => { c.fillStyle = STYLE.paper; rr(c, -260, -58, 520, 116, 30); c.fill(); });
    c.save(); rr(c, -260, -58, 520, 116, 30); c.clip();
    layer(c, M.clamp((k.s - 0.955) / 0.045), () => drawNote(c, box, note));
    c.restore(); c.restore();
  }

  // the one shape
  c.save(); c.translate(0, sh.y); c.scale(sq * pop, sq * pop);
  const x = -sh.w / 2, y = -sh.h / 2;
  shadowFill(c, z, dark, () => { c.fillStyle = fill; rr(c, x, y, sh.w, sh.h, sh.r); c.fill(); });
  if (!dark) { c.strokeStyle = 'rgba(0,0,0,0.05)'; c.lineWidth = 1 / z; rr(c, x, y, sh.w, sh.h, sh.r); c.stroke(); }
  rr(c, x, y, sh.w, sh.h, sh.r); c.clip();
  const box = { w: sh.w, h: sh.h };
  layer(c, presence(t, WIN.upload), () => drawUpload(c, box, t));
  layer(c, presence(t, WIN.ring), () => drawRing(c, box, t));
  if (t >= T.check && t < T.n2 + 0.3) layer(c, 1 - M.clamp(M.spring(t - T.n2, SP.out)), () => {
    const bg = BADGE(t); c.fillStyle = STYLE.accent; rr(c, bg.x - bg.s / 2, -bg.s / 2, bg.s, bg.s, bg.r); c.fill();
    ICON.check(c, bg.x, bg.s * 0.015, bg.s * 0.6, STYLE.paper, M.clamp(M.spring(t - T.check - 0.03, { duration: 0.34, bounce: 0 })), bg.s * 0.066);
  });
  layer(c, presence(t, WIN.n1), () => drawNote(c, box, NOTES[0], true));
  layer(c, presence(t, WIN.n2), () => drawNote(c, box, NOTES[1]));
  layer(c, presence(t, WIN.n3), () => drawNote(c, box, NOTES[2]));
  layer(c, presence(t, WIN.cal), () => drawCalendar(c, box, t));
  layer(c, presence(t, WIN.stepper), () => drawStepper(c, box, t));
  layer(c, presence(t, WIN.chart), () => drawChart(c, box, t));
  layer(c, presence(t, WIN.tabs), () => { const tp = TABPOS(t); c.save(); c.translate(0, tp.k * (-sh.h / 2 + 46)); c.scale(tp.s, tp.s); drawTabs(c, t); c.restore(); });
  layer(c, presence(t, WIN.palette), () => drawPalette(c, box, t));
  layer(c, presence(t, WIN.toast), () => drawToast(c, box, t));
  c.restore();

  // cursor (screen space, fixed size)
  c.setTransform(1, 0, 0, 1, 0, 0);
  const held = t > HELD[0] && t < HELD[1] ? 1 : 0;
  let cs = 1; for (const [tc] of CLICKS) cs -= 0.12 * pulse(t, tc, 0.08);
  cs -= 0.1 * held * M.clamp((t - HELD[0]) / 0.05) * M.clamp((HELD[1] - t) / 0.05);
  const [sx, sy] = toScreen(cursorAt(t));
  drawCursor(c, sx, sy, cs * (W / 1440) * 1.25);
});
