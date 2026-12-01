// scene.js: STYLE-PAPER. 48 hours of one sourdough loaf at CRUMB bakehouse, as a paper-collage stop-motion.
// Pure function of t. Every pose is sampled on twos (12/s) through P.onTwos. Colours and fonts from STYLE only.
const P = STYLES.paper;

// ---------- 1. STYLE (style_guide.md) ----------
const STYLE = {
  kraft: '#BE9563', news: '#ECE4D0', ink: '#2A2521', cobalt: '#2D4E9E', crust: '#7B4A27', rim: '#F6F1E4',
  display: '"FuturaXB", "Futura", sans-serif',
  type: '"American Typewriter", "Courier New", monospace',
};
const S = STYLE;

// ---------- 2. T: every time, on the measured grid (90.3 BPM, beat 0 = film 0) ----------
const G = B.measured(BEATS);
const T = {
  s1: 0, s2: G.at(4), s3: G.at(8), s4: G.at(12), s5: G.at(15), s6: G.at(17), end: VIDEO.duration,
};
T.tear2 = T.s2 - 0.25; T.tear3 = T.s3 - 0.25; T.tear6 = T.s6 - 0.25;
T.fold1 = G.at(4.5); T.fold2 = G.at(6); T.turn = G.at(7);
T.door = T.s4 + 2 / 12; T.ear = G.at(13); T.bake1 = G.at(12.5); T.bake2 = G.at(13.5);
T.crack = T.s5 + 1 / 12;
T.name = G.at(17) + 0.05; T.addr = T.tear6; T.photo = G.at(18.5);
const CHIPS = [
  { t: -0.2, n: '00', col: S.news, ink: S.ink },
  { t: T.s2 + 0.08, n: '12', col: S.cobalt, ink: S.news },
  { t: T.s3 + 0.08, n: '24', col: S.kraft, ink: S.ink },
  { t: T.s4 + 0.5, n: '47', col: S.crust, ink: S.news },
  { t: G.at(19), n: '48', col: S.ink, ink: S.news },
];
const SHOTS = [['s1', 'starter h00'], ['s2', 'fold h12'], ['s3', 'cold proof h24'], ['s4', 'oven h47 (lift)'], ['s5', 'crackle'], ['s6', 'end: CRUMB h48']];
for (const [k, label] of SHOTS) shot(T[k], label);

// ---------- 3. cues ----------
const SFX = '<media pack>/sfx/Paper/';   // set to your pack: node scripts/assets.mjs where
const slap = SFX + 'Paper (2) Тгк @vetimd_tg.wav', rip = SFX + 'Paper (4) Тгк @vetimd_tg.wav', crumple = SFX + 'Paper (6) Тгк @vetimd_tg.wav';
CHIPS.forEach((ch, i) => cue(Math.max(0.02, ch.t + 0.22), 'thud', { file: slap, vol: i === 4 ? 0.8 : 0.55, pitch: 1.05 - i * 0.04 }));
[T.tear2, T.tear3, T.tear6].forEach((x, i) => cue(x, 'swipe', { file: rip, vol: 0.7, pitch: 1 - i * 0.05 }));
cue(T.fold1 + 0.12, 'swoosh', { vol: 0.25, pitch: 0.9 }); cue(T.fold2 + 0.12, 'swoosh', { vol: 0.25, pitch: 1.05 });
cue(T.s4, 'hit', { vol: 0.5 }); cue(T.door + 0.1, 'thud', { vol: 0.6, pitch: 0.8 });
cue(T.ear, 'pop', { vol: 0.3, pitch: 0.8 });
cue(T.crack, 'drop', { file: crumple, vol: 0.75 });
for (let i = 0; i < 5; i++) cue(T.name + i / 12 + 0.12, 'click', { vol: 0.4, pitch: 0.85 + M.hash('lt' + i) * 0.3 });
cue(T.photo + 0.2, 'thud', { file: slap, vol: 0.45, pitch: 1.2 });
cue(T.fold1 + 0.4, 'thud', { file: slap, vol: 0.4, pitch: 1.25 }); cue(T.fold2 + 0.4, 'thud', { file: slap, vol: 0.4, pitch: 1.15 });
cue(T.turn + 0.1, 'tick', { vol: 0.3 });
cue(T.bake1, 'pop', { vol: 0.3, pitch: 1.1 }); cue(T.bake2, 'pop', { vol: 0.3, pitch: 0.95 });
for (let k = 1; k < 6; k++) cue(T.s3 - 0.1 + (k / 6) * 2.3, 'tick', { vol: 0.18, pitch: 0.7 + k * 0.05 });

// ---------- helpers ----------
const font = (fam, px) => `${Math.round(px)}px ${fam}`;
// a piece re-placed on every pose (boil); id must be unique
function pc(c, t, id, o) {
  const b = P.boil(t, id, { pos: (o.u || 10) * 0.12, rot: o.boilRot ?? 0.5 });
  P.piece(c, { ...o, x: o.x + b.dx, y: o.y + b.dy, rot: (o.rot || 0) + b.dr });
}
const tornOf = (key, base, u, amp = 0.45) => P.memo('t|' + key, () => P.torn(base, { seed: key, amp: u * amp, step: u * 0.55 }));
const rimOf = (key, base, u, amp = 0.4) => P.memo('r|' + key, () => P.torn(base, { seed: key + 'r', amp: u * amp, step: u * 0.5, offset: u * 0.45 }));
const cutOf = (key, base) => P.memo('c|' + key, () => P.cut(base, { seed: key }));
function ground(c, L, color, seed) { c.fillStyle = P.pattern(c, color, { seed, size: 512 }); c.fillRect(0, 0, L.W, L.H); }
function caption(c, t, L, t0, text, seed) {
  const u = L.u, x = L.W * 0.735, y = L.safe.t + 6.5 * u, w = 39 * u, hh = 6.6 * u;
  const p = M.spring(t - t0, M.S.base), lift = 0.9 * (1 - p);
  P.strip(c, { x: x - (1 - p) * 4 * u, y: y - (1 - p) * 5 * u, w, h: hh, rot: (M.hash(seed) - 0.5) * 0.06, seed, u, color: S.news, text, font: font(S.type, 3.5 * u), ink: S.ink, chars: (t - t0 - 0.12) * 40, pad: 2.6, lift });
  P.pin(c, { x: x - w / 2 + 1.3 * u - (1 - p) * 4 * u, y: y - (1 - p) * 5 * u, r: 1.05 * u, color: seed === 'cap2' ? S.news : S.cobalt, u });
}

// ---------- preload: font + the crumb "photo" (generated; any real photo goes through P.photocopy the same way) ----------
let CRUMB_PHOTO = null;
window.preload = async L => {
  await document.fonts.load(`100px ${S.display}`);
  await document.fonts.load(`40px ${S.type}`);
  const W = 520, H = 400, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const g = cv.getContext('2d'), r = M.rng('crumb');
  g.fillStyle = '#8a8a8a'; g.fillRect(0, 0, W, H);                 // table behind the slice
  g.save(); g.beginPath(); g.ellipse(W / 2, H * 0.56, W * 0.46, H * 0.4, 0, 0, Math.PI * 2); g.fillStyle = '#2c2c2c'; g.fill();   // crust
  g.beginPath(); g.ellipse(W / 2, H * 0.57, W * 0.42, H * 0.35, 0, 0, Math.PI * 2); g.fillStyle = '#e8e8e8'; g.fill(); g.clip();  // crumb
  for (let i = 0; i < 160; i++) {                                    // alveoli: open, irregular holes with a darker wall
    const x = W * (0.12 + 0.76 * r()), y = H * (0.25 + 0.65 * r()), rr = 3 + Math.pow(r(), 2.2) * 26;
    g.fillStyle = `rgba(40,40,40,${0.35 + r() * 0.4})`; g.beginPath(); g.ellipse(x, y, rr * (1 + r() * 0.8), rr, r() * 3, 0, Math.PI * 2); g.fill();
    g.fillStyle = `rgba(120,120,120,0.5)`; g.beginPath(); g.ellipse(x + rr * 0.2, y + rr * 0.25, rr * 0.7, rr * 0.55, 0, 0, Math.PI * 2); g.fill();
  }
  g.restore();
  g.fillStyle = 'rgba(255,255,255,0.12)'; g.fillRect(0, 0, W, H * 0.2);
  CRUMB_PHOTO = P.photocopy(cv, { key: 'crumb', mode: 'halftone', cell: 9, angle: 45, ink: S.ink, paper: S.news, contrast: 1.35 });
};

// ---------- the hour chips: the relay object, never torn away ----------
function chips(c, t, L) {
  const u = L.u, ax = L.safe.l + 19 * u, ay = L.safe.t + 8.5 * u, w = 36 * u, hh = 19 * u;
  CHIPS.forEach((ch, i) => {
    if (t < ch.t && ch.t >= 0) return;
    const p = M.spring(t - ch.t, M.S.base), lift = 1.3 * (1 - p);
    const id = 'chip' + i, rot = (M.hash(id) - 0.5) * 0.16 + (1 - p) * 0.25;
    const x = ax + (M.hash(id + 'x') - 0.5) * 2.4 * u - (1 - p) * 7 * u, y = ay + (M.hash(id + 'y') - 0.5) * 2 * u - (1 - p) * 9 * u;
    const sc = 1 + 0.1 * (1 - p);
    const base = P.rect(w, hh);
    pc(c, t, id, { pts: tornOf(id, base, u), rimPts: rimOf(id, base, u), rim: S.rim, x, y, rot, sx: sc, sy: sc, color: ch.col, u, lift, inside: g => {
      g.fillStyle = ch.ink; g.font = font(S.type, 2.6 * u); g.textBaseline = 'alphabetic'; g.textAlign = 'left';
      g.fillText('hour', -w / 2 + 2.2 * u, -hh / 2 + 4.4 * u);
      g.fillText('of 48', w / 2 - 9.6 * u, hh / 2 - 2.0 * u);
      g.font = font(S.display, 15.5 * u); g.textAlign = 'left';
      g.fillText(ch.n, -w / 2 + 2.0 * u, hh / 2 - 2.2 * u);
    } });
    const tb = P.boil(t, id + 'tape', { pos: u * 0.1 });
    P.tape(c, { x: x + (M.hash(id + 'tx') - 0.5) * 8 * u + tb.dx, y: y - hh / 2 * sc + tb.dy, w: 13 * u, h: 3.6 * u, rot: rot + (M.hash(id + 'tr') - 0.5) * 0.5, seed: id + 'tape', u });
  });
}

// ---------- shot 1: starter (kraft) ----------
function s1(c, t, L) {
  const u = L.u, lt = t - T.s1, cx = L.W / 2, cy = L.H * 0.585, jw = 46 * u, jh = 64 * u;
  ground(c, L, S.kraft, 'g1');
  const lvl = 0.4 + 0.42 * M.spring(lt + 0.4, { duration: 2.6, bounce: 0 });
  pc(c, t, 'jar', { pts: cutOf('jar', P.roundRect(jw, jh, 7 * u)), x: cx, y: cy, color: S.ink, u, inside: g => {
    // the starter: newsprint, domed top that bubbles, holes punched where bubbles are
    const top = jh / 2 - lvl * jh, pts = [[-jw, jh], [-jw, top + 2 * u]];
    for (let i = 0; i <= 24; i++) { const x = -jw / 2 + (jw * i) / 24, k = Math.floor(t * 12); pts.push([x, top - 2.2 * u * Math.sin((i / 24) * Math.PI) + (M.hash('sf' + i + '|' + (k >> 1)) - 0.5) * 1.1 * u]); }
    pts.push([jw, top + 2 * u], [jw, jh]);
    P.piece(g, { pts, color: S.news, u, shadowOff: true, inside: h => {
      for (let i = 0; i < 26; i++) {
        const bx = (M.hash('bx' + i) - 0.5) * jw * 0.9, by = jh / 2 - M.hash('by' + i) * jh * 0.95;
        if (by < top + 2 * u) continue;
        const phase = Math.floor(t * 6 + M.hash('bp' + i) * 6) % 4, br = u * (0.5 + 1.6 * M.hash('br' + i)) * [0.6, 1, 1.25, 0.8][phase];
        h.fillStyle = S.ink; h.beginPath(); h.arc(bx, by, br, 0, Math.PI * 2); h.fill();
      }
    } });
  } });
  // glass glint, the rubber band at the level it was fed to, the lid
  pc(c, t, 'glint', { pts: cutOf('glint', P.rect(1.6 * u, 34 * u)), x: cx - jw * 0.36, y: cy - jh * 0.12, rot: 0.02, color: S.news, u });
  pc(c, t, 'band', { pts: cutOf('band', P.rect(jw + 2.2 * u, 2.4 * u)), x: cx, y: cy + jh / 2 - 0.42 * jh, rot: -0.03, color: S.cobalt, u });
  pc(c, t, 'lid', { pts: cutOf('lid', P.roundRect(jw * 0.86, 7 * u, 1.5 * u)), x: cx + 0.5 * u, y: cy - jh / 2 - 3.2 * u, rot: 0.025, color: S.cobalt, u });
  // label taped on the jar
  const lb = P.rect(20 * u, 7 * u);
  pc(c, t, 'jlabel', { pts: tornOf('jlabel', lb, u, 0.35), rimPts: rimOf('jlabel', lb, u, 0.3), rim: S.rim, x: cx + 8 * u, y: cy + jh * 0.31, rot: -0.05, color: S.kraft, u, inside: g => {
    g.fillStyle = S.ink; g.font = font(S.type, 3.3 * u); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('levain', 0, 0.2 * u);
  } });
  P.tape(c, { x: cx + 8 * u - 9 * u, y: cy + jh * 0.31 - 2 * u, w: 7 * u, h: 3 * u, rot: -0.7, seed: 'jtape', u });
  caption(c, t, L, -0.75, 'starter fed 1:1:1', 'cap1');
}

// ---------- shot 2: stretch and fold (cobalt) ----------
function s2(c, t, L) {
  const u = L.u, cx = L.W / 2, cy = L.H * 0.6;
  ground(c, L, S.cobalt, 'g2');
  const bw = 80 * u, bh = 62 * u;
  pc(c, t, 'board', { pts: cutOf('board', P.roundRect(bw, bh, 3 * u)), x: cx, y: cy, rot: -0.03, color: S.kraft, u, inside: g => {
    g.strokeStyle = 'rgba(60,35,15,0.25)'; g.lineWidth = 0.35 * u;
    for (let i = 0; i < 9; i++) { const y = -bh / 2 + bh * (i + 0.5) / 9 + (M.hash('bg' + i) - 0.5) * 3 * u; g.beginPath(); g.moveTo(-bw / 2, y); g.bezierCurveTo(-bw / 6, y + 1.2 * u, bw / 6, y - 1.4 * u, bw / 2, y + 0.4 * u); g.stroke(); }
  } });
  // flour dust on the board: torn newsprint crumbs
  for (let i = 0; i < 14; i++) {
    const a = M.hash('fl' + i) * Math.PI * 2, rr = (0.33 + 0.12 * M.hash('fr' + i)) * bw;
    pc(c, t, 'fl' + i, { pts: tornOf('fl' + i, P.ellipse(u * (0.6 + M.hash('fs' + i)), u * (0.5 + 0.6 * M.hash('ft' + i)), 10), u, 0.25), x: cx + Math.cos(a) * rr, y: cy + Math.sin(a) * rr * 0.7, color: S.news, u, boilRot: 2 });
  }
  // the dough, in thirds: middle stays, top flap folds down, bottom flap folds up, then a quarter turn
  const dw = 52 * u, dh = 45 * u, h1 = -dh / 6, h2 = dh / 6;
  const outline = tornOf('dough', P.roundRect(dw, dh, 9 * u, 8), u, 0.6), rimO = rimOf('dough', P.roundRect(dw, dh, 9 * u, 8), u, 0.5);
  const clampY = (pts, a, b, o) => pts.map(([x, y]) => [x, Math.min(b, Math.max(a, y)) - o]);
  const sy1 = M.track(t, [[0, 1], [T.fold1, 1.2, 'snappy'], [T.fold1 + 0.25, -1, 'base']]);
  const sy2 = M.track(t, [[0, 1], [T.fold2, 1.2, 'snappy'], [T.fold2 + 0.25, -1, 'base']]);
  const turn = M.to(t, T.turn, 0, Math.PI / 2, 'base');
  const b = P.boil(t, 'dough', { pos: u * 0.12 });
  c.save(); c.translate(cx + b.dx, cy + b.dy); c.rotate(-0.05 + turn + b.dr);
  P.piece(c, { pts: clampY(outline, h1, h2, 0), rimPts: clampY(rimO, h1, h2, 0), rim: S.rim, color: S.news, u });
  const flap = (sy, a, b2, hinge, id) => {
    const lift = M.clamp(1 - Math.abs(sy)) * 1.1 + Math.max(0, sy - 1) * 2;
    c.save(); c.translate(0, hinge); c.scale(1, sy);
    P.piece(c, { pts: clampY(outline, a, b2, hinge), rimPts: clampY(rimO, a, b2, hinge), rim: S.rim, color: S.news, u, lift, shade: sy < 0 ? 1 : 0 });
    c.restore();
  };
  flap(sy1, -dh, h1, h1, 'f1');
  flap(sy2, h2, dh, h2, 'f2');
  c.restore();
  caption(c, t, L, T.tear2 - 0.4, 'fold, x4', 'cap2');
}

// ---------- shot 3: cold proof overnight (ink) ----------
function s3(c, t, L) {
  const u = L.u, lt = t - T.s3, cx = L.W / 2, cy = L.H * 0.66;
  ground(c, L, S.ink, 'g3');
  // night: torn newsprint stars, a crescent moon stepping across on threes
  for (let i = 0; i < 9; i++) {
    const sx = L.W * (0.08 + 0.84 * M.hash('st' + i)), sy = L.H * (0.3 + 0.17 * M.hash('sy' + i));
    pc(c, t, 'st' + i, { pts: tornOf('st' + i, P.ellipse(u * 0.7, u * 0.7, 8), u, 0.3), x: sx, y: sy, color: S.news, u, boilRot: 3 });
  }
  const mp = M.clamp(P.onTwos(t - T.s3 + 0.25, 8) / 2.9);
  const mx = M.lerp(L.W * 0.86, L.W * 0.2, mp), my = L.H * 0.4 - Math.sin(mp * Math.PI) * L.H * 0.06;
  pc(c, t, 'moon', { pts: tornOf('moon', P.ellipse(7 * u, 7 * u, 40), u, 0.35), rimPts: rimOf('moon', P.ellipse(7 * u, 7 * u, 40), u, 0.3), rim: S.rim, x: mx, y: my, color: S.news, u, inside: g => {
    g.fillStyle = P.pattern(g, S.ink, { seed: 'g3', size: 512 }); g.beginPath(); g.arc(3.6 * u, -2.4 * u, 6.6 * u, 0, Math.PI * 2); g.fill();
  } });
  // the dough round rises in 6 replacement steps (a new cut piece each time)
  const k = Math.min(5, Math.floor(M.clamp((lt + 0.1) / 2.3) * 6)), grow = 0.42 + 0.17 * k;
  const bw = 62 * u, rimY = cy - 4 * u;
  pc(c, t, 'dome' + k, { pts: tornOf('dome' + k, P.blob(27 * u, 15 * u * grow, { seed: 'dome' + k, wob: 0.04 }), u, 0.4), rimPts: rimOf('dome' + k, P.blob(27 * u, 15 * u * grow, { seed: 'dome' + k, wob: 0.04 }), u, 0.35), rim: S.rim, x: cx, y: rimY + 2 * u, color: S.news, u, inside: g => {
    g.fillStyle = 'rgba(150,120,80,0.35)';                 // flour rings printed by the basket
    for (let i = 1; i < 4; i++) { g.fillRect(-27 * u, -15 * u * grow * (i / 4), 54 * u, 0.4 * u); }
  } });
  // the banneton: kraft bowl with cane rings, a rim band on top
  const bowl = [[-bw / 2, 0], [bw / 2, 0], [bw * 0.4, 20 * u], [bw * 0.3, 25 * u], [-bw * 0.3, 25 * u], [-bw * 0.4, 20 * u]];
  pc(c, t, 'bowl', { pts: cutOf('bowl', bowl), x: cx, y: rimY, color: S.kraft, u, inside: g => {
    g.strokeStyle = 'rgba(60,35,15,0.45)'; g.lineWidth = 0.4 * u;
    for (let i = 1; i < 7; i++) { const y = i * 3.6 * u; g.beginPath(); g.moveTo(-bw / 2, y); g.quadraticCurveTo(0, y + 2 * u, bw / 2, y); g.stroke(); }
  } });
  pc(c, t, 'brim', { pts: cutOf('brim', P.rect(bw + 3 * u, 3.4 * u)), x: cx, y: rimY + 0.6 * u, rot: 0.01, color: S.kraft, u });
  caption(c, t, L, T.tear3 - 0.4, 'proof, 4 °C', 'cap3');
}

// ---------- shot 4: oven (crust), the lift ----------
function loaf(c, t, L, { x, y, rx, ry, color, ear, id, lift = 0, flour = 0 }) {
  const u = L.u, dome = [];
  for (let i = 0; i <= 40; i++) { const a = Math.PI + (i / 40) * Math.PI; dome.push([Math.cos(a) * rx, Math.sin(a) * ry]); }
  dome.push([rx * 0.92, ry * 0.12], [-rx * 0.92, ry * 0.12]);
  pc(c, t, id, { pts: P.torn(dome, { seed: id, amp: u * 0.4, step: u * 0.55 }), x, y, color, u, lift, inside: g => {
    if (flour) { for (let i = 0; i < 30; i++) { const fx = (M.hash(id + 'fx' + i) - 0.5) * rx * 1.6, fy = -M.hash(id + 'fy' + i) * ry * 0.9; g.fillStyle = P.pattern(g, S.news); g.beginPath(); g.arc(fx, fy, u * (0.3 + 0.6 * M.hash(id + 'fz' + i)), 0, Math.PI * 2); g.fill(); } }
    // the score: a line that opens into the ear (crumb shows, a crust flap lifts)
    const e = M.clamp(ear), y0 = -ry * 0.62, x0 = -rx * 0.55, x1 = rx * 0.5;
    g.beginPath(); g.moveTo(x0, y0 + ry * 0.1); g.quadraticCurveTo(0, y0 - ry * (0.14 + 0.12 * e), x1, y0 - ry * 0.05);
    g.quadraticCurveTo(0, y0 + ry * (0.06 + 0.1 * e), x0, y0 + ry * 0.1); g.closePath();
    if (e < 0.05) { g.strokeStyle = S.ink; g.lineWidth = 0.5 * u; g.stroke(); } else { g.fillStyle = P.pattern(g, S.news); g.fill(); }
  } });
  if (ear > 0.05) {
    const e = M.clamp(ear), y0 = -ry * 0.62, x0 = -rx * 0.55, x1 = rx * 0.5;
    const flap = [[x0, y0 + ry * 0.1], [0, y0 - ry * (0.18 + 0.14 * e)], [x1, y0 - ry * 0.05], [0, y0 - ry * (0.08 + 0.06 * e)]];
    pc(c, t, id + 'ear', { pts: flap, x, y: y - e * 0.8 * u, color: color === S.news ? S.kraft : color, u, lift: 0.4 * e });
  }
}
function s4(c, t, L) {
  const u = L.u, cx = L.W / 2, cy = L.H * 0.6;
  ground(c, L, S.crust, 'g4');
  const ow = 74 * u, oh = 66 * u;
  const arch = []; for (let i = 0; i <= 30; i++) { const a = Math.PI + (i / 30) * Math.PI; arch.push([Math.cos(a) * ow / 2, -oh / 2 + ow / 2 + Math.sin(a) * ow / 2]); }
  arch.push([ow / 2, oh / 2], [-ow / 2, oh / 2]);
  // oven mouth with brick outlines
  pc(c, t, 'oven', { pts: cutOf('oven', arch), x: cx, y: cy, color: S.ink, u, inside: g => {
    g.strokeStyle = 'rgba(190,149,99,0.35)'; g.lineWidth = 0.35 * u;
    for (let i = 0; i < 12; i++) { const a = Math.PI + (i / 12) * Math.PI, r0 = ow / 2 - 5 * u; g.beginPath(); g.moveTo(Math.cos(a) * r0, -oh / 2 + ow / 2 + Math.sin(a) * r0); g.lineTo(Math.cos(a) * ow / 2, -oh / 2 + ow / 2 + Math.sin(a) * ow / 2); g.stroke(); }
    g.beginPath(); g.arc(0, -oh / 2 + ow / 2, ow / 2 - 5 * u, Math.PI, 0); g.stroke();
  } });
  // flames at the back: three cut variants replaced on threes
  const fk = Math.floor(t * 8) % 3;
  for (let i = 0; i < 3; i++) {
    const fl = []; const fw = 9 * u, fh = (9 + 5 * M.hash(`fh${i}${fk}`)) * u;
    for (let j = 0; j <= 6; j++) fl.push([-fw / 2 + (fw * j) / 6, j % 2 ? -fh * (0.55 + 0.45 * M.hash(`fp${i}${j}${fk}`)) : -fh * 0.25 * M.hash(`fq${i}${j}${fk}`)]);
    fl.push([fw / 2, 0], [-fw / 2, 0]);
    P.piece(c, { pts: fl, x: cx - 22 * u + i * 8 * u, y: cy + oh / 2 - 9 * u, color: i === 1 ? S.kraft : S.news, u, lift: 0.1 });
  }
  // deck
  pc(c, t, 'deck', { pts: cutOf('deck', P.rect(ow - 4 * u, 4 * u)), x: cx, y: cy + oh / 2 - 8 * u, color: S.kraft, u });
  // the loaf: replaced news -> kraft -> crust; it blooms; the ear opens
  const stage = t < T.bake1 ? 0 : t < T.bake2 ? 1 : 2;
  const bloom = M.to(t, T.s4 + 0.3, 0.82, 1.08, { duration: 1.4, bounce: 0 });
  loaf(c, t, L, { x: cx + 2 * u, y: cy + oh / 2 - 10 * u, rx: 24 * u, ry: 15 * u * bloom, color: [S.news, S.kraft, S.crust][stage], ear: M.spring(t - T.ear, { duration: 0.8, bounce: 0 }), id: 'oloaf' + stage });
  // the door, yanked down two poses after the cut
  const dy = M.to(t, T.door, 0, L.H * 0.7, 'base');
  if (dy < L.H * 0.6) {
    pc(c, t, 'door', { pts: cutOf('door', P.roundRect(ow + 4 * u, ow * 0.82, 2 * u)), x: cx + dy * 0.05, y: cy + 6 * u + dy, rot: dy / L.H * 0.3, color: S.ink, u, lift: M.clamp(dy / (L.H * 0.1)) * 1.1, inside: g => {
      g.fillStyle = P.pattern(g, S.kraft); g.fillRect(-14 * u, -ow * 0.3, 28 * u, 3.2 * u);
    } });
  }
  caption(c, t, L, T.s4 - 0.4, '250 °C, 40 min', 'cap4');
}

// ---------- shot 5: the crust crackles (kraft) ----------
function s5(c, t, L) {
  const u = L.u, cx = L.W / 2, cy = L.H * 0.9;
  ground(c, L, S.kraft, 'g5');
  for (let i = 0; i < 6; i++) pc(c, t, 'wire' + i, { pts: cutOf('wire' + i, P.rect(L.W * 1.1, 1.3 * u)), x: cx, y: L.H * (0.5 + i * 0.085), rot: 0.01 * (i % 2 ? 1 : -1), color: S.cobalt, u });
  loaf(c, t, L, { x: cx, y: cy, rx: 66 * u, ry: 60 * u, color: S.crust, ear: 0.45, id: 'cloaf', flour: 1 });
  // cracks: newsprint core with an ink hairline, drawn on twos
  for (let i = 0; i < 8; i++) {
    const t0 = T.crack + i * (1 / 12) * 1.5, q = M.clamp((t - t0) / 0.3);
    if (q <= 0) continue;
    const a0 = M.hash('ca' + i) * Math.PI, sx = cx + (M.hash('cx' + i) - 0.5) * 84 * u, sy = cy - (16 + 36 * M.hash('cy' + i)) * u;
    const pts = [[sx, sy]]; let x = sx, y = sy, a = a0;
    const n = Math.max(1, Math.round(9 * q));
    for (let j = 0; j < n; j++) { a += (M.hash(`cj${i}|${j}`) - 0.5) * 1.6; x += Math.cos(a) * 3.4 * u; y += Math.sin(a) * 2.2 * u; pts.push([x, y]); }
    c.lineJoin = 'miter'; c.lineCap = 'butt';
    c.strokeStyle = P.pattern(c, S.news); c.lineWidth = 1.3 * u; c.beginPath(); pts.forEach(([px, py], j) => (j ? c.lineTo(px, py) : c.moveTo(px, py))); c.stroke();
    c.strokeStyle = S.ink; c.lineWidth = 0.25 * u; c.stroke();
  }
  // crust flakes hop off
  for (let i = 0; i < 5; i++) {
    const t0 = T.crack + 0.1 + i * 0.16, q = M.clamp((t - t0) / 0.5);
    if (q <= 0) continue;
    const hop = Math.sin(q * Math.PI);
    const fx = cx + (M.hash('fk' + i) - 0.5) * 70 * u + q * (M.hash('fv' + i) - 0.5) * 16 * u, fy = cy - (20 + 25 * M.hash('fy' + i)) * u - hop * 10 * u;
    pc(c, t, 'flake' + i, { pts: tornOf('flake' + i, P.rect(2.4 * u, 1.6 * u), u, 0.3), x: fx, y: fy, rot: q * 3, color: S.crust, u, lift: hop * 1.2 });
  }
  caption(c, t, L, T.s4 - 0.4, '250 °C, 40 min', 'cap4');
}

// ---------- shot 6: the end card (kraft + cobalt counter) ----------
function s6(c, t, L) {
  const u = L.u;
  ground(c, L, S.kraft, 'g6');
  const ctop = L.H * 0.75, cb = [[-L.W * 0.6, 0], [L.W * 0.6, 0], [L.W * 0.6, L.H * 0.4], [-L.W * 0.6, L.H * 0.4]];
  P.piece(c, { pts: P.memo('counter', () => P.torn(cb, { seed: 'counter', amp: u * 0.6, step: u * 0.6, edges: [true, false, false, false] })), rimPts: P.memo('counterR', () => P.torn(cb, { seed: 'counterR', amp: u * 0.5, step: u * 0.5, offset: u * 0.5, edges: [true, false, false, false] })), rim: S.rim, x: L.W / 2, y: ctop, color: S.cobalt, u });
  // the crumb photo, photocopied, pinned (lands on its beat)
  const pp = M.spring(t - T.photo, M.S.base), plift = t < T.photo ? -1 : Math.max(0, 1.2 * (1 - pp));
  if (plift >= 0) {
    const pw = 38 * u, ph = 30 * u, px = L.W * 0.29 - (1 - pp) * 8 * u, py = L.H * 0.6 - (1 - pp) * 10 * u;
    pc(c, t, 'photo', { pts: cutOf('photo', P.rect(pw, ph)), x: px, y: py, rot: -0.12 - (1 - pp) * 0.2, color: S.news, u, lift: plift, inside: g => {
      g.drawImage(CRUMB_PHOTO, -pw / 2 + 1.6 * u, -ph / 2 + 1.6 * u, pw - 3.2 * u, ph - 3.2 * u);
    } });
    P.pin(c, { x: px + 1 * u, y: py - ph / 2 + 2.6 * u, r: 1.2 * u, color: S.cobalt, u });
  }
  loaf(c, t, L, { x: L.W * 0.6, y: ctop + 3 * u, rx: 36 * u, ry: 25 * u, color: S.crust, ear: 1, id: 'eloaf', flour: 1 });
  // the name, hand-set from cut letters
  const size = Math.min(L.fit('CRUMB', font(S.display, 0).replace('0px', '{}px'), L.safe.w * 0.9), 26 * u);
  P.cutType(c, { text: 'CRUMB', x: L.W / 2, y: L.safe.t + 47 * u, size, font: font(S.display, 0).replace('0px', '{}px'), color: S.ink, u, t, t0: T.name, seed: 'crumb', align: 'center', tracking: 0.04, rotAmp: 4 });
  // address strip, taped at both ends, typed
  if (t >= T.addr) {
    const ap = M.spring(t - T.addr, M.S.base), ax = L.W / 2, ay = L.safe.t + 54 * u, aw = 36 * u;
    P.strip(c, { x: ax, y: ay - (1 - ap) * 4 * u, w: aw, h: 6.4 * u, rot: 0.015, seed: 'addr', u, color: S.news, text: '14 linden st.', font: font(S.type, 3.6 * u), ink: S.ink, chars: Infinity, pad: 2.4, lift: (1 - ap) * 0.8 });
    P.tape(c, { x: ax - aw / 2 + 1 * u, y: ay - (1 - ap) * 4 * u, w: 7 * u, h: 3 * u, rot: 1.2, seed: 'atl', u });
    P.tape(c, { x: ax + aw / 2 - 1 * u, y: ay - (1 - ap) * 4 * u, w: 7 * u, h: 3 * u, rot: -1.1, seed: 'atr', u });
  }
  caption(c, t, L, T.tear6 - 0.4, 'bakehouse, 7 am', 'cap6');
}

// ---------- the film ----------
function at(c, t, L) {
  const tear = (at, seed, y, slant, out, inn) => P.tearWipe(c, t, { at, dur: 0.5, L, u: L.u, seed, y, slant, out: g => out(g, t, L), in: g => inn(g, t, L) });
  if (t < T.tear2 + 0.5) return tear(T.tear2, 'tear2', 0.55, 0.08, s1, s2);
  if (t < T.tear3 + 0.5) return tear(T.tear3, 'tear3', 0.5, -0.1, s2, s3);
  if (t < T.s4) return s3(c, t, L);
  if (t < T.s5) return s4(c, t, L);
  if (t < T.tear6 + 0.5) return tear(T.tear6, 'tear6', 0.52, 0.07, s5, s6);
  return s6(c, t, L);
}
scene((t, L) => {
  const c = L.ctx, tq = P.onTwos(t);
  at(c, tq, L);
  chips(c, tq, L);
  P.flicker(c, tq, L, { amount: 0.016 });
});

// ---------- text boxes for qc ----------
texts((t, L) => {
  const u = L.u, out = [];
  const ch = CHIPS.filter(x => x.t <= t - 0.3).pop() || (t > 0.1 ? CHIPS[0] : null);
  if (ch) out.push({ text: ch.n, kind: 'title', x: L.safe.l + u, y: L.safe.t, w: 36 * u, h: 19 * u, id: 'chip' });
  // a caption is readable from when its sheet is uncovered (tear done) until its own tear starts
  const caps = [[0, T.tear2 + 0.25, 'starter fed 1:1:1'], [T.tear2 + 0.25, T.tear3 + 0.25, 'fold, x4'], [T.tear3 + 0.25, T.s4, 'proof, 4 C'], [T.s4 + 0.1, T.tear6 + 0.25, '250 C, 40 min'], [T.tear6 + 0.25, T.end, 'bakehouse, 7 am']];
  for (const [a, b, s] of caps) if (t >= a && t < b) out.push({ text: s, kind: 'caption', x: L.W * 0.735 - 19.5 * u, y: L.safe.t + 3.2 * u, w: 39 * u, h: 6.6 * u, id: s });
  if (t > T.name + 0.5) out.push({ text: 'CRUMB', kind: 'title', x: L.safe.l + 5 * u, y: L.safe.t + 27 * u, w: L.safe.w * 0.9, h: 22 * u });
  if (t > T.tear6 + 0.25) out.push({ text: '14 linden st.', kind: 'caption', x: L.W / 2 - 18 * u, y: L.safe.t + 51 * u, w: 36 * u, h: 6.4 * u });
  return out;
});
