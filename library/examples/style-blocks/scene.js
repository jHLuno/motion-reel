// scene.js: LATE SET, a night jazz festival promo as eight colour-block posters (style `blocks`).
// Every poster is a function of (c, t, g) that paints the whole frame; a block wipe carries one poster into the
// next, the incoming one drawn inside the plane that becomes its ground. The red circle (relay) is one tracked
// value across all posters. Pure function of t; positions from the 12 x 8 grid on L.safe; times on the measured beat.

const STYLE = {
  red: '#E2231A', cobalt: '#1D3FA8', yellow: '#F5C11B', ink: '#111111', paper: '#EEE7D7',
  font: 'Alumni',            // Alumni Sans: 900 display, 700 info, 500 small
  track: -0.02,              // display tracking (em)
  info: 0.04,                // info tracking (em)
};
const BL = STYLES.blocks;
const G = B.measured(BEATS);
const b = n => G.at(n);
const TAU = Math.PI * 2;

const T = {
  bar: b(0.5), late: b(0) + 0.06, set: b(1), swaps: [b(3), b(4)],
  dates: b(5), half2: b(6), half3: b(6.5),
  lead: b(9), band1: b(9.4), band2: b(10),
  name1: b(11), name2: b(14), tri: b(14.6), name3: b(17),
  venue: b(19), stripes: b(20), end: b(22), ticket: b(23.5), swapEnd: b(25), swapEnd2: b(27),
  dur: VIDEO.duration,
};

const SHOTS = [
  { t: 0, label: 'title' }, { t: T.dates, label: 'dates' }, { t: T.lead, label: 'lead' }, { t: T.name1, label: 'name 1' },
  { t: T.name2, label: 'name 2' }, { t: T.name3, label: 'name 3' }, { t: T.venue, label: 'venue' }, { t: T.end, label: 'end' },
];
SHOTS.forEach(s => shot(s.t, s.label));
// palette swaps are hard cuts of colour: mark them as shot boundaries so motion blur never averages two palettes
[...T.swaps, T.swapEnd, T.swapEnd2].forEach((x, i) => shot(x, 'swap ' + (i + 1)));

// sound: contacts only; the music carries the rest
cue(T.late, 'hit', { vol: 0.6, pitch: 1.0 });
cue(T.set, 'hit', { vol: 0.55, pitch: 1.12 });
cue(T.swaps[0], 'tick', { vol: 0.55, pitch: 1.0 });
cue(T.swaps[1], 'tick', { vol: 0.55, pitch: 1.2 });
cue(T.dates, 'swoosh', { vol: 0.45 });
cue(T.dates + 0.12, 'thud', { vol: 0.55 });
cue(T.half2, 'pop', { vol: 0.55, pitch: 0.9 });
cue(T.half3, 'pop', { vol: 0.55, pitch: 1.1 });
cue(T.lead, 'swipe', { vol: 0.45 });
cue(T.band1, 'tick', { vol: 0.5, pitch: 0.8 });
cue(T.band2, 'tick', { vol: 0.5, pitch: 1.3 });
cue(T.name1, 'riser', { dur: 0.95, vol: 0.35 });
cue(T.name1, 'hit', { vol: 0.75, pitch: 0.85 });
cue(T.name2, 'hit', { vol: 0.6, pitch: 1.0 });
cue(T.tri, 'pop', { vol: 0.5, pitch: 1.2 });
cue(T.name3, 'hit', { vol: 0.6, pitch: 1.15 });
for (let i = 0; i < 3; i++) cue(T.name3 + 0.12 + i * 0.06, 'tick', { vol: 0.4, pitch: 0.9 + i * 0.15 });
cue(T.venue, 'hit', { vol: 0.75, pitch: 0.8 });
cue(T.stripes, 'swipe', { vol: 0.4 });
cue(T.end, 'swoosh', { vol: 0.45 });
cue(T.end + 0.12, 'thud', { vol: 0.55, pitch: 1.1 });
cue(T.ticket, 'click', { vol: 0.55 });
cue(T.swapEnd, 'tick', { vol: 0.5, pitch: 1.1 });
cue(T.swapEnd2, 'tick', { vol: 0.5, pitch: 0.95 });

// ---------- helpers ----------
const TYPE = { duration: 0.5, bounce: 0 };     // masked type rise: quick, no overshoot
const sp = (t, t0, p = TYPE) => M.spring(t - t0, M.S[p] || p);
const typeOn = ground => (ground === STYLE.yellow || ground === STYLE.paper ? STYLE.ink : STYLE.paper);
let CAP = 0.7;                              // cap height / font size, measured in preload
let COLLECT = null;                         // texts() sets this to gather readable text boxes

// display line: baseline y, cap height from size; registers the box for qc when readable
function say(c, s, o) {
  // tight tracking only at display size; small type opens up
  const size = o.size, w = BL.text(c, s, { family: STYLE.font, weight: 900, track: size > 200 ? STYLE.track : 0.01, capH: CAP, ...o });
  if (COLLECT && (o.p ?? 1) > 0.9) {
    const x0 = o.align === 'right' ? o.x - w : o.align === 'center' ? o.x - w / 2 : o.x;
    COLLECT.push({ text: s, x: x0, y: o.y - size * CAP, w, h: size * CAP, kind: o.kind || (size > 120 ? 'title' : 'label') });
  }
  return w;
}
const info = (c, s, o) => say(c, s, { weight: 700, track: STYLE.info, ...o });
// display size: largest that fits width w and a cap height of h
const dsize = (L, s, w, h, weight = 900) => Math.min(BL.fitType(L, s, { family: STYLE.font, weight, track: STYLE.track, w }), h / CAP);

// ---------- the relay circle: one tracked value across every poster ----------
function relayState(t, g, L) {
  const R = g.rh + g.gut;                    // one row pitch
  const k = [
    [0, { x: g.x(9.3), y: g.y(3.6), r: 3.3 * R, span: TAU }],
    [T.dates, { x: g.x(6) + 1.18 * R, y: g.ye(8), r: 1.18 * R, span: Math.PI }, 'base'],
    [T.lead, { x: L.W / 2, y: L.H / 2, r: 2.3 * R, span: TAU }, 'base'],
    [T.name1, { x: g.xe(12) - 2.85 * R, y: L.H / 2, r: 2.85 * R, span: TAU }, 'base'],
    [T.name2, { x: g.x(0) + 2.2 * R, y: g.ye(3), r: 2.2 * R, span: Math.PI }, 'base'],
    [T.name3, { x: g.x(10) + g.cw * 0.3, y: g.y(5), r: 1.7 * R, span: TAU }, 'base'],
    [T.venue, { x: g.x(9.2), y: g.ye(4), r: 3 * R, span: TAU }, 'heavy'],
    [T.end, { x: g.xe(12) - 2 * R, y: g.y(0) + 2 * R, r: 2 * R, span: TAU }, 'heavy'],
  ];
  const s = M.track(t, k);
  // frame 0 is mid-move: the circle is already sliding in from the right
  s.x += (L.W + s.r - k[0][1].x) * (1 - sp(t, -0.32, 'heavy')) * (t < T.dates ? 1 : 0);
  s.r *= BL.breathe(G, t, 0.012);
  return s;
}
function relay(c, t, g, L, color, extra = {}) {
  const s = relayState(t, g, L);
  BL.arc(c, { x: s.x, y: s.y, r: s.r, span: Math.min(TAU, s.span), rot: Math.PI, color });
  if (extra.record) {                        // P4: the circle as a record, label spinning
    BL.arc(c, { x: s.x, y: s.y, r: s.r * 0.32, color: STYLE.red });
    BL.arc(c, { x: s.x, y: s.y, r: s.r * 0.32, span: Math.PI, rot: (t - T.name1) * TAU * 0.6, color: STYLE.paper });
    BL.arc(c, { x: s.x, y: s.y, r: s.r * 0.035, color: STYLE.ink });
  }
  return s;
}

// ---------- the posters ----------
function barRect(t, g, L) {                  // the ink bar of P1 (it becomes P2's ground)
  const x = g.x(7.55), w = g.cw * 0.5;
  return { x, y: 0, w, h: L.H * sp(t, T.bar - 0.5, 'base') };
}

function P1(c, t, g, L) {                    // TITLE
  const [ground, shape, accent] = BL.rotate([STYLE.cobalt, STYLE.red, STYLE.yellow], BL.swaps(t, T.swaps));
  const ink = typeOn(ground);
  c.fillStyle = ground; c.fillRect(0, 0, L.W, L.H);
  if (t < T.late) BL.gridLines(c, g, { p: sp(t, -0.15, 'base'), color: ink, w: 0.1, L });
  relay(c, t, g, L, shape);
  const br = barRect(t, g, L); c.fillStyle = STYLE.ink; c.fillRect(br.x, br.y, br.w, br.h);
  const size = Math.min(dsize(L, 'LATE', g.xe(7) - g.x(0), 4 * g.rh + 3 * g.gut), dsize(L, 'SET', g.xe(7) - g.x(0), 4 * g.rh + 3 * g.gut));
  say(c, 'LATE', { x: g.x(0), y: g.ye(4), size, color: ink, p: sp(t, T.late - 0.06) });
  say(c, 'SET', { x: g.x(0), y: g.ye(8), size, color: ink, p: sp(t, T.set - 0.06) });
  // info strip in the accent colour, bottom right, under the circle
  const r = g.rect(8, 7, 4, 1), p = sp(t, 0.05, 'snappy');
  BL.bar(c, { ...r, p, from: 'right', color: accent });
  const fs = r.h * 0.42 / CAP;
  info(c, 'JAZZ FESTIVAL', { x: r.x + g.gut, y: r.y + r.h * 0.71, size: fs, color: typeOn(accent), p: sp(t, 0.15) });
  info(c, 'NO. 07', { x: r.x + r.w - g.gut, y: r.y + r.h * 0.71, size: fs, color: typeOn(accent), p: sp(t, 0.2), align: 'right' });
}

function P2(c, t, g, L) {                    // DATES
  c.fillStyle = STYLE.ink; c.fillRect(0, 0, L.W, L.H);
  const t0 = T.dates + 0.1;
  const big = dsize(L, '14–16', g.xe(9) - g.x(0), 5 * g.rh + 4 * g.gut);
  say(c, '14–16', { x: g.x(0), y: g.ye(5), size: big, color: STYLE.paper, p: sp(t, t0) });
  const mid = dsize(L, 'AUG 2027', g.xe(6) - g.x(0), 1.6 * g.rh);
  say(c, 'AUG 2027', { x: g.x(0), y: g.ye(7), size: mid, color: STYLE.yellow, p: sp(t, t0 + 0.06) });
  const s = relay(c, t, g, L, STYLE.red);
  const R = s.r, base = g.ye(8);
  const fan = [sp(t, T.half2, 'snappy'), sp(t, T.half3, 'snappy')];
  for (let i = 1; i <= 2; i++) BL.arc(c, { x: g.x(6) + 1.18 * (g.rh + g.gut) * (1 + 2 * i), y: base, r: R, span: Math.PI * M.clamp(fan[i - 1]), rot: Math.PI, color: STYLE.red });
  const fs = 0.34 * g.rh / CAP;
  ['FRI', 'SAT', 'SUN'].forEach((d, i) => {
    const on = i === 0 ? sp(t, T.dates + 0.3, 'snappy') : sp(t, (i === 1 ? T.half2 : T.half3) + 0.12, 'snappy');
    info(c, d, { x: g.x(6) + 1.18 * (g.rh + g.gut) * (1 + 2 * i), y: base - R * 0.22, size: fs, color: STYLE.ink, align: 'center', p: on });
  });
  info(c, 'THREE NIGHTS', { x: g.xe(12), y: g.y(0) + 0.45 * g.rh, size: fs, color: STYLE.paper, align: 'right', p: sp(t, t0 + 0.15) });
  info(c, 'ON THE RIVER', { x: g.xe(12), y: g.y(0) + 0.95 * g.rh, size: fs, color: STYLE.paper, align: 'right', p: sp(t, t0 + 0.2) });
}

function P3(c, t, g, L) {                    // LEAD: crossing bands
  c.fillStyle = STYLE.yellow; c.fillRect(0, 0, L.W, L.H);
  relay(c, t, g, L, STYLE.cobalt);
  const h1 = 1.35 * g.rh, h2 = 0.8 * g.rh, len = L.W * 1.35;
  BL.band(c, t, { x: -L.W * 0.08, y: L.H * 0.28, len, h: h2, angle: 0.16, color: STYLE.red, ink: STYLE.ink, text: 'FRI 14  /  SAT 15  /  SUN 16', size: h2 * 0.5 / CAP * 0.78, family: STYLE.font, weight: 700, speed: -150, p: sp(t, T.band2, 'base'), sep: '   /   ' });
  BL.band(c, t, { x: -L.W * 0.08, y: L.H * 0.5 + L.W * 0.08 * Math.tan(0.24) + g.rh * 0.6, len, h: h1, angle: -0.24, color: STYLE.ink, ink: STYLE.paper, text: 'HEADLINERS', size: h1 * 0.62 / CAP * 0.78, family: STYLE.font, weight: 900, speed: 260, p: sp(t, T.band1, 'base'), sep: '   ' });
  if (COLLECT && sp(t, T.band1, 'base') > 0.9) COLLECT.push({ text: 'HEADLINERS', x: L.W * 0.2, y: L.H * 0.45, w: L.W * 0.4, h: h1 * 0.6, kind: 'title' });
}

function P4(c, t, g, L) {                    // NAME 1
  c.fillStyle = STYLE.red; c.fillRect(0, 0, L.W, L.H);
  relay(c, t, g, L, STYLE.ink, { record: true });
  const t0 = T.name1 + 0.1, w = g.xe(7) - g.gut - g.x(0), h = 3 * g.rh + 2 * g.gut;
  const size = Math.min(dsize(L, 'MAYA', w, h), dsize(L, 'OKONJO', w, h));
  say(c, 'MAYA', { x: g.x(0), y: g.ye(3), size, color: STYLE.paper, p: sp(t, t0) });
  say(c, 'OKONJO', { x: g.x(0), y: g.ye(6), size, color: STYLE.paper, p: sp(t, t0 + 0.05) });
  const fs = 0.42 * g.rh / CAP;
  info(c, 'QUARTET', { x: g.x(0), y: g.ye(8) - 0.2 * g.rh, size: fs, color: STYLE.ink, p: sp(t, t0 + 0.14) });
  info(c, 'FRI 14 AUG', { x: g.x(3), y: g.ye(8) - 0.2 * g.rh, size: fs, color: STYLE.ink, p: sp(t, t0 + 0.18) });
}

function P5(c, t, g, L) {                    // NAME 2
  c.fillStyle = STYLE.cobalt; c.fillRect(0, 0, L.W, L.H);
  const tr = g.rect(0, 3, 5, 5);
  BL.tri(c, { x: tr.x, y: tr.y, w: tr.w, h: tr.h + (L.H - g.ye(8)), corner: 'bl', p: sp(t, T.tri, 'base'), color: STYLE.yellow });
  relay(c, t, g, L, STYLE.red);
  const t0 = T.name2 + 0.1, w = g.xe(12) - g.x(5), h = 3 * g.rh + 2 * g.gut;
  const size = Math.min(dsize(L, 'DELL', w, h), dsize(L, 'RAMOS', w, h));
  say(c, 'DELL', { x: g.xe(12), y: g.ye(3), size, color: STYLE.paper, p: sp(t, t0), align: 'right' });
  say(c, 'RAMOS', { x: g.xe(12), y: g.ye(6), size, color: STYLE.paper, p: sp(t, t0 + 0.05), align: 'right' });
  const fs = 0.42 * g.rh / CAP;
  info(c, 'SAT 15 AUG', { x: g.xe(12), y: g.ye(8) - 0.2 * g.rh, size: fs, color: STYLE.yellow, p: sp(t, t0 + 0.18), align: 'right' });
  info(c, 'TRIO', { x: g.x(7), y: g.ye(8) - 0.2 * g.rh, size: fs, color: STYLE.yellow, p: sp(t, t0 + 0.14), align: 'right' });
}

function P6(c, t, g, L) {                    // NAME 3
  c.fillStyle = STYLE.paper; c.fillRect(0, 0, L.W, L.H);
  for (let i = 0; i < 3; i++) BL.bar(c, { x: g.x(9 + i), y: 0, w: g.cw * 0.55, h: L.H, p: sp(t, T.name3 + 0.12 + i * 0.06, 'snappy'), from: 'top', color: STYLE.ink });
  relay(c, t, g, L, STYLE.red);
  const t0 = T.name3 + 0.08, w = g.xe(8) - g.x(0), h = 3 * g.rh + 2 * g.gut;
  const size = Math.min(dsize(L, 'ELSIE', w, h), dsize(L, 'VANCE', w, h));
  say(c, 'ELSIE', { x: g.x(0), y: g.ye(3), size, color: STYLE.ink, p: sp(t, t0) });
  say(c, 'VANCE', { x: g.x(0), y: g.ye(6), size, color: STYLE.ink, p: sp(t, t0 + 0.05) });
  info(c, 'SUN 16 AUG', { x: g.x(0), y: g.ye(8) - 0.2 * g.rh, size: 0.42 * g.rh / CAP, color: STYLE.red, p: sp(t, t0 + 0.14) });
}

function P7(c, t, g, L) {                    // VENUE: sun on the river
  c.fillStyle = STYLE.cobalt; c.fillRect(0, 0, L.W, L.H);
  const s = relay(c, t, g, L, STYLE.yellow);
  const hz = g.ye(4);
  BL.stripes(c, { x: s.x - s.r - 2, y: hz + g.gut * 0.6, w: 2 * s.r + 4, h: s.r + 4, n: 5, gap: 0.9, color: STYLE.cobalt, p: sp(t, T.stripes, 'base') });
  const t0 = T.venue + 0.1;
  const size = dsize(L, 'PIER 9', g.xe(6) - g.x(0), 4 * g.rh + 3 * g.gut);
  say(c, 'PIER 9', { x: g.x(0), y: g.ye(4), size, color: STYLE.paper, p: sp(t, t0) });
  const mid = dsize(L, 'RIVER STAGE', g.xe(6) - g.x(0), 1.3 * g.rh);
  say(c, 'RIVER STAGE', { x: g.x(0), y: g.ye(6), size: mid, color: STYLE.yellow, p: sp(t, t0 + 0.07) });
  info(c, 'DOORS 21:00  /  LAST SET 04:00', { x: g.x(0), y: g.ye(8) - 0.2 * g.rh, size: 0.42 * g.rh / CAP, color: STYLE.paper, p: sp(t, t0 + 0.16) });
}

function P8(c, t, g, L) {                    // END
  const k = BL.swaps(t, [T.swapEnd, T.swapEnd2]);
  const [dot, rule] = BL.rotate([STYLE.red, STYLE.cobalt], k);
  c.fillStyle = STYLE.paper; c.fillRect(0, 0, L.W, L.H);
  relay(c, t, g, L, dot);
  const t0 = T.end + 0.1;
  const size = dsize(L, 'LATE SET', g.xe(8) - g.x(0), 3 * g.rh + 2 * g.gut);
  say(c, 'LATE SET', { x: g.x(0), y: g.ye(3), size, color: STYLE.ink, p: sp(t, t0) });
  BL.bar(c, { x: g.x(0), y: g.y(3) + g.gut, w: g.xe(12) - g.x(0), h: 0.22 * g.rh, p: sp(t, t0 + 0.08, 'base'), color: rule });
  const fs = 0.4 * g.rh / CAP;
  info(c, '14–16 AUG 2027', { x: g.x(0), y: g.y(4) + 0.62 * g.rh, size: fs, color: STYLE.ink, p: sp(t, t0 + 0.14) });
  info(c, 'PIER 9 RIVER STAGE', { x: g.x(4), y: g.y(4) + 0.62 * g.rh, size: fs, color: STYLE.ink, p: sp(t, t0 + 0.18) });
  info(c, 'JAZZ FESTIVAL NO. 07', { x: g.x(8), y: g.y(4) + 0.62 * g.rh, size: fs, color: STYLE.ink, p: sp(t, t0 + 0.22) });
  const ns = 0.62 * g.rh / CAP;
  [['MAYA OKONJO', 'QUARTET'], ['DELL RAMOS', 'TRIO'], ['ELSIE VANCE', '']].forEach(([n, x], i) => {
    say(c, n, { x: g.x(4 * i), y: g.ye(6) - 0.1 * g.rh, size: ns, color: STYLE.ink, p: sp(t, t0 + 0.26 + i * 0.05), kind: 'title' });
    if (x) info(c, x, { x: g.x(4 * i), y: g.ye(6) + 0.5 * g.rh, size: fs * 0.8, color: STYLE.ink, p: sp(t, t0 + 0.32 + i * 0.05) });
  });
  const tb = g.rect(0, 7, 12, 1);
  const pb = sp(t, T.ticket, 'base');
  BL.bar(c, { ...tb, p: pb, color: STYLE.ink });
  if (pb > 0) {
    c.save(); c.beginPath(); c.rect(tb.x, tb.y, tb.w * M.clamp(pb), tb.h); c.clip();
    const ts = 0.5 * tb.h / CAP;
    say(c, 'TICKETS ON SALE FRI 10:00', { x: tb.x + g.gut * 1.5, y: tb.y + tb.h * 0.75, size: ts, color: STYLE.paper, p: sp(t, T.ticket + 0.12), kind: 'title' });
    BL.arc(c, { x: tb.x + tb.w - tb.h * 0.5, y: tb.y + tb.h / 2, r: tb.h * 0.22 * BL.breathe(G, t, 0.08, 0.2), color: dot });
    c.restore();
  }
}

// ---------- the cut list: each poster enters as a block wipe out of the last ----------
const POSTERS = [
  { t: 0, draw: P1 },
  { t: T.dates, draw: P2, wipe: g => ({ mode: 'grow', fromRect: barRect(T.dates, g, g.L), color: STYLE.ink, preset: { duration: 0.5, bounce: 0 } }) },
  { t: T.lead, draw: P3, wipe: () => ({ mode: 'swing', corner: 'tl', dir: 1, color: STYLE.yellow, edge: { color: STYLE.ink, w: 1.4 } }) },
  { t: T.name1, draw: P4, wipe: () => ({ from: 'left', color: STYLE.red, edge: { color: STYLE.ink, w: 1.6 } }) },
  { t: T.name2, draw: P5, wipe: () => ({ mode: 'swing', corner: 'br', dir: 1, color: STYLE.cobalt }) },
  { t: T.name3, draw: P6, wipe: () => ({ mode: 'split', from: 'top', color: STYLE.paper }) },
  { t: T.venue, draw: P7, wipe: () => ({ from: 'bottom', color: STYLE.cobalt, edge: { color: STYLE.yellow, w: 1.2 } }) },
  { t: T.end, draw: P8, wipe: () => ({ mode: 'swing', corner: 'tr', dir: -1, color: STYLE.paper, edge: { color: STYLE.ink, w: 1.2 } }) },
];

function paintFrame(c, t, L) {
  const g = BL.grid(L, { cols: 12, rows: 8, gutter: 1.2 }); g.L = L;
  let k = 0; while (k + 1 < POSTERS.length && t >= POSTERS[k + 1].t) k++;
  const P = POSTERS[k];
  if (k > 0 && P.wipe && t < P.t + 0.9) {
    BL.blockWipe(c, t, { at: P.t, L, ...P.wipe(g), drawOut: () => POSTERS[k - 1].draw(c, t, g, L), drawIn: () => P.draw(c, t, g, L) });
  } else P.draw(c, t, g, L);
}

window.preload = async L => {
  await Promise.all([900, 700].map(w => document.fonts.load(`${w} 100px ${STYLE.font}`)));
  const m = document.createElement('canvas').getContext('2d');
  m.font = `900 100px ${STYLE.font}`; CAP = m.measureText('H').actualBoundingBoxAscent / 100;
};

scene((t, L) => paintFrame(L.ctx, t, L));

let scratch = null;
texts((t, L) => {
  if (!scratch) { scratch = document.createElement('canvas'); scratch.width = L.W; scratch.height = L.H; }
  COLLECT = [];
  paintFrame(scratch.getContext('2d'), t, L);
  const out = COLLECT; COLLECT = null; return out;
});
