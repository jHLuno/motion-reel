// scene.js: WHY THE SKY IS BLUE. Style film "ink": a pen explains Rayleigh scattering on paper.
// Pure function of t. Everything animates on twos (12 Hz): the shot functions get tq = K.twos(t).
// Look helpers: lib/styles/ink.js (window.STYLES.ink).

// ---------- 1. STYLE (style_guide.md) ----------
const STYLE = {
  paper: '#f2f0ea', ink: '#1b2030', blue: '#2f62b0', red: '#b8343f', back: '#e4e0d6',
  hand: '"Caveat", cursive',
};
const K = STYLES.ink;

// ---------- 2. T: every time, on the measured grid (139.7 BPM, felt 70) ----------
const G = B.measured(BEATS);
const T = {
  s1: 0, word1: G.at(2), air: G.at(4), zoom: G.at(5.5),
  s2: G.at(8), hit: G.at(10), word2: G.at(12), erase: G.at(15),
  s3: G.at(17), word3: G.at(20), turn: G.at(23),
  s4: G.at(24), word4: G.at(28), sink: G.at(30),
  end: VIDEO.duration,
};
T.turnEnd = T.turn + 0.75;
shot(T.s1, 'sunlight'); shot(T.zoom, 'zoom into air'); shot(T.s2, 'scatter'); shot(T.erase, 'erase');
shot(T.s3, 'noon: blue'); shot(T.turn, 'page turn'); shot(T.s4 + 1.2, 'sunset: red'); shot(T.sink, 'end');

// ---------- 3. cues (pen ticks quiet, contacts and words a little louder) ----------
cue(0.0, 'tick', { vol: 0.31, pitch: 0.9 });
cue(T.word1, 'pop', { vol: 0.51, pitch: 0.8 });
for (let i = 0; i < 4; i++) cue(T.air + i * 0.14, 'tick', { vol: 0.24, pitch: 1 + M.hash('air' + i) * 0.4 });
cue(T.s2 - 0.05, 'whoosh', { vol: 0.48, pitch: 0.75 });
cue(T.hit, 'chime', { vol: 0.54 });
for (let i = 0; i < 3; i++) cue(T.hit + 0.12 + i * 0.12, 'tick', { vol: 0.22, pitch: 1.2 + i * 0.1 });
cue(T.word2, 'pop', { vol: 0.48, pitch: 0.9 });
cue(T.erase, 'swipe', { vol: 0.54, pitch: 0.8 });
cue(T.s3, 'tick', { vol: 0.31, pitch: 0.8 });
cue(T.s3 + 1.0, 'tick', { vol: 0.24, pitch: 1.1 });
cue(T.word3, 'pop', { vol: 0.51, pitch: 1.0 });
cue(T.turn + 0.05, 'swipe', { vol: 0.60, pitch: 0.7 });
cue(T.s4 + 0.6, 'tick', { vol: 0.26, pitch: 0.9 });
cue(T.s4 + 1.25, 'chime', { vol: 0.44, pitch: 0.75 });
cue(T.word4, 'pop', { vol: 0.51, pitch: 0.85 });
cue(T.s3 + 0.25, 'tick', { vol: 0.24, pitch: 1.0 });
cue(T.s3 + 0.6, 'tick', { vol: 0.22, pitch: 1.25 });
cue(T.s4 + 0.2, 'tick', { vol: 0.24, pitch: 0.85 });
for (let i = 0; i < 3; i++) cue(T.s4 + 0.9 + i * 0.35, 'tick', { vol: 0.2, pitch: 1.1 + i * 0.12 });
cue(T.air - 0.9, 'tick', { vol: 0.22, pitch: 1.15 });
cue(T.sink, 'tick', { vol: 0.20, pitch: 0.7 });

// ---------- helpers ----------
const { clamp, lerp, hash } = M;
const P = K.pts;
const W_ = L => ({ main: L.u * 0.6, thin: L.u * 0.4, hatch: L.u * 0.17, boil: L.u * 0.32 });
const boxPts = (x0, y0, x1, y1, step) => {
  const out = [], seg = (a, b) => { const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / step)); for (let i = 0; i < n; i++) out.push([lerp(a[0], b[0], i / n), lerp(a[1], b[1], i / n)]); };
  seg([x0, y0], [x1, y0]); seg([x1, y0], [x1, y1]); seg([x1, y1], [x0, y1]); seg([x0, y1], [x0, y0]); return out;
};
const ink = (c, ctrl, o) => K.stroke(c, ctrl, { color: STYLE.ink, ...o });
const word = (c, text, o) => K.word(c, text, { font: STYLE.hand, color: STYLE.ink, ...o });

// the molecule we zoom into: two overlapping atoms, offsets and radii in u (x6 on the scatter page)
const MOL = [[-0.53, 0.13, 1.17, 'molA'], [0.57, -0.17, 1.07, 'molB']];
function molecule(c, L, at, s, t, k, p = [1, 1]) {
  const w = W_(L);
  MOL.forEach(([dx, dy, r, key], i) => ink(c, P.circle(at[0] + dx * L.u * s, at[1] + dy * L.u * s, r * L.u * s, { n: 12, seed: key, start: -2.2 + i }),
    { w: w.main * k, p: p[i], key, t, boil: w.boil * k, taper: [0.06, 0.2] }));
}

// ---------- shot 1: sunlight runs toward the air; zoom into one molecule ----------
const AIR = [[0.58, 0.2], [0.7, 0.33], [0.88, 0.22], [0.62, 0.72], [0.84, 0.47], [0.95, 0.66], [0.73, 0.86], [0.9, 0.9], [0.52, 0.48]];
function shot1(c, t, L) {
  const u = L.u, W = L.W, H = L.H, w = W_(L);
  const sun = [L.sx(0.12), L.sy(0.26)], r = 8 * u, mt = [L.sx(0.76), L.sy(0.6)];
  const e = FX.bez(0.62, 0, 0.38, 1)(clamp((t - T.zoom) / (T.s2 - T.zoom))), z = Math.pow(4, e), k = 1 / z;
  const F = [lerp(W / 2, mt[0], e), lerp(H / 2, mt[1], e)];
  c.save(); c.translate(W / 2, H / 2); c.scale(z, z); c.translate(-F[0], -F[1]);
  // sun: circle already half drawn at frame 0, rays, shadow hatching
  const ring = P.circle(sun[0], sun[1], r, { seed: 'sun1' });
  ink(c, ring, { w: w.main * k, p: K.drawOn(t, -1.3, 0.9), key: 'sun1', t, boil: w.boil * k, taper: [0.05, 0.25] });
  K.hatch(c, ring, { angle: -0.75, gap: 1.05 * u, w: w.hatch * 1.2 * k, color: STYLE.ink, range: [0.52, 1], p: clamp((t + 0.5) / 0.8), key: 'sunh1', t, boil: u * 0.2 * k });
  for (let i = 0; i < 10; i++) {
    const a = i / 10 * Math.PI * 2 + 0.25, r0 = r * (1.3 + hash('r0' + i) * 0.08), r1 = r * (1.62 + hash('r1' + i) * 0.22);
    ink(c, P.line([sun[0] + Math.cos(a) * r0, sun[1] + Math.sin(a) * r0], [sun[0] + Math.cos(a) * r1, sun[1] + Math.sin(a) * r1], { n: 2, seed: 'ray' + i }),
      { w: w.thin * k, p: K.drawOn(t, -0.6 + i * 0.05, 0.3), key: 'ray1' + i, t, boil: w.boil * 0.7 * k, taper: [0.1, 0.5] });
  }
  // the beam: sunlight carries both waves, long red and short blue, running together toward the air
  const a = [sun[0] + r * 1.3, sun[1] + r * 0.25], b = [mt[0] - 5.5 * u, mt[1] - 0.3 * u];
  [[STYLE.red, 7 * u, 1.25 * u, 6], [STYLE.blue, 2.6 * u, 0.75 * u, 10]].forEach(([col, len, amp, sp], j) => {
    const pr = K.drawOn(t, -0.35 + j * 0.06, 2.3);
    const ctrl = P.wave(a, b, { len, amp, phase: t * sp + j });
    K.stroke(c, ctrl, { w: w.thin * 1.25 * k, color: col, p: pr, key: 'beam' + j, t, boil: w.boil * 0.5 * k, taper: [0.08, 0.06] });
    K.arrowHead(c, ctrl, { w: w.thin * k, size: 1.5 * u, p: pr, color: col, key: 'beamah' + j, t, boil: w.boil * 0.4 * k });
  });
  // the air: molecules pop in, one of them is ours
  AIR.forEach(([x, y], i) => {
    const at = [L.sx(x), L.sy(y)], s = 1.5 + (hash('as' + i) - 0.5) * 0.4, a = hash('aa' + i) * Math.PI;
    const q = K.drawOn(t, T.air + i * 0.06, 0.32);
    [[-0.55, 1.15], [0.55, 1.05]].forEach(([d, rr], m) => ink(c, P.circle(at[0] + Math.cos(a) * d * u * s, at[1] + Math.sin(a) * d * u * s, rr * u * s, { n: 10, seed: `air${i}${m}` }),
      { w: w.thin * k, p: q, key: `air${i}${m}`, t, boil: w.boil * 0.6 * k, taper: [0.06, 0.2] }));
  });
  molecule(c, L, mt, 1.5, t, k, [K.drawOn(t, T.air + 0.2, 0.32), K.drawOn(t, T.air + 0.28, 0.32)]);
  word(c, 'sunlight', { x: L.sx(0.02), y: L.sy(0.86), px: 17 * u, t, t0: T.word1, key: 'w1' });
  c.restore();
}

// ---------- shot 2: blue bounces everywhere, red walks through ----------
const SCAT = [-145, -105, -62, -22, 22, 62, 105, 150];
function shot2(c, t, L) {
  const u = L.u, W = L.W, H = L.H, w = W_(L), C = [W / 2, H / 2];
  const z = 1 + 0.04 * FX.ease.out(clamp((t - T.s2) / (T.erase - T.s2)));
  c.save(); c.translate(C[0], C[1]); c.scale(z, z); c.translate(-C[0], -C[1]);
  K.wash(c, P.circle(C[0], C[1], 30 * u, { n: 14, seed: 'sw', wobble: 0.07, sweep: Math.PI * 2 }), { key: 'scatterwash', color: STYLE.blue, alpha: 0.5, p: clamp((t - T.hit) / 1.9), from: C, seed: 4, t });
  molecule(c, L, C, 6, t, 1);
  MOL.forEach(([dx, dy, r, key], i) => K.hatch(c, P.circle(C[0] + dx * 6 * u, C[1] + dy * 6 * u, r * 6 * u, { n: 12, seed: key, start: -2.2 + i }),
    { angle: -0.78, gap: 0.95 * u, w: w.hatch * 1.3, color: STYLE.ink, range: [0.5, 1], p: clamp((t - T.s2 - 0.05 - i * 0.15) / 0.7), key: 'molh' + i, t, boil: u * 0.2 }));
  // red: long wave, passes straight through
  const red = P.wave([-3 * u, C[1] + 1.5 * u], [L.safe.r, C[1] + 1.5 * u], { len: 15 * u, amp: 3 * u, phase: t * 6 });
  const pr = K.drawOn(t, T.s2 + 0.05, 1.7);
  K.stroke(c, red, { w: w.main * 0.85, color: STYLE.red, p: pr, key: 'red2', t, boil: w.boil * 0.6, taper: [0.02, 0.08] });
  K.arrowHead(c, red, { w: w.main * 0.8, size: 2.2 * u, color: STYLE.red, p: pr, key: 'red2ah', t, boil: w.boil * 0.5 });
  // blue: short wave, ends at the molecule on the hit
  const blue = P.wave([-3 * u, C[1] - 2.6 * u], [C[0] - 10.6 * u, C[1] - 1.2 * u], { len: 4.2 * u, amp: 1.9 * u, phase: t * 10 });
  K.stroke(c, blue, { w: w.main * 0.85, color: STYLE.blue, p: K.drawOn(t, T.s2 + 0.05, T.hit - T.s2 - 0.05), key: 'blue2', t, boil: w.boil * 0.6, taper: [0.02, 0.1] });
  // the scatter: blue flies out in every direction
  SCAT.forEach((deg, i) => {
    const a = deg * Math.PI / 180, d = [Math.cos(a), Math.sin(a)], r0 = 12.8 * u, r1 = r0 + (15 + hash('sl' + i) * 5) * u;
    const ctrl = P.wave([C[0] + d[0] * r0, C[1] + d[1] * r0], [C[0] + d[0] * r1, C[1] + d[1] * r1], { len: 3.1 * u, amp: 1.0 * u, phase: t * 10 + i });
    const q = K.drawOn(t, T.hit + 0.03 + i * 0.055, 0.6);
    K.stroke(c, ctrl, { w: w.thin, color: STYLE.blue, p: q, key: 'sc' + i, t, boil: w.boil * 0.5, taper: [0.05, 0.12] });
    K.arrowHead(c, ctrl, { w: w.thin, size: 1.6 * u, color: STYLE.blue, p: q, key: 'scah' + i, t, boil: w.boil * 0.4 });
  });
  c.restore();
  word(c, 'scatter', { x: L.sx(0.02), y: L.safe.t + 13 * u, px: 16 * u, t, t0: T.word2, key: 'w2' });
}

// ---------- landscape pages (noon and sunset share the hills, drawn again with other seeds) ----------
function ridge(L) {
  const u = L.u, W = L.W, hz = L.sy(0.74);
  return [[-3 * u, hz + 1 * u], [0.1 * W, hz - 5 * u], [0.3 * W, hz - 8.5 * u], [0.46 * W, hz - 3 * u], [0.62 * W, hz - 0.5 * u], [0.8 * W, hz - 6 * u], [0.94 * W, hz - 3.5 * u], [W + 3 * u, hz - 2 * u]];
}
const ridgeY = (L, x) => { const R = K.spline(ridge(L), 6); let best = R[0]; for (const q of R) if (Math.abs(q[0] - x) < Math.abs(best[0] - x)) best = q; return best[1]; };
function land(c, L, t, id, pr) {   // pr: [ridge, hatch, figure] progress; arm: angle the figure points at
  const u = L.u, W = L.W, H = L.H, w = W_(L), R = ridge(L);
  ink(c, R, { w: w.main, p: pr[0], key: 'ridge' + id, t, boil: w.boil, taper: [0.04, 0.06] });
  K.hatch(c, [...R, [W + 3 * u, H + 3 * u], [-3 * u, H + 3 * u]], { angle: -0.1, gap: 1.6 * u, w: w.hatch * 1.3, color: STYLE.ink, p: pr[1], key: 'ground' + id, t, boil: u * 0.22, alpha: 0.75 });
}
function figure(c, L, t, id, p, arm) {
  const u = L.u, w = W_(L), fx = L.W * 0.3, fy = ridgeY(L, fx) - 0.3 * u;
  const hip = [fx, fy - 3.2 * u], neck = [fx + 0.2 * u, fy - 6.4 * u], head = [fx + 0.45 * u, fy - 7.9 * u];
  const parts = [
    P.line([fx - 1.2 * u, fy], hip, { n: 2, seed: 'l1' + id }), P.line(hip, [fx + 1.2 * u, fy], { n: 2, seed: 'l2' + id }),
    P.line(hip, neck, { n: 2, seed: 'b' + id }),
    P.line([neck[0], neck[1] + 0.7 * u], [neck[0] + Math.cos(arm) * 3.4 * u, neck[1] + 0.7 * u + Math.sin(arm) * 3.4 * u], { n: 2, seed: 'a1' + id }),
    P.line([neck[0], neck[1] + 0.7 * u], [neck[0] - 1.5 * u, neck[1] + 3.0 * u], { n: 2, seed: 'a2' + id }),
    P.circle(head[0], head[1], 1.35 * u, { n: 10, seed: 'hd' + id }),
  ];
  parts.forEach((pt, i) => ink(c, pt, { w: w.thin * 1.1, p: clamp(p * 6 - i), key: `fig${id}${i}`, t, boil: w.boil * 0.5, taper: [0.1, 0.25] }));
  return head;
}

// ---------- shot 3: noon, short path, the sky fills with blue ----------
const SKY = [[0.5, 0.14], [0.58, 0.36], [0.74, 0.18], [0.9, 0.34], [0.46, 0.52], [0.68, 0.5], [0.84, 0.06], [0.62, 0.02], [0.96, 0.14], [0.8, 0.6]];
function shot3(c, t, L) {
  const u = L.u, W = L.W, H = L.H, w = W_(L), lt = t - T.s3;
  const sun = [L.sx(0.35), L.sy(0.08)], r = 4.6 * u;
  K.wash(c, boxPts(-8 * u, -8 * u, W + 8 * u, L.sy(0.68), 90), { key: 'noonsky', color: STYLE.blue, alpha: 0.55, p: clamp((lt - 0.3) / 2.0), from: sun, seed: 6, t });
  land(c, L, t, 'n', [K.drawOn(t, T.s3, 0.6), clamp((lt - 0.4) / 0.8)]);
  const head = figure(c, L, t, 'n', clamp((lt - 0.6) / 0.5), -1.05);
  const ring = P.circle(sun[0], sun[1], r, { seed: 'sun3' });
  ink(c, ring, { w: w.main * 0.9, p: K.drawOn(t, T.s3 + 0.25, 0.5), key: 'sun3', t, boil: w.boil, taper: [0.05, 0.25] });
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * Math.PI * 2 + 0.4, r0 = r * 1.35, r1 = r * (1.75 + hash('n' + i) * 0.2);
    ink(c, P.line([sun[0] + Math.cos(a) * r0, sun[1] + Math.sin(a) * r0], [sun[0] + Math.cos(a) * r1, sun[1] + Math.sin(a) * r1], { n: 2, seed: 'nr' + i }),
      { w: w.thin * 0.9, p: K.drawOn(t, T.s3 + 0.5 + i * 0.04, 0.25), key: 'nray' + i, t, boil: w.boil * 0.6, taper: [0.1, 0.5] });
  }
  // the short path: sun straight down to the figure
  const dx = head[0] - sun[0], dy = head[1] - sun[1], d = Math.hypot(dx, dy);
  const ray = P.wave([sun[0] + dx / d * r * 2.1, sun[1] + dy / d * r * 2.1], [head[0] - dx / d * 2.6 * u, head[1] - dy / d * 2.6 * u], { len: 4 * u, amp: 0.6 * u, phase: t * 9 });
  const pr = K.drawOn(t, T.s3 + 0.95, 0.7);
  ink(c, ray, { w: w.thin * 0.9, p: pr, key: 'nray', t, boil: w.boil * 0.5, taper: [0.06, 0.06] });
  K.arrowHead(c, ray, { w: w.thin * 0.9, size: 1.5 * u, color: STYLE.ink, p: pr, key: 'nrayah', t, boil: w.boil * 0.4 });
  // blue scattered all over the sky
  SKY.forEach(([x, y], i) => {
    const a = (hash('ska' + i) - 0.5) * 1.6, at = [L.sx(x), L.sy(y)], len = (3.5 + hash('skl' + i) * 2) * u;
    K.stroke(c, P.wave(at, [at[0] + Math.cos(a) * len, at[1] + Math.sin(a) * len], { len: 1.7 * u, amp: 0.55 * u, phase: t * 8 + i }),
      { w: w.thin * 0.85, color: STYLE.blue, p: K.drawOn(t, T.s3 + 1.05 + i * 0.08, 0.3), key: 'sk' + i, t, boil: w.boil * 0.4, taper: [0.1, 0.2] });
  });
  word(c, 'blue', { x: L.sx(0.03), y: L.sy(0.4), px: 24 * u, t, t0: T.word3, key: 'w3' });
}

// ---------- shot 4: sunset, long path, only red is left ----------
const FLICK = [0.14, 0.27, 0.4, 0.53, 0.66, 0.79];
function shot4(c, t, L) {
  const u = L.u, W = L.W, H = L.H, w = W_(L), lt = t - T.s4;
  const sx = L.sx(0.9), sun = [sx, ridgeY(L, sx) + 0.5 * u + 2.2 * u * FX.ease.out(clamp((t - T.sink) / 1.1))], r = 7 * u;
  K.wash(c, boxPts(-8 * u, -8 * u, W + 8 * u, L.sy(0.26), 90), { key: 'duskblue', color: STYLE.blue, alpha: 0.34, p: 1, seed: 8, t });
  K.wash(c, boxPts(-8 * u, L.sy(0.16), W + 8 * u, L.sy(0.72), 90), { key: 'duskred', color: STYLE.red, alpha: 0.55, p: clamp((lt - 0.75) / 2.2), from: sun, seed: 9, t });
  land(c, L, t, 's', [1, 1]);
  const head = figure(c, L, t, 's', 1, -0.12);
  // the low sun: half under the hill
  c.save(); c.beginPath(); c.rect(0, 0, W, ridgeY(L, sx) + 0.2 * u); c.clip();
  ink(c, P.circle(sun[0], sun[1], r, { seed: 'sun4', start: Math.PI * 0.95, sweep: Math.PI * 1.12 }), { w: w.main * 0.9, p: K.drawOn(t, T.s4 + 0.2, 0.5), key: 'sun4', t, boil: w.boil, taper: [0.1, 0.25] });
  c.restore();
  for (let i = 0; i < 5; i++) {
    const a = Math.PI * (1.12 + i * 0.19), r0 = r * 1.35, r1 = r * (1.75 + hash('s' + i) * 0.2);
    ink(c, P.line([sun[0] + Math.cos(a) * r0, sun[1] + Math.sin(a) * r0], [sun[0] + Math.cos(a) * r1, sun[1] + Math.sin(a) * r1], { n: 2, seed: 'sr' + i }),
      { w: w.thin * 0.9, p: K.drawOn(t, T.s4 + 0.45 + i * 0.05, 0.25), key: 'sray' + i, t, boil: w.boil * 0.6, taper: [0.1, 0.5] });
  }
  // the long path: red crosses the whole sky to the figure, blue is flicked away on the way
  const a = [sun[0] - r * 1.5, sun[1] - r * 0.9], b = [head[0] + 2.8 * u, head[1] - 0.3 * u];
  const ray = P.wave(a, b, { len: 6.5 * u, amp: 1.2 * u, phase: t * 6 });
  const t0 = T.s4 + 0.6, dur = 1.5, pr = K.drawOn(t, t0, dur);
  K.stroke(c, ray, { w: w.main * 0.8, color: STYLE.red, p: pr, key: 'sray', t, boil: w.boil * 0.5, taper: [0.03, 0.06] });
  K.arrowHead(c, ray, { w: w.main * 0.75, size: 2 * u, color: STYLE.red, p: pr, key: 'srayah', t, boil: w.boil * 0.4 });
  FLICK.forEach((f, i) => {
    const at = [lerp(a[0], b[0], 1 - (1 - f)), lerp(a[1], b[1], f) - 1.5 * u], ang = -Math.PI / 2 + (hash('fa' + i) - 0.5) * 0.9, len = (6 + hash('fl' + i) * 3) * u;
    const ctrl = P.wave(at, [at[0] + Math.cos(ang) * len, at[1] + Math.sin(ang) * len], { len: 2 * u, amp: 0.6 * u, phase: t * 9 + i });
    const q = K.drawOn(t, t0 + dur * f * 0.75, 0.4);
    K.stroke(c, ctrl, { w: w.thin * 0.85, color: STYLE.blue, p: q, key: 'fk' + i, t, boil: w.boil * 0.4, taper: [0.1, 0.15] });
    K.arrowHead(c, ctrl, { w: w.thin * 0.8, size: 1.2 * u, color: STYLE.blue, p: q, key: 'fkah' + i, t, boil: w.boil * 0.3 });
  });
  word(c, 'red', { x: L.sx(0.03), y: L.sy(0.4), px: 24 * u, t, t0: T.word4, key: 'w4' });
}

// ---------- preload and the film ----------
window.preload = async L => {
  await document.fonts.load(`80px ${STYLE.hand}`);
  K.paperCanvas(L.W, L.H, { color: STYLE.paper });
};

const page = (g, L) => K.paper(g, { W: L.W, H: L.H, color: STYLE.paper });
scene((t, L) => {
  const c = L.ctx, tq = K.twos(t);
  if (tq < T.s2) { page(c, L); shot1(c, tq, L); }
  else if (tq < T.s3) {
    page(c, L); shot2(c, tq, L);
    if (tq >= T.erase) K.erase(c, FX.bez(0.3, 0, 0.6, 1)(clamp((tq - T.erase) / (T.s3 - T.erase - 0.08))), { W: L.W, H: L.H, paper: K.paperCanvas(L.W, L.H, { color: STYLE.paper }), color: STYLE.ink, fill: STYLE.paper });
  }
  else if (tq < T.turn) { page(c, L); shot3(c, tq, L); }
  else if (tq < T.turnEnd) {
    const A = K.layer('A', L.W, L.H, g => { page(g, L); shot3(g, tq, L); });
    const Bc = K.layer('B', L.W, L.H, g => { page(g, L); shot4(g, tq, L); });
    K.pageTurn(c, K.inkEase(clamp((tq - T.turn) / (T.turnEnd - T.turn))), A, Bc, { W: L.W, H: L.H, back: STYLE.back });
  }
  else { page(c, L); shot4(c, tq, L); }
});

// readable words, for qc's read-time and safe-area checks
texts((t, L) => {
  const u = L.u, out = [], tq = K.twos(t);
  const box = (text, x, y, px, t0, until) => { if (tq >= t0 + 0.1 * text.length + 0.25 && tq < until) out.push({ text, kind: 'label', ...K.word({ save() {}, restore() {} }, text, { font: STYLE.hand, x, y, px, t: -1, t0: 0 }) }); };
  box('sunlight', L.sx(0.02), L.sy(0.86), 17 * u, T.word1, T.zoom);
  box('scatter', L.sx(0.02), L.safe.t + 13 * u, 16 * u, T.word2, T.erase);
  box('blue', L.sx(0.03), L.sy(0.4), 24 * u, T.word3, T.turn);
  box('red', L.sx(0.03), L.sy(0.4), 24 * u, T.word4, T.end);
  return out;
});
