// scene.js: TEN SLOW YEARS, THEN VERTICAL. Style film "data": the world's installed solar capacity, 2010-2025.
// Pure function of t. One line chart; the head's live label lifts off at the music's lift and becomes the hero
// number; the scale gives up once; one comparison lands it. Look helpers: lib/styles/data.js (window.STYLES.data).
// Data: IRENA (2026) via Our World in Data, "Total solar capacity", World, GW (data-owid-solar-world.csv).

// ---------- 1. STYLE (style_guide.md) ----------
const STYLE = {
  ground: '#E9EBEE', ink: '#111317', grid: '#C6CAD1', mute: '#6A707A', data: '#2B39F0', card: '#F7F8FA',
  font: '"Geist", "Helvetica Neue", Arial, sans-serif',
};
const D = STYLES.data;
window.preload = async () => { await Promise.all([400, 600, 700, 900].map(w => document.fonts.load(`${w} 40px Geist`))); };

// ---------- 2. DATA (real; nothing below is estimated) ----------
const YEAR0 = 2010;
const GW = [41.488235, 72.6579, 102.81575, 139.68687, 178.84773, 226.5979, 298.50723, 392.3427, 487.84647, 590.1197,
  721.2222, 865.921, 1057.8683, 1423.988, 1883.1776, 2396.7092];
const ADDED_2025 = GW[15] - GW[14];                  // 513.5 GW
const TOTAL_2018 = GW[8];                            // 487.8 GW
const PER_SQ = 10;                                   // 1 square = 10 GW
const SQ_2018 = Math.round(TOTAL_2018 / PER_SQ), SQ_2025 = Math.round(ADDED_2025 / PER_SQ);   // 49, 51
const SOURCE = 'Source: IRENA (2026) via Our World in Data · Total installed solar capacity (PV + CSP), GW, world';

// ---------- 3. T: every time on the measured grid (120 BPM, lift at beat 16) ----------
const G = B.measured(BEATS);
const T = {
  draw: -0.35,              // line already leaving 2010 on frame 0
  rescale: G.at(7),         // head near the top of the 250 scale: the scale gives up
  lift: G.at(16),           // music lift: the curve goes vertical, the label lifts off
  arrive: G.at(17.6),       // head lands on 2025
  lock: G.at(18),           // hero number locks
  callout: G.at(19),        // annotation, after the value
  calloutOut: G.at(21.5),
  reframe: G.at(22),        // camera: chart up, room for the comparison
  sqA: G.at(22.5),          // 2018 squares (ink)
  sqB: G.at(23.5),          // 2025 squares (data)
  verdict: G.at(25),        // "<" lands when the last blue square does
  end: VIDEO.duration,
};
const IDX = [[T.draw, 0], [T.rescale, 5], [G.at(13), 9], [T.lift, 13], [T.arrive, 15]];   // data index the head reached
const YMAX = [[-1, 250], [T.rescale, 2500]];
const SQ_STEP = 0.015;
shot(0, 'grid + 2010'); shot(T.rescale, 'scale gives up'); shot(T.lift, 'vertical'); shot(T.lock + 0.3, 'locked');
shot(T.callout + 0.6, 'callout'); shot(T.reframe, 'reframe'); shot(T.verdict + 0.4, 'comparison');

// ---------- 4. cues ----------
const yearTimes = D.crossings(IDX, { from: 1, to: 15 });
yearTimes.forEach((tt, i) => { const yr = i + 1; cue(tt, 'tick', { vol: yr >= 11 ? 0.62 : 0.48, pitch: 0.8 + yr * 0.035 }); });
cue(T.rescale, 'thud', { vol: 0.62 });
cue(T.lift - 0.02, 'whoosh', { vol: 0.32, pitch: 1.1 });
cue(T.lock, 'hit', { vol: 0.65 });
cue(T.callout, 'click', { vol: 0.3 }); cue(T.callout + 0.2, 'pop', { vol: 0.36, pitch: 1.1 });
cue(T.sqA - 0.1, 'pop', { vol: 0.3, pitch: 0.9 }); cue(T.sqB - 0.1, 'pop', { vol: 0.32, pitch: 1.2 });
cue(T.reframe, 'swoosh', { vol: 0.26 });
for (let k = 0; k < 3; k++) cue(T.sqA + k * 0.3, 'tick', { vol: 0.2, pitch: 0.8 + k * 0.05 });
for (let k = 0; k < 3; k++) cue(T.sqB + k * 0.25, 'tick', { vol: 0.24, pitch: 1.15 + k * 0.07 });
cue(T.verdict, 'chime', { vol: 0.42 });

// ---------- helpers ----------
const { clamp, lerp } = M;
const F = (w, px) => `${w} ${px}px ${STYLE.font}`;
const valueAt = i => { const k = Math.floor(clamp(i, 0, 14.9999)), f = clamp(i, 0, 15) - k; return lerp(GW[k], GW[Math.min(15, k + 1)], f); };
function boxes(L) {
  const s = L.safe, u = L.u;
  return {
    A: { x: s.l, y: s.t + s.h * 0.17, w: s.w, h: s.h * 0.83 - 9.5 * u },
    B: { x: s.l, y: s.t + s.h * 0.235, w: s.w, h: s.h * 0.33 },
  };
}
function layout(t, L) {
  const u = L.u, s = L.safe, bx = boxes(L);
  // camera: a slow push into the crawl (bottom-left fixed), back out on the lift, then up for the comparison
  const k = 1.14, Az = { x: bx.A.x, y: bx.A.y + bx.A.h * (1 - k), w: bx.A.w * k, h: bx.A.h * k };
    const q = 0.96, Ad = { x: bx.A.x, y: bx.A.y + bx.A.h * (1 - q) * 0.5, w: bx.A.w * q, h: bx.A.h * q };   // settle after the lock
  const z0 = 1.6, A0 = { x: bx.A.x, y: bx.A.y + bx.A.h * (1 - z0), w: bx.A.w * z0, h: bx.A.h * z0 };   // open tight on 2010, pull out
  const box = D.frame(t, [[-1, A0], [-0.05, bx.A, { duration: 1.7, bounce: 0 }], [T.rescale + 0.6, Az, { duration: 3.2, bounce: 0 }], [T.lift - 0.35, bx.A, { duration: 0.7, bounce: 0 }],
    [T.lock + 0.1, Ad, { duration: 2.4, bounce: 0 }], [T.reframe, bx.B]], 'base');
  const ymax = D.domain(t, YMAX);
  const sc = D.scales(box, { x0: YEAR0, x1: YEAR0 + 15, ymax });
  const pts = GW.map((v, i) => [sc.x(YEAR0 + i), sc.y(v)]);
  return { u, s, box, ymax, sc, pts };
}

// hero number: born as the head's live label at the lift, flies (heavy) to the top-left, locks on the beat
function heroState(t, L, lab) {
  const u = L.u, s = L.safe, bx = boxes(L);
  const posA = [s.l, bx.A.y + 12.5 * u], posB = [s.l, s.t + 13.2 * u];
  const from = lab ? [lab.x + lab.w * 0.08, lab.y + lab.h * 0.82] : posA;
  const fly = M.spring(t - T.lift, M.S.heavy);
  const pos = M.track(t, [[T.lift, from], [T.lift + 0.0001, posA, 'heavy'], [T.reframe, posB, 'base']]);
  const px = M.track(t, [[T.lift, 2.4 * u], [T.lift + 0.0001, 13 * u, 'heavy'], [T.reframe, 11 * u, 'base']]);
  return { x: pos[0], y: pos[1], px, fly };
}

// ---------- the frame ----------
const headAt = (pts, i) => { const k = Math.floor(clamp(i, 0, pts.length - 1.0001)), f = i - k; return { x: lerp(pts[k][0], pts[k + 1][0], f), y: lerp(pts[k][1], pts[k + 1][1], f) }; };
function labelAtLift(L) { const g = layout(T.lift, L), i = D.along(T.lift, IDX); return labelRect(L, g, headAt(g.pts, i), i, true); }
function labelRect(L, g, hd, i, measureOnly) {
  const u = L.u, c = L.ctx;
  const o = {
    x: hd.x, y: hd.y, top: D.fmt(GW[Math.floor(i + 1e-6)]) + ' GW',   // the last real data point passed, never an interpolation
    sub: String(YEAR0 + Math.floor(i + 1e-6)),
    color: STYLE.data, mute: STYLE.mute, card: STYLE.card, font: STYLE.font, px: 2.4 * u,
    bounds: { x: g.box.x, y: g.box.y - 6 * u, w: g.box.w, h: g.box.h + 6 * u }, dx: 1.1 * u, dy: 1.1 * u,
  };
  if (measureOnly) o.measure = true;
  return D.liveLabel(c, o);
}

scene((t, L) => {
  const c = L.ctx, u = L.u, s = L.safe;
  c.fillStyle = STYLE.ground; c.fillRect(0, 0, L.W, L.H);
  const g = layout(t, L), { box, ymax, sc, pts } = g;

  // eyebrow + headline (headline leaves at the reframe: the hero takes the top)
  c.save(); c.font = F(600, 1.6 * u); c.letterSpacing = `${0.08 * 1.6 * u}px`; c.fillStyle = STYLE.mute; c.textBaseline = 'alphabetic';
  c.fillText('WORLD · INSTALLED SOLAR CAPACITY', s.l, s.t + 1.6 * u); c.restore();
  const hIn = clamp(M.spring(t + 0.25, { duration: 0.6, bounce: 0 })), hOut = clamp(M.spring(t - (T.lock + 0.05), { duration: 0.4, bounce: 0 }));
  if (hOut < 0.999) D.wipeText(c, 'How much solar has the world installed?', s.l, s.t + 6.4 * u, { p: hIn * (1 - hOut), font: F(700, 3.4 * u), color: STYLE.ink });

  // axes: gridlines at fixed values (they slide when the scale changes), years under the baseline
  const values = []; for (let v = 50; v <= 2500; v += 50) values.push(v);
  c.save(); c.beginPath(); c.rect(0, s.t + 8.2 * u, L.W, L.H); c.clip();
  const markP = clamp(M.spring(t - T.rescale, M.S.snappy)) - clamp(M.spring(t - (T.rescale + 2.0), { duration: 0.5, bounce: 0 }));
  D.axes(c, t, {
    box, ymax, t0: -0.45, values, minGap: 6.5 * u, font: STYLE.font, px: 1.9 * u, grid: STYLE.grid, ink: STYLE.ink, mute: STYLE.mute,
    lw: 0.11 * u, stagger: 0.035, maxX: s.r,
    mark: { value: 250, label: 'the old top: 250 GW', p: clamp(markP) },
    xTicks: [2010, 2015, 2020, 2025].map(v => ({ v, label: String(v) })), xs: sc.x,
  });

  // the line, the area, the head
  const i = D.along(t, IDX);
  c.save(); c.beginPath(); c.rect(box.x - 2 * u, box.y - 8 * u, Math.min(box.w, s.r - box.x) + 4 * u, box.h + 8 * u); c.clip();
  const hd = D.line(c, pts, { upto: i, color: STYLE.data, w: 0.42 * u, area: 0.1, base: box.y + box.h });
  c.restore();
  // year marks: each year the head passes leaves a small tick on the baseline (the crawl, counted)
  for (let y = 1; y <= 15; y++) { const p = M.spring(t - yearTimes[y - 1], M.S.snappy); if (p <= 0) continue;
    c.fillStyle = STYLE.data; const x = sc.x(YEAR0 + y), hh = 0.9 * u * p; c.fillRect(x - 0.1 * u, box.y + box.h - hh, 0.2 * u, hh); }
  c.restore();
  const beat = t > T.verdict ? G.pulse(t, 0.2) : 0, hb = G.pulse(t, 0.16);
  D.head(c, { x: hd.x, y: hd.y, r: 0.78 * u * (1 + 0.22 * hb), color: STYLE.data, ring: STYLE.ground, ringW: 0.32 * u });

  // live label rides the head until the lift; at the lift it becomes the hero number
  if (t < T.lift) labelRect(L, g, hd, i, false);
  else {
    const lab = labelAtLift(L), h = heroState(t, L, lab);
    const cl = D.countLock(t, { value: valueAt(i), text: D.fmt(GW[15]), lock: T.lock, step: 0.07 });
    const pulse = FX.hitPulse(t, T.lock, { tau: 0.12 }) + (t > T.lock + 0.3 ? 0.35 * G.pulse(t, 0.18) : 0);
    // knockout behind the number so gridlines never run through it
    c.save(); c.font = F(900, h.px); const hw = c.measureText('0').width * 4 + c.measureText(',').width + h.px * 0.75; c.restore();
    c.fillStyle = STYLE.ground; c.globalAlpha = clamp(h.fly * 1.5);
    const kx = Math.min(h.x, s.l) - 0.6 * u; c.fillRect(kx, h.y - h.px * 0.8, h.x - kx + hw + 0.6 * u, h.px * 0.92); c.globalAlpha = 1;
    D.bigNumber(c, cl.str, h.x, h.y, { font: STYLE.font, px: h.px, color: STYLE.data, unit: 'GW', unitColor: STYLE.data, track: -0.03, pulse });
    // caption under the number after the reframe
    const cp = clamp(M.spring(t - (T.reframe + 0.15), { duration: 0.5, bounce: 0 }));
    if (cp > 0) D.wipeText(c, 'installed worldwide by the end of 2025, 58× the 2010 level', h.x, h.y + 4.3 * u, { p: cp, font: F(400, 2.1 * u), color: STYLE.mute });
  }

  // callout: after the value has locked
  const a = [lerp(pts[14][0], pts[15][0], 0.3), lerp(pts[14][1], pts[15][1], 0.3)];
  D.callout(c, t, {
    t0: T.callout, t1: T.calloutOut, anchor: a, elbow: [a[0] - 3.5 * u, a[1] + 7 * u], end: [a[0] - 7 * u, a[1] + 7 * u],
    text: '+' + D.fmt(ADDED_2025) + ' GW in 2025 alone', font: STYLE.font, px: 2.9 * u, color: STYLE.data, ink: STYLE.ink, mute: STYLE.mute, w: 0.13 * u, ground: STYLE.ground,
  });

  // comparison: 1 square = 10 GW
  if (t > T.reframe) {
    const COLS = 12, gap = 8 * u, cell = (s.w - gap) / (2 * COLS), bw = COLS * cell, yL = box.y + box.h + 8.5 * u, yV = yL + 4.2 * u, yS = yV + 2.2 * u;
    const xA = s.l, xB = s.l + bw + gap, slots = COLS * 5;
    const lA = clamp(M.spring(t - (T.sqA - 0.1), { duration: 0.45, bounce: 0 })), lB = clamp(M.spring(t - (T.sqB - 0.1), { duration: 0.45, bounce: 0 }));
    D.wipeText(c, 'All solar on Earth, end of 2018', xA, yL, { p: lA, font: F(600, 2.2 * u), color: STYLE.ink });
    if (lA > 0) D.bigNumber(c, D.fmt(TOTAL_2018), xA, yV, { font: STYLE.font, px: 3.6 * u, weight: 700, color: STYLE.ink, unit: 'GW', unitPx: 2.2 * u, track: -0.02, pulse: 0 });
    D.wipeText(c, 'Added in 2025 alone', xB, yL, { p: lB, font: F(600, 2.2 * u), color: STYLE.data });
    if (lB > 0) D.bigNumber(c, D.fmt(ADDED_2025), xB, yV, { font: STYLE.font, px: 3.6 * u, weight: 700, color: STYLE.data, unit: 'GW', unitPx: 2.2 * u, track: -0.02, pulse: FX.hitPulse(t, T.verdict, { tau: 0.12 }) });
    D.units(c, t, { t0: T.sqA, n: SQ_2018, cols: COLS, x: xA, y: yS, cell, color: STYLE.ink, stagger: SQ_STEP, slots, slotColor: STYLE.grid, slotT0: T.sqA - 0.25 });
    const breathe = 1 + 0.012 * beat;
    c.save(); c.translate(xB + bw / 2, yS + 2.5 * cell); c.scale(breathe, breathe); c.translate(-(xB + bw / 2), -(yS + 2.5 * cell));
    D.units(c, t, { t0: T.sqB, n: SQ_2025, cols: COLS, x: xB, y: yS, cell, color: STYLE.data, stagger: SQ_STEP, slots, slotColor: STYLE.grid, slotT0: T.sqB - 0.25 });
    c.restore();
    // the verdict glyph between the blocks
    const vp = M.spring(t - T.verdict, M.S.snappy);
    if (vp > 0) {
      const cx = s.l + bw + gap / 2, cy = yS + 2.5 * cell - 0.1 * cell, k = 7 * u * vp;
      c.save(); c.fillStyle = STYLE.ink; c.font = F(400, k); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('<', cx, cy); c.restore();
    }
    const kp = clamp(M.spring(t - (T.verdict + 0.25), { duration: 0.45, bounce: 0 }));
    D.wipeText(c, '1 square = 10 GW', xB + bw - 0.18 * cell, yS + 5 * cell + 2.2 * u, { p: kp, font: F(400, 1.7 * u), color: STYLE.mute, align: 'right' });
  }

  // small print, whole film
  D.source(c, { text: SOURCE, x: s.l, y: s.b - 0.45 * u, w: s.w, font: STYLE.font, px: 1.55 * u, color: STYLE.mute });
});

texts((t, L) => {
  const u = L.u, s = L.safe, out = [{ text: SOURCE, x: s.l, y: s.b - 2.4 * u, w: s.w, h: 1.9 * u, kind: 'note' }];
  if (t < T.lock) out.push({ text: 'How much solar has the world installed?', x: s.l, y: s.t + 3.4 * u, w: 62 * u, h: 3.6 * u, kind: 'title' });
  if (t > T.lock) out.push({ text: '2,397 GW', x: s.l, y: s.t, w: 60 * u, h: 14 * u, kind: 'title' });
  if (t > T.callout + 0.4 && t < T.calloutOut) out.push({ text: '+' + D.fmt(ADDED_2025) + ' GW in 2025 alone', x: s.l + 40 * u, y: s.t + 40 * u, w: 34 * u, h: 3 * u, kind: 'label' });
  if (t > T.sqA + 0.2) out.push({ text: 'All solar on Earth, end of 2018 488 GW', x: s.l, y: s.t + 60 * u, w: 40 * u, h: 2.4 * u, kind: 'label' });
  if (t > T.sqB + 0.2) out.push({ text: 'Added in 2025 alone 513 GW', x: s.l + 47 * u, y: s.t + 60 * u, w: 40 * u, h: 2.4 * u, kind: 'label' });
  return out;
});
