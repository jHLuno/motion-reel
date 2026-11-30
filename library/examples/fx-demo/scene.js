// fx-demo: every effect in lib/fx.js and lib/footage.js, one labelled shot each, 22 s at 120 BPM, 1920x1080.
// Footage is generated (owned): see footage/ and references/fx.md for the ffmpeg lines.
//   mandelbrot -> footage/fractal (copper duotone), life -> footage/life

const STYLE = {
  bg: '#0b0b0f', panel: '#16161c', line: 'rgba(255,255,255,0.08)',
  ink: '#f3f1ea', dim: '#8a8794', accent: '#ff5a1f', warm: '#ffb38a', cool: '#6d5dfc',
  font: 'SFD, "SF Pro Display", "Helvetica Neue", sans-serif',
  mono: '"SF Mono", Menlo, monospace',
};

const G = B.grid({ bpm: VIDEO.bpm, duration: VIDEO.duration });
const T = {
  open: 0, particles: G.at(4), morph: G.at(8), goo: G.at(11), glass: G.at(14), ui: G.at(18), number: G.at(22),
  grid: G.at(25), carousel: G.at(28), footage: G.at(32), boil: G.at(35), light: G.at(38), end: G.at(41),
};
T.flood = T.glass - 0.42;               // flood starts under the goo shot; swaps to glass at full cover
T.freeze = T.carousel + 1.3;

const SHOTS = [
  ['open', '01', 'aurora · lightReveal', 'FX.aurora(c, t, {colors})  FX.lightReveal(c, t, {t0, draw})'],
  ['particles', '02', 'textToParticles', 'FX.textToParticles(c, t, {text, t0, n: 6000})'],
  ['morph', '03', 'resample morph', 'FX.morph(a, b, p, 240)'],
  ['goo', '04', 'goo · floodContract', 'FX.goo(c, draw, {blur: 18})  FX.floodContract(c, t, {at, to})'],
  ['glass', '05', 'liquidGlass', 'FX.liquidGlass(c, {x, y, w, h, r})'],
  ['ui', '06', 'cursor · drag · toast · hitPulse', 'FX.cursor  FX.drag  FX.toast  FX.hitPulse'],
  ['number', '07', 'scrambleNumber · lightLayer', 'FX.scrambleNumber(t, {t0, text})  FX.lightLayer(c, draw)'],
  ['grid', '08', 'snapGrid', 'FX.snapGrid(c, t, {t0, cols, rows, draw})'],
  ['carousel', '09', 'carousel · freeze', 'FX.carousel(c, t, {angle, draw})  FX.freeze  FX.freezeFrame'],
  ['footage', '10', 'Footage', 'await Footage.draw(c, name, t, rect)'],
  ['boil', '11', 'boil · glitch', 'FX.boil(key, t, 12)  FX.glitch(c, t, {amount})'],
  ['light', '12', 'lightLayer · occluder', 'FX.lightLayer(c, g => ...)'],
  ['end', '', '', ''],
];
SHOTS.forEach(([k, , name]) => shot(T[k], name || 'end'));

Footage.add('fractal', { dir: 'footage/fractal', fps: 30, count: 60 });
Footage.add('life', { dir: 'footage/life', fps: 30, count: 60 });

const F = (w, px) => `${w} ${px}px ${STYLE.font}`;
const bg = (c, L, col = STYLE.bg) => { c.fillStyle = col; c.fillRect(0, 0, L.W, L.H); };

// ---- chrome: shot label bottom-left, mark top-right ----
function label(c, L, t, i) {
  const [k, num, name, sig] = SHOTS[i]; if (!num) return;
  const lt = t - T[k], p = M.spring(lt - 0.08, M.S.snappy), u = L.u, x = L.safe.l, y = L.safe.b;
  c.save(); c.globalAlpha = M.clamp(p * 2); c.translate(0, (1 - p) * u * 1.2);
  c.textBaseline = 'alphabetic';
  c.font = `500 ${u * 1.5}px ${STYLE.mono}`; c.fillStyle = STYLE.accent; c.fillText(num, x, y - u * 3.2);
  c.font = F(600, u * 2.6); c.fillStyle = STYLE.ink; c.fillText(name, x + u * 3.2, y - u * 3.2);
  c.font = `400 ${u * 1.35}px ${STYLE.mono}`; c.fillStyle = STYLE.dim; c.fillText(sig, x + u * 3.2, y - u * 0.6);
  c.restore();
  if (t >= T.freeze && t < T.freeze + 0.6) return;   // the freeze HUD owns the top corners
  c.save(); c.font = `500 ${u * 1.35}px ${STYLE.mono}`; c.fillStyle = STYLE.dim; c.textAlign = 'right';
  c.fillText(`fx.js  ${t.toFixed(2).padStart(5, '0')}`, L.safe.r, L.safe.t + u * 1.2); c.restore();
}

// ---- 01 aurora + light reveal, closes on an iris ----
function shotOpen(c, L, t) {
  FX.aurora(c, t + 4, { colors: ['#3b1f8f', STYLE.accent, '#b0306a', '#1d3f9e'], base: STYLE.bg, alpha: 0.75, amp: 1.2 });
  const px = L.u * 30, cx = L.W / 2, cy = L.H * 0.46;
  const word = ctx => { ctx.font = F(800, px); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.letterSpacing = `${-px * 0.04}px`; ctx.fillStyle = STYLE.ink; ctx.fillText('fx.js', cx, cy); };
  FX.lightReveal(c, t, { t0: 0.15, dur: 1.2, x: cx - px * 1.3, y: cy - px * 0.5, w: px * 2.6, h: px, draw: word, dim: 0.14, band: 0.16, glint: 0.9 });
  c.save(); c.font = F(400, L.u * 2.6); c.textAlign = 'center'; c.fillStyle = STYLE.ink;
  c.globalAlpha = M.clamp((t - 0.9) * 3) * 0.75; c.fillText('effects for motion-reel, pure functions of t', cx, cy + px * 0.62 + (1 - M.spring(t - 0.9, M.S.base)) * L.u * 2); c.restore();
  // iris closes onto the dot of "fx.js" on beat 4
  FX.iris(c, { x: cx, y: cy, amount: FX.ease.in(M.clamp((t - (T.particles - 0.38)) / 0.38)), color: '#121216' });
}

// ---- 02 text to particles ----
function shotParticles(c, L, t) {
  bg(c, L);
  const lt = t - T.particles, px = L.fit('PARTICLES', F(800, '{}'), L.safe.w * 0.86, L.u * 26);
  FX.textToParticles(c, t, { text: 'PARTICLES', font: F(800, '{}'), px, x: L.W / 2, y: L.H * 0.47, t0: T.particles + 0.02, t1: T.morph - 0.3, n: 7000, preset: { duration: 0.75, bounce: 0.05 },
    colors: [STYLE.ink, STYLE.ink, STYLE.ink, STYLE.warm, STYLE.accent], spread: 0.4, swirl: 1.1, seed: 'p1' });
  FX.iris(c, { x: L.W / 2, y: L.H * 0.46, amount: 1 - FX.ease.out(M.clamp(lt / 0.45)), color: '#121216' });
}

// ---- 03 resample morph: circle > star > hexagon > pill, one spring per change (track-style sum) ----
function morphShapes(L) {
  const cx = L.W / 2, cy = L.H * 0.47, R = L.H * 0.22;
  return FX.memo(`morph:${L.W}x${L.H}`, () => {
    const raw = [FX.shape.circle(cx, cy, R), FX.shape.star(cx, cy, R * 1.08, R * 0.48, 5), FX.shape.ngon(cx, cy, R * 1.02, 6, Math.PI / 6), FX.shape.roundRect(cx, cy, R * 2.6, R * 1.1, R * 0.55)];
    const out = [FX.resample(raw[0], 240)]; for (let i = 1; i < raw.length; i++) out.push(FX.morph(out[i - 1], raw[i], 1, 240)); return out;
  });
}
const MORPH_T = () => [T.morph, T.morph + 0.25, T.morph + 0.75, T.morph + 1.2];
function morphPts(L, t) {
  const S = morphShapes(L), ks = MORPH_T(), pre = { duration: 0.5, bounce: 0.14 };
  return S[0].map((p, i) => { let x = p[0], y = p[1]; for (let k = 1; k < S.length; k++) { const s = M.spring(t - ks[k], pre); x += (S[k][i][0] - S[k - 1][i][0]) * s; y += (S[k][i][1] - S[k - 1][i][1]) * s; } return [x, y]; });
}
function shotMorph(c, L, t) {
  bg(c, L);
  const S = morphShapes(L), ks = MORPH_T();
  c.save(); c.strokeStyle = 'rgba(255,255,255,0.10)'; c.lineWidth = 1.5; c.setLineDash([L.u * 0.4, L.u * 0.6]);
  ks.forEach((kt, k) => { if (k && t > kt) { FX.poly(c, S[k - 1]); c.stroke(); } }); c.restore();
  const pts = morphPts(L, t);
  c.fillStyle = STYLE.accent; FX.poly(c, pts); c.fill();
  c.fillStyle = STYLE.ink; pts.forEach(([x, y], i) => { if (i % 4 === 0) c.fillRect(x - 1.5, y - 1.5, 3, 3); });
  c.fillStyle = STYLE.ink; c.beginPath(); c.arc(pts[0][0], pts[0][1], L.u * 0.55, 0, Math.PI * 2); c.fill();   // the start index
  c.font = `400 ${L.u * 1.4}px ${STYLE.mono}`; c.fillStyle = STYLE.dim; c.fillText('i = 0', pts[0][0] + L.u, pts[0][1] - L.u);
}

// ---- 04 goo, ends in a flood ----
function shotGoo(c, L, t) {
  bg(c, L);
  const lt = t - T.goo, cx = L.W / 2, cy = L.H * 0.47, R = L.H * 0.22, end = morphShapes(L)[3];
  FX.goo(c, g => {
    g.fillStyle = STYLE.accent; FX.poly(g, end); g.fill();
    for (let i = 0; i < 4; i++) {
      const a = lt * (1.3 + i * 0.25) + i * Math.PI / 2, d = R * (1.75 + 0.55 * Math.sin(lt * 2.4 + i * 1.7)) * M.spring(lt - i * 0.06, M.S.playful);
      g.beginPath(); g.arc(cx + Math.cos(a) * d * 1.25, cy + Math.sin(a) * d * 0.8, R * (0.32 - i * 0.04), 0, Math.PI * 2); g.fill();
    }
  }, { blur: 18 });
  const f = FX.floodContract(c, t, { at: T.flood, x: cx, y: cy, r: R * 0.55, color: STYLE.accent, grow: 0.3, hold: 0.12, to: glassDisc(L) });
  return f;
}
const glassDisc = L => ({ x: L.W * 0.66, y: L.H * 0.47, w: L.H * 0.36, h: L.H * 0.36, r: L.H * 0.18 });

// ---- 05 liquid glass over type, grid and the disc the flood landed as ----
function glassBackdrop(c, L, t) {
  bg(c, L);
  const u = L.u, lt = t - T.glass;
  c.save(); c.strokeStyle = 'rgba(255,255,255,0.07)'; c.lineWidth = 1;
  for (let x = (L.W / 2) % (u * 6); x < L.W; x += u * 6) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, L.H); c.stroke(); }
  for (let y = (L.H / 2) % (u * 6); y < L.H; y += u * 6) { c.beginPath(); c.moveTo(0, y); c.lineTo(L.W, y); c.stroke(); }
  c.restore();
  const d = glassDisc(L); c.fillStyle = STYLE.accent; c.beginPath(); c.arc(d.x, d.y, d.r, 0, Math.PI * 2); c.fill();
  c.save(); c.font = F(800, u * 17); c.textBaseline = 'middle'; c.letterSpacing = `${-u * 0.5}px`; c.fillStyle = STYLE.ink;
  const drift = lt * u * 2.2;
  c.fillText('LIQUID GLASS LIQUID', -u * 6 - drift, L.H * 0.3);
  c.fillStyle = 'rgba(243,241,234,0.0)'; c.strokeStyle = STYLE.ink; c.lineWidth = 2;
  c.strokeText('GLASS LIQUID GLASS', -u * 30 + drift, L.H * 0.66);
  c.restore();
  c.fillStyle = STYLE.cool; c.fillRect(L.W * 0.12, L.H * 0.5 - u * 0.5, L.W * 0.3, u);
}
function shotGlass(c, L, t) {
  glassBackdrop(c, L, t);
  // the flood contracts into the disc: it is part of the backdrop, so the glass refracts it too
  if (t < T.glass + 2) FX.floodContract(c, t, { at: T.flood, x: L.W / 2, y: L.H * 0.47, r: L.H * 0.12, color: STYLE.accent, grow: 0.3, hold: 0.12, to: glassDisc(L) });
  const lt = t - T.glass, w = L.W * 0.4, h = L.H * 0.3;
  const x = M.track(t, [[0, L.W * 0.08], [T.glass + 0.25, L.W * 0.5, 'heavy'], [T.glass + 1.15, L.W * 0.3, 'base']]);
  const y = L.H * 0.42 - h / 2 + Math.sin(lt * 1.6) * L.u * 0.8;
  FX.liquidGlass(c, { x, y, w, h, r: h / 2 });
  const bx = M.track(t, [[0, L.W * 0.86], [T.glass + 0.5, L.W * 0.62, 'base']]), bs = L.H * 0.16;
  FX.liquidGlass(c, { x: bx, y: L.H * 0.15, w: bs, h: bs, r: bs / 2, key: 'glass2' });
}

// ---- 06 UI: cursor clicks a toggle (hitPulse + toast), then drags the card and lets go ----
const UI = L => ({ cx: L.W / 2, cy: L.H * 0.44, w: L.W * 0.4, h: L.H * 0.5 });
const CLICK = () => T.ui + 0.55, GRAB = () => T.ui + 1.05, DROP = () => T.ui + 1.5;
function uiCursorPath(L) {
  const u = UI(L), tog = [u.cx + u.w * 0.36, u.cy - u.h * 0.14], grab = [u.cx - u.w * 0.1, u.cy - u.h * 0.33];
  return [[T.ui - 1, L.W * 0.8, L.H * 0.9], [CLICK() - 0.4, ...tog], [GRAB() - 0.38, ...grab],
    [GRAB() + 0.05, grab[0] + L.W * 0.13, grab[1] + L.H * 0.07, 'snappy'], [GRAB() + 0.25, grab[0] + L.W * 0.17, grab[1] + L.H * 0.12, 'snappy'],
    [DROP() + 0.1, grab[0] + L.W * 0.26, grab[1] + L.H * 0.3]];
}
function shotUI(c, L, t) {
  bg(c, L);
  const U = UI(L), u = L.u, path = uiCursorPath(L), cur = tt => FX.cursorState(tt, { path, clicks: [CLICK()] });
  const [ox, oy] = FX.drag(t, { t0: GRAB(), t1: DROP(), follow: tt => { const s = cur(tt); return [s.x, s.y]; }, rest: [0, 0], preset: { duration: 0.6, bounce: 0.3 } });
  const tilt = ox / L.W * 0.25, pulse = FX.hitPulse(t, CLICK(), { tau: 0.12 });
  c.save(); c.translate(U.cx + ox, U.cy + oy); c.rotate(tilt);
  c.shadowColor = 'rgba(0,0,0,0.5)'; c.shadowBlur = u * 5; c.shadowOffsetY = u * 1.5;
  c.fillStyle = STYLE.panel; FX.rrect(c, -U.w / 2, -U.h / 2, U.w, U.h, u * 2.4); c.fill(); c.shadowColor = 'transparent';
  c.strokeStyle = M.mixColor('#2a2a33', STYLE.accent, pulse * 0.8); c.lineWidth = 1.5; c.stroke();
  c.textBaseline = 'middle'; c.font = F(600, u * 2.8); c.fillStyle = STYLE.ink; c.fillText('Render', -U.w / 2 + u * 3, -U.h / 2 + u * 4.5);
  c.fillStyle = STYLE.line; c.fillRect(-U.w / 2 + u * 3, -U.h / 2 + u * 8, U.w - u * 6, 1);
  const rows = [['Motion blur', 'toggle'], ['Shutter', '180°'], ['Sub-frames', '4']];
  rows.forEach(([a, b], i) => {
    const ry = -U.h * 0.14 + i * u * 7.5; c.font = F(400, u * 2.2); c.fillStyle = STYLE.ink; c.textAlign = 'left'; c.fillText(a, -U.w / 2 + u * 3, ry);
    if (b === 'toggle') {
      const on = M.spring(t - CLICK(), M.S.snappy), tw = u * 6.4, th = u * 3.6, tx = U.w * 0.36 - tw / 2;
      c.fillStyle = M.mixColor('#3a3a44', STYLE.accent, on); FX.rrect(c, tx, ry - th / 2, tw, th, th / 2); c.fill();
      if (pulse > 0.01) { c.save(); c.globalAlpha = pulse * 0.5; c.strokeStyle = STYLE.accent; c.lineWidth = u * 0.5 * pulse + 1; FX.rrect(c, tx - u * 0.8 * (1 - pulse * 0.4), ry - th / 2 - u * 0.8 * (1 - pulse * 0.4), tw + u * 1.6 * (1 - pulse * 0.4), th + u * 1.6 * (1 - pulse * 0.4), th); c.stroke(); c.restore(); }
      c.fillStyle = '#fff'; c.beginPath(); c.arc(tx + th / 2 + (tw - th) * on, ry, th / 2 - u * 0.35, 0, Math.PI * 2); c.fill();
    } else { c.textAlign = 'right'; c.fillStyle = STYLE.dim; c.fillText(b, U.w / 2 - u * 3, ry); }
  });
  c.restore();
  FX.toast(c, t, { t0: CLICK() + 0.05, t1: T.number - 0.4, text: 'Motion blur on', x: L.W / 2, y: L.safe.b - u * 7.5, px: u * 2.1, font: F(600, '{}'), accent: STYLE.accent });
  FX.cursor(c, t, { path, clicks: [CLICK()], holds: [[GRAB(), DROP()]], size: u * 0.16, color: '#111' });
}

// ---- 07 scramble number on a light layer ----
function shotNumber(c, L, t) {
  bg(c, L);
  const lt = t - T.number, u = L.u, text = '1,284,906', step = 0.075, t0 = T.number + 0.12, lockEnd = t0 + 6 * step;
  const pulse = FX.hitPulse(t, lockEnd, { tau: 0.15 }), px = u * 19, cy = L.H * 0.45;
  const prog = M.clamp((t - t0) / (lockEnd - t0));
  FX.lightLayer(c, g => {
    const w = L.W * 0.5 * M.spring(lt - 0.05, M.S.base), h = u * (0.5 + 0.8 * pulse);
    g.fillStyle = STYLE.accent; g.globalAlpha = 0.35 + 0.65 * prog; FX.rrect(g, L.W / 2 - w / 2, cy + px * 0.62, w, h, h / 2); g.fill();
    g.globalAlpha = 0.25 * pulse; g.fillStyle = STYLE.warm; g.beginPath(); g.ellipse(L.W / 2, cy + px * 0.65, w * 0.45, u * 3, 0, 0, Math.PI * 2); g.fill();
  }, { strength: [1, 0.9] });
  c.save(); c.translate(L.W / 2, cy); const s = 1 + 0.035 * pulse; c.scale(s, s);
  c.font = F(800, px); c.textBaseline = 'middle'; c.fillStyle = STYLE.ink;
  const str = FX.scrambleNumber(t, { t0, text, step, lead: 0.3 }), digits = [...text].map((ch, i) => i).filter(i => /\d/.test(text[i]));
  FX.drawTabular(c, str, 0, 0, { align: 'center', locked: i => { const k = digits.indexOf(i); return k < 0 || t >= t0 + k * step ? 1 : 0.45; } });
  c.restore();
  c.font = F(400, u * 2.4); c.textAlign = 'center'; c.fillStyle = STYLE.dim; c.globalAlpha = M.clamp((lt - 0.4) * 3);
  c.fillText('frames rendered, none of them twice the same way', L.W / 2, cy - px * 0.78); c.globalAlpha = 1; c.textAlign = 'left';
}

// ---- 08 snap grid ----
function shotGrid(c, L, t) {
  bg(c, L);
  const u = L.u, cols = 6, rows = 3, w = L.W * 0.62, h = L.H * 0.5, cols2 = [STYLE.accent, STYLE.panel, '#24242c', STYLE.cool, STYLE.warm, STYLE.panel];
  FX.snapGrid(c, t, { t0: T.grid + 0.25, cols, rows, x: (L.W - w) / 2, y: L.H * 0.46 - h / 2, w, h, gap: 0.018, seed: 'g', stagger: 0.035,
    draw: (g, i, cw, ch, p) => {
      const col = cols2[(i * 7) % cols2.length]; g.fillStyle = col; FX.rrect(g, -cw / 2, -ch / 2, cw, ch, u * 1.4); g.fill();
      g.strokeStyle = 'rgba(255,255,255,0.08)'; g.lineWidth = 1; g.stroke();
      g.font = `500 ${u * 1.4}px ${STYLE.mono}`; g.fillStyle = col === STYLE.warm ? '#1a1a1f' : 'rgba(243,241,234,0.7)'; g.fillText(String(i + 1).padStart(2, '0'), -cw / 2 + u * 1.2, -ch / 2 + u * 2.4);
      if (i % 5 === 2) { g.beginPath(); g.arc(cw * 0.18, ch * 0.12, Math.min(cw, ch) * 0.2, 0, Math.PI * 2); g.fillStyle = 'rgba(255,255,255,0.85)'; g.fill(); }
    } });
}

// ---- 09 carousel with floor reflection, frozen mid-turn with a spotlight ----
const CARD_COL = ['#ff5a1f', '#6d5dfc', '#f3f1ea', '#1f6f5c', '#ffb38a', '#2b2b36', '#c43d6b', '#3d7bd9'];
function shotCarousel(c, L, t0) {
  const fz = FX.freeze(t0, T.freeze, 0.6, { shift: true }), t = fz.t;
  bg(c, L);
  const fl = c.createLinearGradient(0, L.H * 0.62, 0, L.H); fl.addColorStop(0, '#111116'); fl.addColorStop(1, STYLE.bg); c.fillStyle = fl; c.fillRect(0, L.H * 0.62, L.W, L.H * 0.38);
  const step = Math.PI * 2 / 8, keys = [[0, 0.35]]; for (let k = 1; k <= 4; k++) keys.push([T.carousel + 0.05 + (k - 1) * 0.5, 0.35 - step * k, { duration: 0.6, bounce: 0.04 }]);
  const angle = M.track(t, keys) + (t - T.carousel) * 0.05;
  const cw = Math.round(L.W * 0.19), ch = Math.round(L.H * 0.42);
  FX.carousel(c, t, { cx: L.W / 2, cy: L.H * 0.42, radius: L.W * 0.27, angle, n: 8, cardW: cw, cardH: ch, f: 1700, fog: STYLE.bg, fogAmt: 0.7, reflect: 0.28, key: 'car',
    draw: (g, i, w, h) => {
      const col = CARD_COL[i], gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, col); gr.addColorStop(1, M.mixColor(col, '#000000', 0.45));
      g.fillStyle = gr; FX.rrect(g, 0, 0, w, h, w * 0.08); g.fill();
      const ink = i === 2 || i === 4 ? '#141418' : STYLE.ink;
      g.fillStyle = ink; g.font = F(800, w * 0.42); g.textBaseline = 'alphabetic'; g.fillText(String(i + 1).padStart(2, '0'), w * 0.08, h * 0.92);
      g.font = `500 ${w * 0.06}px ${STYLE.mono}`; g.globalAlpha = 0.7; g.fillText(['flood', 'iris', 'goo', 'glass', 'aurora', 'morph', 'glitch', 'boil'][i], w * 0.09, h * 0.1);
    } });
  FX.freezeFrame(c, t0, { at: T.freeze, dur: 0.6, fps: VIDEO.fps, accent: STYLE.accent });
}

// ---- 10 footage: clip wall, then the fractal takes the frame ----
async function shotFootage(c, L, t) {
  bg(c, L);
  const lt = t - T.footage, u = L.u, grow = M.spring(lt - 0.75, M.S.heavy);
  const tw = L.W * 0.36, th = tw * 9 / 16, gy = L.H * 0.46 - th / 2;
  const a = { x: L.W / 2 - tw - u * 1.5, y: gy, w: tw, h: th, r: u * 1.4 };
  const full = { x: 0, y: 0, w: L.W, h: L.H, r: 0 };
  const r = M.mix(a, full, grow);
  const slide = M.spring(lt - 0.75, M.S.base);
  await Footage.draw(c, 'life', lt, { x: L.W / 2 + u * 1.5 + slide * L.W * 0.6, y: gy, w: tw, h: th, r: u * 1.4 });
  await Footage.draw(c, 'fractal', lt, { x: r.x, y: r.y, w: r.w, h: r.h, r: r.r });
  c.font = `500 ${u * 1.4}px ${STYLE.mono}`; c.fillStyle = 'rgba(243,241,234,0.8)';
  c.fillText(`fractal  f${String(Footage.index('fractal', lt)).padStart(3, '0')}`, r.x + u * 1.4, r.y + u * 2.4);
  if (slide < 0.98) c.fillText(`life  f${String(Footage.index('life', lt)).padStart(3, '0')}`, L.W / 2 + u * 2.9 + slide * L.W * 0.6, gy + u * 2.4);
  if (grow > 0.5) { const g = c.createLinearGradient(0, L.H * 0.65, 0, L.H); g.addColorStop(0, 'rgba(11,11,15,0)'); g.addColorStop(1, 'rgba(11,11,15,0.85)'); c.fillStyle = g; c.globalAlpha = grow; c.fillRect(0, 0, L.W, L.H); c.globalAlpha = 1; }
}

// ---- 11 boil + glitch hits ----
function shotBoil(c, L, t) {
  bg(c, L);
  const u = L.u, lt = t - T.boil, word = 'BOIL', px = u * 30, cy = L.H * 0.45;
  c.font = F(800, px); c.textBaseline = 'middle';
  const widths = [...word].map(ch => c.measureText(ch).width), total = widths.reduce((a, b) => a + b, 0) + u * 2 * 3;
  let x = L.W / 2 - total / 2;
  [...word].forEach((ch, i) => {
    const r = FX.boil('letter' + i, t, 12), p = M.spring(M.stagger(t, T.boil, i, 0.06), M.S.snappy);
    c.save(); c.translate(x + widths[i] / 2 + (r() - 0.5) * u * 0.8, cy + (r() - 0.5) * u * 0.8 + (1 - p) * u * 8); c.rotate((r() - 0.5) * 0.05);
    c.globalAlpha = M.clamp(p * 3); c.fillStyle = i === 2 ? STYLE.accent : STYLE.ink; c.textAlign = 'center'; c.fillText(ch, 0, 0); c.restore();
    x += widths[i] + u * 2;
  });
  // a hand-drawn underline that boils on its own key
  const line = Array.from({ length: 40 }, (_, i) => [L.W / 2 - total / 2 + (i / 39) * total * M.clamp((lt - 0.2) * 2.5), cy + px * 0.62 + Math.sin(i * 0.7) * u * 0.6]);
  c.strokeStyle = STYLE.accent; c.lineWidth = u * 0.7; c.lineCap = 'round'; c.lineJoin = 'round'; FX.poly(c, FX.boilPts(line, 'underline', t, u * 0.35, 12), false); c.stroke();
  c.font = `500 ${u * 1.5}px ${STYLE.mono}`; c.fillStyle = STYLE.dim; c.textAlign = 'center'; c.fillText('reseeded 12× a second, one key per letter', L.W / 2, cy - px * 0.72); c.textAlign = 'left';
  const hits = [T.boil + 0.5, T.boil + 1.0, T.boil + 1.25];
  FX.glitch(c, t, { amount: FX.hitPulse(t, hits, { tau: 0.1 }), t0: T.boil, split: 10, slices: 6, seed: 'g11' });
}

// ---- 12 light layer: rays behind a word that occludes them ----
function shotLight(c, L, t) {
  bg(c, L, '#050507');
  const u = L.u, lt = t - T.light, cx = L.W / 2, cy = L.H * 0.45, on = M.spring(lt, M.S.heavy);
  FX.lightLayer(c, g => {
    for (let i = 0; i < 36; i++) {
      const a = (i / 36) * Math.PI * 2 + lt * 0.15, r0 = L.H * 0.06, r1 = L.H * (0.35 + 0.35 * M.hash(i)) * on;
      g.strokeStyle = i % 5 === 0 ? STYLE.warm : STYLE.accent; g.globalAlpha = 0.25 + 0.5 * M.hash(i + 0.5); g.lineWidth = 1 + 2 * M.hash(i + 0.3);
      g.beginPath(); g.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0); g.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1); g.stroke();
    }
    g.globalAlpha = 1; const gr = g.createRadialGradient(cx, cy, 0, cx, cy, L.H * 0.22 * on); gr.addColorStop(0, 'rgba(255,200,160,0.9)'); gr.addColorStop(1, 'rgba(255,90,31,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, L.H * 0.22 * on + 1, 0, Math.PI * 2); g.fill();
    g.font = F(800, u * 24); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#000'; g.fillText('LIGHT', cx, cy);  // occluder
  }, { strength: [1, 0.85] });
  c.font = F(800, u * 24); c.textAlign = 'center'; c.textBaseline = 'middle'; c.strokeStyle = 'rgba(255,179,138,0.35)'; c.lineWidth = 1.5; c.strokeText('LIGHT', cx, cy); c.textAlign = 'left';
}

// ---- end card: the opener's aurora returns low in the frame; the name is lit by a sweep, the count locks, and the
// API sets in as an index (number + name, masked rises by row, hairlines drawing on). No fades: everything rises or is lit.
const NAMES = ['floodContract', 'iris', 'goo', 'liquidGlass', 'aurora', 'lightLeak', 'grain', 'morph', 'textToParticles', 'lightLayer', 'lightReveal', 'glitch',
  'boil', 'hitPulse', 'cursor', 'drag', 'toast', 'scrambleNumber', 'snapGrid', 'freezeFrame', 'Footage.draw'];
function shotEnd(c, L, t) {
  const lt = t - T.end, u = L.u, x0 = L.safe.l, y0 = L.H * 0.46;
  FX.aurora(c, t + 12, { colors: ['#ff8a4c', STYLE.accent, '#6d2bd9'], base: STYLE.bg, gain: 0.9, amp: 0.8, grain: 0 });
  const veil = c.createLinearGradient(0, 0, 0, L.H); veil.addColorStop(0, 'rgba(11,11,15,0.97)'); veil.addColorStop(0.55, 'rgba(11,11,15,0.9)'); veil.addColorStop(0.85, 'rgba(11,11,15,0.3)'); veil.addColorStop(1, 'rgba(11,11,15,0)');
  c.fillStyle = veil; c.fillRect(0, 0, L.W, L.H);
  // the name, lit by a sweep
  const px = u * 10.5, word = g => { g.font = F(800, px); g.textBaseline = 'alphabetic'; g.letterSpacing = `${-px * 0.035}px`; g.fillStyle = STYLE.ink; g.fillText('window.FX', x0, y0); g.letterSpacing = '0px'; };
  FX.lightReveal(c, t, { t0: T.end + 0.02, dur: 0.75, x: x0, y: y0 - px, w: px * 5.2, h: px * 1.2, draw: word, dim: 0.08, band: 0.14, glint: 0.9 });
  // count: glyph noise locking to 21, then the line
  const rise = (txt, x, y, size, t0, col, font) => { const p = M.spring(t - t0, M.S.snappy); if (p <= 0) return; c.save(); c.beginPath(); c.rect(x - 4, y - size * 1.05, L.W, size * 1.35); c.clip();
    c.font = font; c.fillStyle = col; c.fillText(txt, x, y + (1 - p) * size * 1.2); c.restore(); };
  const cnt = FX.scrambleNumber(t, { t0: T.end + 0.25, text: String(NAMES.length), step: 0.09, seed: 'end' });
  rise(cnt, x0, y0 + u * 6.2, u * 2.6, T.end + 0.12, STYLE.accent, `600 ${u * 2.6}px ${STYLE.mono}`);
  rise('effects · pure functions of t', x0 + u * 5.2, y0 + u * 6.2, u * 2.6, T.end + 0.18, STYLE.dim, `500 ${u * 2.6}px ${STYLE.mono}`);
  // the index: 3 columns x 7 rows, rows rising in order, a hairline per column drawing down with them
  const cols = 3, rows = Math.ceil(NAMES.length / cols), cw = L.safe.w * 0.205, ix = L.safe.r - cw * cols, iy = y0 - px * 0.72 + u * 1.2, rh = u * 3.15;
  c.save(); c.strokeStyle = 'rgba(243,241,234,0.14)'; c.lineWidth = 1;
  for (let k = 0; k < cols; k++) { const p = FX.ease.out(M.clamp((lt - 0.1 - k * 0.05) / 0.7)); c.beginPath(); c.moveTo(ix + k * cw - u * 1.2, iy - u * 2.2); c.lineTo(ix + k * cw - u * 1.2, iy - u * 2.2 + rows * rh * p); c.stroke(); }
  c.restore();
  NAMES.forEach((n, i) => {
    const col = Math.floor(i / rows), row = i % rows, x = ix + col * cw, y = iy + row * rh, t0 = T.end + 0.12 + row * 0.045 + col * 0.03;
    rise(String(i + 1).padStart(2, '0'), x, y, u * 1.5, t0, STYLE.dim, `500 ${u * 1.5}px ${STYLE.mono}`);
    rise(n, x + u * 3.4, y, u * 1.5, t0 + 0.02, n === 'freezeFrame' || n === 'aurora' ? STYLE.warm : STYLE.ink, `500 ${u * 1.5}px ${STYLE.mono}`);
  });
}

const ORDER = ['open', 'particles', 'morph', 'goo', 'glass', 'ui', 'number', 'grid', 'carousel', 'footage', 'boil', 'light', 'end'];
scene(async (t, L) => {
  const c = L.ctx;
  let i = ORDER.length - 1; while (i > 0 && t < T[ORDER[i]]) i--;
  const k = ORDER[i];
  if (k === 'open') shotOpen(c, L, t);
  else if (k === 'particles') shotParticles(c, L, t);
  else if (k === 'morph') shotMorph(c, L, t);
  else if (k === 'goo') { if (t >= T.flood + 0.3) shotGlass(c, L, t); else shotGoo(c, L, t); }   // the flood swaps goo for glass at full cover
  else if (k === 'glass') shotGlass(c, L, t);
  else if (k === 'ui') shotUI(c, L, t);
  else if (k === 'number') shotNumber(c, L, t);
  else if (k === 'grid') shotGrid(c, L, t);
  else if (k === 'carousel') shotCarousel(c, L, t);
  else if (k === 'footage') await shotFootage(c, L, t);
  else if (k === 'boil') shotBoil(c, L, t);
  else if (k === 'light') shotLight(c, L, t);
  else shotEnd(c, L, t);
  FX.grain(c, t, 0.035);
  label(c, L, t, i);
});
