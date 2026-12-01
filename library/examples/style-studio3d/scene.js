// scene.js: STYLE-STUDIO3D. RISTO A-23, a scuffed digital watch lit like a flagship. Pure function of t.
// The 3D is baked by $SKILL/scripts/blender/studio_shots.py (shots.json); this file composites the shots and draws
// the 2D layer (callouts on projected 3D points, the backlight bloom, the lit name, the grade).
const S3 = STYLES.studio3d;

// ---------- 1. STYLE (style_guide.md) ----------
const STYLE = {
  void: '#050506', steel: '#D9DDE2', mute: '#6B717A', el: '#5FE3CF', gold: '#C9A15E', black: '#2A2C30', silver: '#B9BEC5',
  name: '"GroteskMince", "Helvetica Neue", sans-serif', body: '"GroteskReg", "Helvetica Neue", sans-serif', mono: '"Disket", monospace',
};
const S = STYLE;

// ---------- 2. T on the measured grid (112.8 BPM, the drop on beat 4) ----------
const G = B.measured(BEATS);
const T = {
  reveal: 0, drop: G.at(4), macro: G.at(6), rack: G.at(6) + 1.0, light: G.at(10), snap: G.at(12),
  colour: G.at(15), gold: G.at(17), black: G.at(19), lockup: G.at(20), end: VIDEO.duration,
};
T.name = T.lockup + 0.2; T.sub = T.lockup + 1.5;
const SHOTS = [['reveal', 'dark open + sweep'], ['macro', 'macro steel'], ['light', 'crystal + backlight'], ['colour', 'colourways'], ['lockup', 'name']];
for (const [k, label] of SHOTS) shot(T[k], label);
for (const [k] of SHOTS) S3.add(k, { dir: 'blender/' + k, fps: 30 });

// ---------- 3. cues ----------
cue(0.02, 'whoosh', { vol: 0.18, pitch: 0.6 });
cue(T.drop, 'riser', { dur: 1.1, vol: 0.35 });
cue(T.drop, 'hit', { vol: 0.5, pitch: 0.8 });
cue(T.macro + 0.25, 'tick', { vol: 0.35, pitch: 0.9 });
cue(T.rack, 'swoosh', { vol: 0.15, pitch: 0.7 });
cue(T.light + 0.05, 'whoosh', { vol: 0.25, pitch: 0.8 });
cue(T.snap, 'click', { vol: 0.55, pitch: 0.8 });
cue(T.snap + 0.02, 'tick', { vol: 0.5, pitch: 2.0 }); cue(T.snap + 0.14, 'tick', { vol: 0.45, pitch: 2.0 });   // the pip-pip
cue(T.gold, 'pop', { vol: 0.35, pitch: 0.85 }); cue(T.black, 'pop', { vol: 0.35, pitch: 0.7 });
cue(T.lockup, 'thud', { vol: 0.45, pitch: 0.7 });
cue(T.macro, 'hit', { vol: 0.3, pitch: 0.7 }); cue(T.light, 'thud', { vol: 0.35, pitch: 0.9 }); cue(T.colour, 'hit', { vol: 0.3, pitch: 0.75 });
cue(T.drop - 0.55, 'swoosh', { vol: 0.2, pitch: 0.6 }); cue(T.name + 0.3, 'swoosh', { vol: 0.2, pitch: 0.7 });
cue(G.at(8), 'tick', { vol: 0.25, pitch: 1.4 }); cue(G.at(13), 'tick', { vol: 0.25, pitch: 1.6 }); cue(G.at(22), 'tick', { vol: 0.2, pitch: 1.5 });
cue(T.name + 0.9, 'tick', { vol: 0.35, pitch: 2.0 }); cue(T.name + 1.02, 'tick', { vol: 0.3, pitch: 2.0 });

const font = (fam, px) => `${Math.round(px)}px ${fam}`;
const active = t => { let a = SHOTS[0][0]; for (const [k] of SHOTS) if (t >= T[k]) a = k; return a; };

window.preload = async () => {
  for (const f of [S.name, S.body, S.mono]) await document.fonts.load(`60px ${f}`);
};

// ---------- 4. per-shot overlays ----------
function macroOver(c, t, L, v) {
  const tl = t - T.macro, p = S3.point('macro', 'link', tl, v);
  return S3.callout(c, t, { p, t0: T.macro + 0.25, t1: T.light - 0.3, label: '316L STEEL', sub: 'brushed links', side: 1, run: 22, rise: 50,
    u: L.u, font: font(S.mono, 2.7 * L.u), subFont: font(S.body, 2.4 * L.u), color: S.steel, accent: S.el });
}
function lightOver(c, t, L, v) {
  const tl = t - T.light, p = S3.point('light', 'lcd', tl, v), lvl = t < T.snap ? 0 : Math.min(1, (t - T.snap) * 15);
  S3.bloom(c, p, { r: 34 * L.u, color: S.el, amount: 0.38 * lvl });
  return null;   // no label here: the product fills the frame and type never sits on it; the glow is the claim
}
function colourOver(c, t, L) {
  return S3.swatches(c, t, { x: L.W / 2, y: L.safe.b - 13 * L.u, u: L.u, t0: T.colour + 0.1,
    items: [{ name: 'STEEL', color: S.silver }, { name: 'GOLD', color: S.gold }, { name: 'BLACK', color: S.black }],
    keys: [[T.colour, 0], [T.gold, 1], [T.black, 2]], font: font(S.mono, 2.4 * L.u), color: S.steel, accent: S.el });
}
function lockupOver(c, t, L) {
  const u = L.u, y = L.safe.t + 13 * u, size = 17 * u;
  const band = S3.sweepBand(t, T.name, 1.1), lit = M.clamp((t - T.name - 0.8) / 0.5, 0, 1);
  if (t < T.name) return [];
  const lk = S3.lockup(c, t, { text: 'RISTO', x: L.W / 2, y, size, font: S.name.replace(/^/, '{}px '), color: '#EEF0F2', dim: '#1A1C20', t0: T.name, band, lit, settle: 3.2 });
  const out = [{ text: 'RISTO', x: L.W / 2 - lk.w / 2, y: y - size * 0.75, w: lk.w, h: size * 0.75, kind: 'title' }];
  if (t >= T.sub) {
    const k = M.spring(t - T.sub, M.S.base), sub = 'A-23  ELECTROLUMINESCENT';
    c.save(); c.font = font(S.mono, 2.9 * u); c.textAlign = 'center'; c.fillStyle = '#9AA0A8'; c.letterSpacing = `${0.35 * u}px`;
    const w = c.measureText(sub).width; c.beginPath(); c.rect(L.W / 2 - w / 2 - u, y + 4 * u, (w + 2 * u) * k, 6 * u); c.clip();
    c.fillText(sub, L.W / 2, y + 8.5 * u); c.restore();
    c.save(); c.fillStyle = S.el; c.globalAlpha = k; c.beginPath(); c.arc(L.W / 2, y + 12.5 * u, 0.5 * u, 0, Math.PI * 2); c.fill(); c.restore();
    if (k > 0.9) out.push({ text: sub, x: L.W / 2 - w / 2, y: y + 5.5 * u, w, h: 3 * u, kind: 'label' });
  }
  return out;
}

// ---------- 5. the frame ----------
scene(async (t, L) => {
  const c = L.ctx, sh = active(t), tl = t - T[sh], v = S3.view(L, { tl });
  c.fillStyle = S.void; c.fillRect(0, 0, L.W, L.H);
  await S3.draw(c, sh, tl, L, v);
  S3.leak(c, L, t, { color: '#8fa9c9', amount: sh === 'reveal' ? 0.05 : 0.09, x: 0.98, y: 0.18, r: 0.55 });
  S3.grade(c, L, { vignette: 0.6, tint: '#1b2a33', tintAmt: 0.08 });
  if (sh === 'macro') macroOver(c, t, L, v);
  if (sh === 'light') lightOver(c, t, L, v);
  if (sh === 'colour') colourOver(c, t, L);
  if (sh === 'lockup') lockupOver(c, t, L);
});

texts((t, L) => {
  const sh = active(t), u = L.u;
  if (sh === 'macro' && t > T.macro + 0.6 && t < T.light - 0.3) return [{ text: '316L STEEL', kind: 'label', x: L.W * 0.5, y: L.H * 0.4, w: 30 * u, h: 7 * u }];
  if (sh === 'colour' && t > T.colour + 0.5) return [{ text: t < T.gold ? 'STEEL' : t < T.black ? 'GOLD' : 'BLACK', kind: 'label', x: L.W / 2 - 8 * u, y: L.safe.b - 9 * u, w: 16 * u, h: 5 * u }];
  if (sh === 'lockup' && t > T.name + 0.6) return [{ text: 'RISTO', kind: 'title', x: L.W / 2 - 35 * u, y: L.safe.t, w: 70 * u, h: 14 * u }];
  return [];
});
