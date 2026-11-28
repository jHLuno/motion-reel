// scene.js: SEVEN PULLS. A motion showreel staged as a seven-pass screen-print run.
// Pure function of t. Times from the 126 BPM grid. Colours and fonts from STYLE only.

// ---------- 1. STYLE (style_guide.md) ----------
const STYLE = {
  black: '#16110d', sienna: '#b5441d', ochre: '#d9a02b', verte: '#46604a', mortuum: '#4e2330', bone: '#efe4cb',
  display: '"DIN Condensed", "Arial Narrow", sans-serif',   // bold only
  slab: 'Rockwell, "Rockwell", serif',
  mono: '"PT Mono", Menlo, monospace',
};
const S = STYLE;

// ---------- 2. T: every time, on the grid ----------
const G = B.grid({ bpm: VIDEO.bpm, duration: VIDEO.duration });
const T = {
  s1: 0, slamA: G.at(1), slamB: G.at(2), words1: G.at(2.5),
  s2: G.at(4), land: [G.at(4.25), G.at(5), G.at(5.75)],
  s3: G.at(7.5), trolleyGo: G.at(7.75), trolleyStop: G.at(9.75),
  s4: G.at(12), s5: G.at(13), s6: G.at(13.5), s7: G.at(15),
  s8: G.at(15.5),
  s9: G.at(20),
  s10: G.at(23.5), s11: G.at(24.5), s12: G.at(25.5), s13: G.at(26.5),
  s14: G.at(27.5), register: G.at(28.5),
  end: VIDEO.duration,
};
const SHOTS = [
  ['s1', 'pull 01 registration'], ['s2', 'pull 02 weight'], ['s3', 'pull 03 follow-through'],
  ['s4', 'morph disc'], ['s5', 'morph square'], ['s6', 'morph cross'], ['s7', 'morph ring'],
  ['s8', 'pull 05 terrain'], ['s9', 'pull 06 depth'],
  ['s10', 'PULL'], ['s11', 'PRESS'], ['s12', 'LIFT'], ['s13', 'BURN'], ['s14', 'end card'],
];
for (const [k, label] of SHOTS) shot(T[k], label);

// chapter per shot: ground ink, HUD ink, pull number, ink name, craft label
const CHAP = {
  s1: { n: 1, ink: 'LAMP BLACK', craft: 'REGISTRATION', hud: S.bone },
  s2: { n: 2, ink: 'BURNT SIENNA', craft: 'WEIGHT', hud: S.black },
  s3: { n: 3, ink: 'YELLOW OCHRE', craft: 'FOLLOW-THROUGH', hud: S.black },
  s4: { n: 4, ink: 'CAPUT MORTUUM', craft: 'MORPH', hud: S.bone },
  s8: { n: 5, ink: 'TERRE VERTE', craft: 'TERRAIN', hud: S.bone },
  s9: { n: 6, ink: 'LAMP BLACK', craft: 'DEPTH', hud: S.bone },
  s10: { n: 7, ink: 'YELLOW OCHRE', craft: 'TYPE', hud: S.black },
  s11: { n: 7, ink: 'BURNT SIENNA', craft: 'TYPE', hud: S.black },
  s12: { n: 7, ink: 'TERRE VERTE', craft: 'TYPE', hud: S.bone },
  s13: { n: 7, ink: 'LAMP BLACK', craft: 'TYPE', hud: S.bone },
  s14: { n: 7, ink: 'ALL INKS', craft: 'IN REGISTER', hud: S.black },
};
const SWATCH = [S.black, S.sienna, S.ochre, S.mortuum, S.verte, S.black, S.bone];

// ---------- 3. cues ----------
cue(0.02, 'whoosh', { vol: 0.35, pitch: 0.8 });
cue(T.slamA, 'thud', { vol: 0.9 }); cue(T.slamA, 'hit', { vol: 0.35, pitch: 1.3 }); cue(T.slamB, 'thud', { vol: 1.0, pitch: 0.85 }); cue(T.slamB, 'hit', { vol: 0.4, pitch: 1.1 }); cue(T.words1, 'tick', { vol: 0.35 });
cue(T.s2 - 0.18, 'glitch', { vol: 0.3 }); cue(T.s2, 'hit', { vol: 0.5 });
T.land.forEach((x, i) => cue(x, 'thud', { vol: 0.55, pitch: 1.1 - i * 0.12 }));
cue(T.s3 - 0.12, 'swipe', { vol: 0.5 }); cue(T.trolleyGo, 'swoosh', { vol: 0.25, pitch: 0.7 }); cue(T.trolleyStop, 'thud', { vol: 0.6, pitch: 0.7 });
cue(T.trolleyStop + 0.02, 'click', { vol: 0.3 });
cue(T.s4, 'pop', { vol: 0.45 }); cue(T.s5, 'click', { vol: 0.4, pitch: 1.2 }); cue(T.s6, 'click', { vol: 0.4, pitch: 1.0 }); cue(T.s7, 'click', { vol: 0.4, pitch: 1.35 });
cue(T.s8, 'whoosh', { vol: 0.45 });
for (let k = 0; k < 14; k += 2) cue(T.s8 + 0.2 + k * 0.07, 'tick', { vol: 0.16, pitch: 0.8 + k * 0.05 });
cue(T.s9, 'riser', { vol: 0.35, dur: 0.9 }); cue(T.s9 + 0.75, 'thud', { vol: 0.45, pitch: 0.75 });
cue(T.s10, 'swipe', { vol: 0.55 }); cue(T.s11 - 0.06, 'swoosh', { vol: 0.45 }); cue(T.s11 + 0.1, 'thud', { vol: 0.7 });
cue(T.s12, 'pop', { vol: 0.5, pitch: 1.2 }); cue(T.s13, 'glitch', { vol: 0.45 }); cue(T.s14 - 0.3, 'riser', { vol: 0.3, dur: 0.3 });
cue(T.s14, 'hit', { vol: 0.65 }); cue(T.register, 'thud', { vol: 0.5, pitch: 0.9 }); cue(T.register + 0.03, 'chime', { vol: 0.25 });

// ---------- helpers ----------
const clamp = M.clamp, lerp = M.lerp;
const sstep = (a, b, x) => { const p = clamp((x - a) / (b - a)); return p * p * (3 - 2 * p); };
function h2(i, j, s = 0) {
  let h = Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(s, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function vn(x, y, s = 0) {
  const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
  const a = h2(i, j, s), b = h2(i + 1, j, s), c = h2(i, j + 1, s), d = h2(i + 1, j + 1, s);
  return lerp(lerp(a, b, ux), lerp(c, d, ux), uy);
}
const fbm = (x, y, s = 0) => 0.55 * vn(x, y, s) + 0.3 * vn(x * 2.03, y * 2.03, s + 7) + 0.15 * vn(x * 4.1, y * 4.1, s + 13);
// decaying oscillation after an impact: 0 before t0
const ring = (t, t0, amp, decay = 9, freq = 26) => t < t0 ? 0 : amp * Math.exp(-(t - t0) * decay) * Math.cos((t - t0) * freq);
const font = (fam, px, w = '') => `${w} ${Math.round(px)}px ${fam}`.trim();
function bg(c, L, col) { c.fillStyle = col; c.fillRect(0, 0, L.W, L.H); }

// text in several ink passes; passes = [{col, dx, dy, a}]
function inkText(c, txt, x, y, passes, sx = 1, sy = 1) {
  for (const p of passes) {
    c.save(); c.globalAlpha = p.a ?? 1; c.fillStyle = p.col;
    if (p.op) c.globalCompositeOperation = p.op;
    c.translate(x + (p.dx || 0), y + (p.dy || 0)); c.scale(sx, sy); c.fillText(txt, 0, 0); c.restore();
  }
}

// halftone on a 45-degree grid. tone(x, y) -> 0..1 in screen px. Dots drawn in one path.
function halftone(c, L, tone, col, step, opts = {}) {
  const ang = opts.angle ?? Math.PI / 4, ca = Math.cos(ang), sa = Math.sin(ang);
  const box = opts.box || [0, 0, L.W, L.H], ox = opts.ox || 0, oy = opts.oy || 0, maxR = step * (opts.maxR ?? 0.62);
  const cx = (box[0] + box[2]) / 2, cy = (box[1] + box[3]) / 2, half = Math.hypot(box[2] - box[0], box[3] - box[1]) / 2;
  const n = Math.ceil(half / step) + 1;
  c.beginPath();
  for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) {
    const x = cx + (i * ca - j * sa) * step, y = cy + (i * sa + j * ca) * step;
    if (x < box[0] - step || x > box[2] + step || y < box[1] - step || y > box[3] + step) continue;
    const v = tone(x, y); if (v <= 0.02) continue;
    const r = maxR * Math.sqrt(Math.min(1, v));
    c.moveTo(x + ox + r, y + oy); c.arc(x + ox, y + oy, r, 0, Math.PI * 2);
  }
  c.fillStyle = col; c.fill();
}

// ---------- preload: grain tile and scratch canvases ----------
let GRAIN, OFF, OFF2, MASK, RIM;
const MW = 320, MH = 180;
window.preload = async L => {
  const mk = (w, h) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; return cv; };
  GRAIN = mk(512, 512); const g = GRAIN.getContext('2d'), img = g.createImageData(512, 512), r = M.rng('grain');
  for (let i = 0; i < 512 * 512; i++) { const v = 90 + r() * 165; img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = v; img.data[i * 4 + 3] = 255; }
  g.putImageData(img, 0, 0);
  OFF = mk(L.W, L.H); OFF2 = mk(L.W, L.H); MASK = mk(MW, MH); RIM = mk(MW, MH);
};

// burn transition: outgoing frame painted by `drawOut` is eaten away as p goes 0 -> 1; rim of hot ochre and char.
// mode 'center' burns out from (fx, fy) (0..1); mode 'up' burns from the bottom edge.
function burn(c, L, p, drawOut, mode = 'center', fx = 0.5, fy = 0.5, seed = 3) {
  if (p >= 1) return; const oc = OFF.getContext('2d');
  oc.setTransform(1, 0, 0, 1, 0, 0); oc.globalAlpha = 1; oc.globalCompositeOperation = 'source-over'; oc.clearRect(0, 0, L.W, L.H);
  drawOut(oc);
  const mctx = MASK.getContext('2d'), rctx = RIM.getContext('2d');
  const mi = mctx.createImageData(MW, MH), ri = rctx.createImageData(MW, MH);
  const th = p * 1.25 - 0.12, oc1 = M.hex(S.ochre), sn = M.hex(S.sienna);
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
    const u = x / MW, v = y / MH;
    const d = mode === 'up' ? (1 - v) * 0.9 : Math.hypot((u - fx) * 1.78, v - fy) * 0.9;
    const n = d * 0.62 + fbm(u * 9, v * 5, seed) * 0.5 - 0.05;
    const k = (y * MW + x) * 4;
    const keep = sstep(th - 0.006, th + 0.006, n);
    mi.data[k + 3] = keep * 255; mi.data[k] = mi.data[k + 1] = mi.data[k + 2] = 255;
    const e = n - th;   // >0: still outgoing
    const hot = e > -0.025 && e < 0.02 ? 1 - Math.abs(e + 0.003) / 0.023 : 0;
    const charr = e >= 0.02 && e < 0.07 ? (1 - (e - 0.02) / 0.05) * 0.75 : 0;
    if (hot > 0) { const col = e < 0 ? sn : oc1; ri.data[k] = col[0] * 255; ri.data[k + 1] = col[1] * 255; ri.data[k + 2] = col[2] * 255; ri.data[k + 3] = clamp(hot * 1.4) * 255; }
    else if (charr > 0) { ri.data[k] = 22; ri.data[k + 1] = 17; ri.data[k + 2] = 13; ri.data[k + 3] = charr * 255; }
  }
  mctx.putImageData(mi, 0, 0); rctx.putImageData(ri, 0, 0);
  oc.globalCompositeOperation = 'destination-in'; oc.imageSmoothingEnabled = true; oc.drawImage(MASK, 0, 0, L.W, L.H);
  oc.globalCompositeOperation = 'source-over';
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(OFF, 0, 0); c.imageSmoothingEnabled = true; c.drawImage(RIM, 0, 0, L.W, L.H); c.restore();
}

// ---------- shots ----------
// sphere tone for the hero disc: lit from upper left
function sphereTone(cx, cy, R, which) {
  return (x, y) => {
    const dx = (x - cx) / R, dy = (y - cy) / R, r2 = dx * dx + dy * dy; if (r2 > 1) return 0;
    const nz = Math.sqrt(1 - r2), lit = clamp(-0.55 * dx - 0.6 * dy + 0.58 * nz);
    return which === 'hi' ? clamp((lit - 0.55) * 2.6) : clamp((0.55 - lit) * 1.9);
  };
}

function disc(c, L, t, cx, cy, R, off, colBase, colShade, colHi, breathe = 0) {
  // pass 1: base ink, solid
  c.fillStyle = colBase; c.beginPath(); c.arc(cx + off[0][0], cy + off[0][1], R, 0, Math.PI * 2); c.fill();
  const step = L.u * 1.55 * (1 + breathe);
  // pass 2: shade dots (multiply where they overlap the base)
  c.save(); c.globalCompositeOperation = 'multiply';
  halftone(c, L, sphereTone(cx, cy, R, 'shade'), colShade, step, { box: [cx - R, cy - R, cx + R, cy + R], ox: off[1][0], oy: off[1][1] });
  c.restore();
  // pass 3: highlight dots
  halftone(c, L, sphereTone(cx, cy, R, 'hi'), colHi, step, { box: [cx - R, cy - R, cx + R, cy + R], ox: off[2][0], oy: off[2][1], angle: Math.PI / 12 });
}

function shot1(c, L, t) {
  const u = L.u; bg(c, L, S.black);
  const push = 1 + 0.06 * clamp(t / 1.9);
  c.save(); c.translate(L.W / 2, L.H / 2); c.scale(push, push); c.translate(-L.W / 2, -L.H / 2);
  const cx = L.W * 0.66, cy = L.H * 0.5, R = u * 37;
  // passes drift until each one slams into register
  const pA = M.to(t, T.slamA - 0.1, 1, 0, { duration: 0.2, bounce: 0.15 }), pB = M.to(t, T.slamB - 0.1, 1, 0, { duration: 0.2, bounce: 0.15 });
  const dr = M.noise(t * 1.3, 4) * u * 0.8;
  const off = [[0, 0], [(-9 * u + dr) * pA, (5 * u) * pA], [(8 * u) * pB, (-6 * u - dr) * pB]];
  const squash = 1 + ring(t, T.slamA, 0.035, 10, 30) + ring(t, T.slamB, 0.045, 10, 30);
  c.save(); c.translate(cx, cy); c.scale(squash, 2 - squash); c.translate(-cx, -cy);
  disc(c, L, t, cx, cy, R, off, S.sienna, S.black, S.bone, 0.06 * G.pulse(t, 0.12));
  c.restore();
  // stacked words arrive behind a rising mask
  const words = ['IN', 'REGISTER'], px = u * 19, x0 = L.safe.l + u * 3;
  c.font = font(S.display, px, 'bold'); c.textBaseline = 'alphabetic';
  words.forEach((w, i) => {
    const lt = t - T.words1 - i * 0.07, p = M.spring(lt, M.S.heavy);
    if (lt <= 0) return;
    const by = L.H * 0.46 + i * px * 0.84;
    c.save(); c.beginPath(); c.rect(0, by - px * 0.78, L.W, px * 0.82); c.clip();
    inkText(c, w, x0, by + (1 - p) * px * 0.8, [{ col: S.bone }]);
    c.restore();
  });
  // a hairline register cross on the disc centre once both passes are home
  const reg = clamp((t - T.slamB) / 0.15);
  if (reg > 0) {
    c.strokeStyle = S.bone; c.lineWidth = 1.5; c.globalAlpha = reg;
    c.beginPath(); c.moveTo(cx - R - u * 3, cy); c.lineTo(cx - R - u * 1, cy); c.moveTo(cx + R + u, cy); c.lineTo(cx + R + 3 * u, cy);
    c.moveTo(cx, cy - R - 3 * u); c.lineTo(cx, cy - R - u); c.moveTo(cx, cy + R + u); c.lineTo(cx, cy + R + 3 * u); c.stroke();
    c.globalAlpha = 1;
  }
  c.restore();
}

function shot2(c, L, t) {
  const u = L.u; bg(c, L, S.sienna);
  const shake = T.land.reduce((a, x) => a + ring(t, x, u * 0.9, 12, 40), 0);
  c.save(); c.translate(0, shake);
  const words = ['GIVE', 'IT', 'WEIGHT'], px = L.H * 0.385, lead = px * 0.765, x0 = L.safe.l + u * 2;
  const base0 = L.H * 0.5 - lead + px * 0.35;
  c.font = font(S.display, px, 'bold'); c.textBaseline = 'alphabetic';
  let sqNow = 0;
  words.forEach((w, i) => {
    const land = T.land[i], fall = 0.2, by = base0 + i * lead;
    if (t < land - fall) return;
    let y = by, sx = 1, sy = 1;
    if (t < land) { const q = (t - (land - fall)) / fall; y = by - L.H * 0.75 * (1 - q * q); sy = 1.25; sx = 0.86; }
    else { const s = ring(t, land, 0.3, 8, 24); sy = 1 - s; sx = 1 + s * 0.45; if (i === words.length - 1 || t < T.land[i + 1]) sqNow = sy; }
    const reg = t < land ? 1 : Math.exp(-(t - land) * 7);
    inkText(c, w, x0, y, [{ col: S.bone, dx: u * 1.4 * reg + u * 0.25, dy: -u * 1.8 * reg }, { col: S.black }], sx, sy);
  });
  c.restore();
  // readout column on the right: the live scale value
  const rx = L.W * 0.8, ry = L.H * 0.24, rh = L.H * 0.5;
  c.strokeStyle = S.black; c.lineWidth = 2; c.beginPath(); c.moveTo(rx, ry); c.lineTo(rx, ry + rh); c.stroke();
  c.font = font(S.mono, u * 1.25); c.fillStyle = S.black; c.textBaseline = 'middle';
  for (let k = 0; k <= 6; k++) { const yy = ry + (k / 6) * rh; c.fillRect(rx, yy - 1, k % 3 ? u * 0.8 : u * 1.6, 2); if (k % 3 === 0) c.fillText((1.2 - k * 0.1).toFixed(2), rx + u * 2.2, yy); }
  const val = t < T.land[0] ? 1.25 : (sqNow || 1);
  const py = ry + clamp((1.2 - val) / 0.6) * rh;
  c.fillStyle = S.bone; c.beginPath(); c.moveTo(rx - u * 0.4, py); c.lineTo(rx - u * 2.2, py - u * 0.9); c.lineTo(rx - u * 2.2, py + u * 0.9); c.fill();
  c.fillStyle = S.black; c.font = font(S.mono, u * 1.6); c.fillText('SCALE.Y ' + val.toFixed(3), rx - u * 2, ry - u * 2.6);
  c.font = font(S.slab, u * 4.2); c.textBaseline = 'alphabetic';
  c.fillText('squash & stretch', rx - u * 2, ry + rh + u * 7);
}

// trolley kinematics + pendulum, integrated from the shot start (pure: same t -> same result)
function crane(t) {
  const x0 = 0.22, x1 = 0.5, tg = T.trolleyGo, ts = T.trolleyStop;
  const accT = 0.35, vmax = (x1 - x0) / ((ts - tg) - accT / 2 - 0.04);
  const vel = tt => tt < tg ? 0 : tt < tg + accT ? vmax * (tt - tg) / accT : tt < ts - 0.08 ? vmax : tt < ts ? vmax * (ts - tt) / 0.08 : 0;
  const dt = 1 / 900, w = 2 * Math.PI / 1.05, z = 0.11;
  let th = 0, om = 0, x = x0, tt = T.s3 - 0.3, hist = [];
  while (tt < t) {
    const a = (vel(tt + dt) - vel(tt)) / dt;
    const al = -2 * z * w * om - w * w * th - a * 9.0;
    om += al * dt; th += om * dt; x += vel(tt) * dt; tt += dt;
  }
  return { x: Math.min(x, x1), th };
}
function shot3(c, L, t) {
  const u = L.u; bg(c, L, S.ochre);
  const cr = crane(t), cr2 = [1, 2, 3, 4, 5, 6, 7, 8, 9].map(i => crane(t - i * 0.018).th);
  const pan = -(cr.x - 0.44) * L.W * 0.12;
  c.save(); c.translate(pan, 0);
  const jy = L.H * 0.17, jh = u * 5, tx = L.W * 0.14, tw = u * 6;
  // tower + jib lattice, printed in two passes (sienna under, misregistered)
  for (const [ink, dx, dy, op] of [[S.sienna, u * 0.7, u * 0.55, 'multiply'], [S.black, 0, 0, 'source-over']]) {
  c.save(); c.globalCompositeOperation = op; c.translate(dx, dy);
  c.strokeStyle = ink; c.lineWidth = u * 0.6; c.lineCap = 'round';
  c.beginPath(); c.moveTo(-L.W * 0.2, jy); c.lineTo(L.W * 1.3, jy); c.moveTo(-L.W * 0.2, jy + jh); c.lineTo(L.W * 1.3, jy + jh);
  for (let x = -L.W * 0.2, k = 0; x < L.W * 1.3; x += jh, k++) { c.moveTo(x, k % 2 ? jy : jy + jh); c.lineTo(x + jh, k % 2 ? jy + jh : jy); }
  c.moveTo(tx, jy + jh); c.lineTo(tx, L.H * 1.1); c.moveTo(tx + tw, jy + jh); c.lineTo(tx + tw, L.H * 1.1);
  for (let y = jy + jh, k = 0; y < L.H * 1.1; y += tw, k++) { c.moveTo(k % 2 ? tx : tx + tw, y); c.lineTo(k % 2 ? tx + tw : tx, y + tw); }
  // mast top + counter-jib tie
  c.moveTo(tx + tw / 2, jy - u * 9); c.lineTo(L.W * 1.1, jy); c.moveTo(tx + tw / 2, jy - u * 9); c.lineTo(-L.W * 0.15, jy);
  c.stroke(); c.restore(); }
  c.fillStyle = S.black; c.fillRect(tx - u * 1.5, jy + jh, tw + u * 3, u * 5.5);   // cab
  c.fillStyle = S.ochre; c.fillRect(tx + u * 0.2, jy + jh + u * 1, u * 3.4, u * 2.4);   // cab window
  // trolley
  const trx = cr.x * L.W;
  c.fillStyle = S.black; c.fillRect(trx - u * 2.4, jy + jh, u * 4.8, u * 2);
  // chain: 9 links, each lagging the one above
  const linkLen = L.H * 0.052; let px = trx, py = jy + jh + u * 2; const pts = [[px, py]];
  for (let i = 0; i < 9; i++) { const a = cr2[i] * (1 + i * 0.05); px += Math.sin(a) * linkLen; py += Math.cos(a) * linkLen; pts.push([px, py]); }
  c.lineWidth = u * 0.55;
  for (let i = 0; i < 9; i++) {
    const [ax, ay] = pts[i], [bx, by] = pts[i + 1], mx = (ax + bx) / 2, my = (ay + by) / 2, ang = Math.atan2(by - ay, bx - ax);
    c.save(); c.translate(mx, my); c.rotate(ang); c.beginPath();
    if (i % 2) c.ellipse(0, 0, linkLen * 0.55, u * 0.9, 0, 0, Math.PI * 2); else { c.moveTo(-linkLen * 0.55, 0); c.lineTo(linkLen * 0.55, 0); }
    c.stroke(); c.restore();
  }
  // load: a block hanging from the last link, rotated with it
  const [lx, ly] = pts[9], la = cr2[8] * 1.25, bw = u * 15, bh = u * 11;
  // halftone shadow on the ground
  const gy = L.H * 0.93, sx = lx + Math.sin(la) * bh * 0.5;
  halftone(c, L, (x, y) => { const d = ((x - sx) / (bw * 1.2)) ** 2 + ((y - gy) / (u * 2.2)) ** 2; return clamp(1 - d) * 0.9; }, S.black, u * 1.1, { box: [sx - bw * 1.3, gy - u * 3, sx + bw * 1.3, gy + u * 3] });
  c.save(); c.translate(lx, ly); c.rotate(-la);
  c.fillStyle = S.black; c.beginPath(); c.moveTo(0, 0); c.lineTo(-bw * 0.4, bh * 0.28); c.lineTo(bw * 0.4, bh * 0.28); c.closePath(); c.lineWidth = u * 0.4; c.stroke();
  const mis = clamp(Math.abs(cr.th) * 2.5) * u * 1.5;
  c.fillStyle = S.sienna; c.fillRect(-bw / 2 + mis, bh * 0.28 - mis * 0.6, bw, bh);
  c.globalCompositeOperation = 'multiply'; c.fillStyle = S.black; c.globalAlpha = 0.9; c.fillRect(-bw / 2, bh * 0.28, bw, bh); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
  c.font = font(S.display, bh * 0.82, 'bold'); c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.fillStyle = S.ochre;
  c.fillText('03', 0, bh * 0.28 + bh * 0.84); c.textAlign = 'left';
  c.restore();
  // angle readout follows the load
  c.font = font(S.mono, u * 1.25); c.fillStyle = S.black; c.textBaseline = 'middle';
  const deg = (cr.th * 180 / Math.PI);
  c.fillText(`θ ${deg >= 0 ? '+' : '−'}${Math.abs(deg).toFixed(1)}°`, lx + bw * 0.7, ly + bh * 0.5);
  c.fillText('ζ 0.11  ω 6.0', lx + bw * 0.7, ly + bh * 0.5 + u * 2);
  c.restore();
  // human line
  c.font = font(S.slab, u * 8); c.fillStyle = S.black; c.textBaseline = 'alphabetic';
  const tp = M.spring(t - T.s3 - 0.18, M.S.heavy);
  c.save(); c.beginPath(); c.rect(0, L.H * 0.77, L.W, u * 10); c.clip();
  c.fillText('follow-through', L.W * 0.66, L.H * 0.77 + u * 7.4 + (1 - tp) * u * 9); c.restore();
}

// ---------- morph burst (shots 4-7): halftone field driven by a morphing SDF ----------
const sdDisc = (x, y, r) => Math.hypot(x, y) - r;
const sdBox = (x, y, r) => { const qx = Math.abs(x) - r * 0.86, qy = Math.abs(y) - r * 0.86; return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r * 0.06; };
const sdCross = (x, y, r) => Math.min(sdBox2(x, y, r, r * 0.3), sdBox2(x, y, r * 0.3, r));
const sdBox2 = (x, y, a, b) => { const qx = Math.abs(x) - a, qy = Math.abs(y) - b; return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0); };
const sdRing = (x, y, r) => Math.abs(Math.hypot(x, y) - r * 0.78) - r * 0.2;
function morphField(t) {
  // weights of the four shapes, each change a snappy spring on its cut
  const p1 = M.spring(t - T.s5 + 0.04, { duration: 0.2, bounce: 0.18 }), p2 = M.spring(t - T.s6 + 0.04, { duration: 0.24, bounce: 0.18 }), p3 = M.spring(t - T.s7 + 0.04, { duration: 0.2, bounce: 0.15 });
  const rot = M.to(t, T.s6 + 0.12, 0, Math.PI / 4, { duration: 0.45, bounce: 0.1 }) + M.to(t, T.s7, 0, Math.PI / 4, 'snappy');
  return { p1, p2, p3, rot };
}
function morphSD(x, y, r, f) {
  const c = Math.cos(f.rot), s = Math.sin(f.rot), rx = x * c + y * s, ry = -x * s + y * c;
  let d = lerp(sdDisc(rx, ry, r), sdBox(rx, ry, r), f.p1);
  d = lerp(d, sdCross(rx, ry, r), f.p2);
  d = lerp(d, sdRing(rx, ry, r), f.p3);
  return d;
}
function shotMorph(c, L, t, zoom = 1) {
  const u = L.u; bg(c, L, S.mortuum);
  const f = morphField(t), cx = L.W * 0.5, cy = L.H * 0.5, r = u * 33 * zoom;
  const grow = M.spring(t - T.s4 + 0.03, { duration: 0.18, bounce: 0.1 });
  const vel = Math.abs(f.p1 - Math.round(f.p1)) + Math.abs(f.p2 - Math.round(f.p2)) + Math.abs(f.p3 - Math.round(f.p3));
  const step = u * 2.1 * zoom;
  const tone = (ox, oy) => (x, y) => {
    const dx = x - cx, dy = y - cy, gd = Math.hypot(dx, dy) / (L.W * 0.6);
    const g = clamp(grow * 2.2 - gd);
    const d = morphSD(dx - ox, dy - oy, r, f);
    return g * (0.04 + 0.96 * sstep(u * 5, -u * 5, d));
  };
  const box = [0, 0, L.W, L.H];
  // pass 1: sienna, misregistered while the shape is moving
  const mo = u * (1.2 + 6 * clamp(vel));
  c.save(); halftone(c, L, tone(mo, -mo * 0.6), S.sienna, step, { box, angle: Math.PI / 12, maxR: 0.6 }); c.restore();
  // pass 2: bone
  halftone(c, L, tone(0, 0), S.bone, step, { box, maxR: 0.58 });
  // onion skin: the previous states as thin sienna ghosts, like an animator's light table
  const ghosts = [[T.s5, 'disc'], [T.s6, 'square'], [T.s7, 'cross']].filter(([tt]) => t >= tt - 0.02);
  c.save(); c.strokeStyle = S.ochre; c.lineWidth = 4; c.setLineDash([u * 1.2, u * 0.7]);
  ghosts.slice(-2).forEach(([tt, kind], i, arr) => {
    const age = t - tt, a = clamp(1 - age / 0.9) * (i === arr.length - 1 ? 0.9 : 0.45);
    if (a <= 0) return; const gr = r * (0.92 - 0.1 * (arr.length - 1 - i));
    const back = (arr.length - i) * r * 0.62 * M.spring(age, 'snappy');
    c.globalAlpha = a; c.save(); c.translate(cx - back, cy + back * 0.18); c.rotate(kind === 'cross' ? Math.PI / 4 : 0); c.beginPath();
    if (kind === 'disc') c.arc(0, 0, gr, 0, Math.PI * 2);
    else if (kind === 'square') c.rect(-gr * 0.86, -gr * 0.86, gr * 1.72, gr * 1.72);
    else { const a1 = gr, b1 = gr * 0.3; c.moveTo(-b1, -a1); c.lineTo(b1, -a1); c.lineTo(b1, -b1); c.lineTo(a1, -b1); c.lineTo(a1, b1); c.lineTo(b1, b1); c.lineTo(b1, a1); c.lineTo(-b1, a1); c.lineTo(-b1, b1); c.lineTo(-a1, b1); c.lineTo(-a1, -b1); c.lineTo(-b1, -b1); c.closePath(); }
    c.stroke(); c.restore();
  });
  c.restore();
  // labels
  const names = ['DISC', 'SQUARE', 'CROSS', 'RING'], k = t < T.s5 ? 0 : t < T.s6 ? 1 : t < T.s7 ? 2 : 3;
  c.font = font(S.mono, u * 1.4); c.fillStyle = S.bone; c.textBaseline = 'middle';
  c.fillText(`SDF ${String(k + 1).padStart(2, '0')} / ${names[k]}`, cx + r + u * 4, cy - r * 0.6);
  c.fillText(`d = mix(${names[Math.max(0, k - 1)].toLowerCase()}, ${names[k].toLowerCase()}, ${(k === 0 ? grow : k === 1 ? f.p1 : k === 2 ? f.p2 : f.p3).toFixed(2)})`, cx + r + u * 4, cy - r * 0.6 + u * 2.2);
}

// ---------- terrain (shots 8-9) ----------
const TER_DRIFT = t => (t - T.s8) * 0.09;
function height(u, v, drift) {
  let h = fbm(u * 2.4 + drift, v * 2.4 + 3.1, 21);
  const glen = 0.52 + 0.17 * Math.sin(u * 2.6 + 0.8) + 0.05 * Math.sin(u * 7.1);
  h -= 0.42 * Math.exp(-((v - glen) ** 2) / 0.012);
  h += 0.18 * Math.exp(-(((u - 1.3) ** 2) + ((v - 0.22) ** 2)) / 0.03);   // the ben
  return clamp((h + 0.12) / 0.92);
}
const LEVELS = 14;
function contours(c, L, t, drift, reveal, ox, oy, col, lw, hot) {
  const nx = 120, ny = 68, cw = L.W / nx, ch = L.H / ny, H = new Float32Array((nx + 1) * (ny + 1));
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) H[j * (nx + 1) + i] = height(i / nx * 1.78, j / ny, drift);
  for (let k = 1; k < LEVELS; k++) {
    if (reveal(k) <= 0) continue;
    const lev = k / LEVELS; c.beginPath();
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const a = H[j * (nx + 1) + i], b = H[j * (nx + 1) + i + 1], d = H[(j + 1) * (nx + 1) + i], e = H[(j + 1) * (nx + 1) + i + 1];
      const idx = (a > lev ? 8 : 0) | (b > lev ? 4 : 0) | (e > lev ? 2 : 0) | (d > lev ? 1 : 0);
      if (idx === 0 || idx === 15) continue;
      const x = i * cw + ox, y = j * ch + oy;
      const T_ = [x + cw * (lev - a) / (b - a), y], R_ = [x + cw, y + ch * (lev - b) / (e - b)], B_ = [x + cw * (lev - d) / (e - d), y + ch], L_ = [x, y + ch * (lev - a) / (d - a)];
      const seg = (p, q) => { c.moveTo(p[0], p[1]); c.lineTo(q[0], q[1]); };
      switch (idx) {
        case 1: case 14: seg(L_, B_); break; case 2: case 13: seg(B_, R_); break; case 3: case 12: seg(L_, R_); break;
        case 4: case 11: seg(T_, R_); break; case 6: case 9: seg(T_, B_); break; case 7: case 8: seg(L_, T_); break;
        case 5: seg(L_, T_); seg(B_, R_); break; case 10: seg(T_, R_); seg(L_, B_); break;
      }
    }
    const rv = reveal(k);
    c.globalAlpha = clamp(rv * 3);
    c.lineWidth = (k % 5 === 0 ? lw * 2.4 : lw) * (1 + 1.5 * (hot ? Math.max(0, 1 - rv) : 0));
    c.strokeStyle = hot && rv < 0.6 ? S.ochre : col; c.stroke();
  }
  c.globalAlpha = 1;
}
function shot8(c, L, t) {
  const u = L.u, lt = t - T.s8; bg(c, L, S.verte);
  const rot = 0.035 * lt - 0.03, sc = 1.06 + 0.03 * lt;
  c.save(); c.translate(L.W / 2, L.H / 2); c.rotate(rot); c.scale(sc, sc); c.translate(-L.W / 2, -L.H / 2);
  const drift = TER_DRIFT(t);
  const reveal = k => clamp((lt - 0.02 - k * 0.04) / 0.2);
  const reg = Math.exp(-lt * 2.2) * u * 1.4 + u * 0.3;
  c.lineCap = 'round';
  c.save(); c.globalCompositeOperation = 'multiply'; contours(c, L, t, drift, reveal, reg, -reg * 0.7, S.ochre, u * 0.32, false); c.restore();
  contours(c, L, t, drift, reveal, 0, 0, S.bone, u * 0.22, true);
  c.restore();
  // spot heights and grid ref
  c.font = font(S.mono, u * 1.3); c.fillStyle = S.bone; c.textBaseline = 'middle';
  const lp = clamp((lt - 0.6) / 0.2);
  if (lp > 0) {
    c.globalAlpha = lp;
    const bx = L.W * 0.72, by = L.H * 0.21;
    c.beginPath(); c.moveTo(bx, by - u * 1.1); c.lineTo(bx + u * 1.1, by + u * 0.8); c.lineTo(bx - u * 1.1, by + u * 0.8); c.closePath(); c.fill();
    c.fillText('1021', bx + u * 1.8, by);
    c.fillText('GLEN, 14 CONTOURS / 75 M', L.safe.l + u * 13, L.H * 0.86);
    c.fillText('MARCHING SQUARES  120×68', L.safe.l + u * 13, L.H * 0.86 + u * 2.2);
    c.globalAlpha = 1;
  }
  // entry: the ring's dots fly past the camera (zoom through)
  if (lt < 0.32) {
    const z = 1 + (lt / 0.32) ** 2 * 7;
    c.save(); c.globalAlpha = 1 - (lt / 0.32) ** 3;
    const f = morphField(T.s8 - 0.001), cx = L.W / 2, cy = L.H / 2, r = u * 33 * z, step = u * 2.1 * z;
    halftone(c, L, (x, y) => sstep(u * 5 * z, -u * 5 * z, morphSD(x - cx, y - cy, r, f)), S.bone, step, { maxR: 0.58 });
    c.restore();
  }
}

// ---------- 3D pin terrain ----------
const PIN = (() => { const nx = 64, ny = 36, a = []; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) a.push([(i + 0.5) / nx, (j + 0.5) / ny]); return { nx, ny, a }; })();
function shot9(c, L, t) {
  const u = L.u, lt = t - T.s9; bg(c, L, S.black);
  const drift = TER_DRIFT(T.s9);
  const pitch = M.to(t, T.s9 + 0.05, Math.PI / 2, 0.62, { duration: 1.0, bounce: 0 });
  const yaw = M.to(t, T.s9 + 0.05, 0, 0.42, { duration: 1.6, bounce: 0 }) + lt * 0.05;
  const k = 2.3, D = 3.1, f = L.W * 0.78 * (1 + 0.12 * (1 - pitch / (Math.PI / 2)));
  const cy0 = L.H * 0.5 + (1 - pitch / (Math.PI / 2)) * L.H * 0.08;
  const cp = Math.cos(pitch), sp = Math.sin(pitch), cyw = Math.cos(yaw), syw = Math.sin(yaw);
  const list = [];
  for (let n = 0; n < PIN.a.length; n++) {
    const [pu, pv] = PIN.a[n], h = height(pu * 1.78, pv, drift);
    const X = (pu - 0.5) * k * 1.78 / 1.78 * 1.6, Z = (0.5 - pv) * k * 0.9;
    const row = pv; // rise from the near rows (bottom) first
    const rise = M.spring(lt - 0.12 - (1 - row) * 0.45, { duration: 0.55, bounce: 0.12 });
    const Y = h * h * 0.95 * rise;
    const x1 = X * cyw - Z * syw, z1 = X * syw + Z * cyw;
    const proj = (y) => { const sy = y * cp + z1 * sp, d = -y * sp + z1 * cp + D; return [L.W / 2 + f * x1 / d, cy0 - f * sy / d, d]; };
    const b = proj(0), tp = proj(Y);
    list.push([tp[2], b, tp, h]);
  }
  list.sort((a, b) => b[0] - a[0]);
  const band = h => h < 0.3 ? S.verte : h < 0.5 ? S.ochre : h < 0.72 ? S.sienna : S.bone;
  c.lineCap = 'round';
  for (const [d, b, tp, h] of list) {
    const w = u * 0.5 * 3 / d;
    c.strokeStyle = band(h); c.globalAlpha = 0.55; c.lineWidth = w * 0.5;
    c.beginPath(); c.moveTo(b[0], b[1]); c.lineTo(tp[0], tp[1]); c.stroke();
    c.globalAlpha = 1; c.fillStyle = band(h); c.beginPath(); c.arc(tp[0], tp[1], w * 0.95, 0, Math.PI * 2); c.fill();
  }
  c.font = font(S.mono, u * 1.3); c.fillStyle = S.bone; c.textBaseline = 'middle';
  c.fillText(`PITCH ${(pitch * 180 / Math.PI).toFixed(1)}°  YAW ${(yaw * 180 / Math.PI).toFixed(1)}°`, L.safe.l + u * 13, L.H * 0.86);
  c.fillText(`2,304 PINS  ·  PERSPECTIVE DIVIDE  f ${Math.round(f)}`, L.safe.l + u * 13, L.H * 0.86 + u * 2.2);
}

// ---------- kinetic type run ----------
function bigWord(c, L, w, maxH = 0.86) {
  const px = Math.min(L.fit(w, font(S.display, 0, 'bold').replace('0px', '{}px'), L.safe.w * 0.94, L.H * 1.2), L.H * maxH / 0.72);
  c.font = font(S.display, px, 'bold'); c.textBaseline = 'alphabetic';
  return { px, w: c.measureText(w).width };
}
function shot10(c, L, t) {   // PULL: squeegee drags the word on
  const u = L.u, lt = t - T.s10; bg(c, L, S.ochre);
  const { px, w } = bigWord(c, L, 'PULL'), x0 = L.safe.l, by = L.H * 0.5 + px * 0.36;
  const bar = M.to(t, T.s10, L.W * 0.24, L.W + u * 20, { duration: 0.3, bounce: 0 });
  const st = 1 + 0.5 * (1 - M.spring(lt - 0.05, { duration: 0.32, bounce: 0.1 }));
  c.save(); c.beginPath(); c.rect(0, 0, bar, L.H); c.clip();
  c.translate(x0, by); c.scale(st, 1); c.translate(-x0, -by);
  inkText(c, 'PULL', x0, by, [{ col: S.sienna, dx: u * 1.2 * (st - 1) * 4 + u * 0.3, dy: -u * 0.4, op: 'multiply' }, { col: S.black }]);
  c.restore();
  c.fillStyle = S.black; c.fillRect(bar, -10, u * 3.2, L.H + 20);
  c.fillStyle = S.bone; c.fillRect(bar + u * 3.2, -10, u * 0.5, L.H + 20);
}
function shot11(c, L, t) {   // PRESS: whip in, slam, squash
  const u = L.u, lt = t - T.s11; bg(c, L, S.sienna);
  const whip = (1 - M.spring(lt + 0.05, { duration: 0.18, bounce: 0 })) * L.W * 0.9;
  const { px } = bigWord(c, L, 'PRESS'), x0 = L.safe.l, by = L.H * 0.5 + px * 0.36;
  const land = T.s11 + 0.1;
  let s = 1, sy = 1;
  if (t < land) { s = 1 + 0.55 * (1 - (t - T.s11) / 0.1); }
  else { const r = ring(t, land, 0.26, 9, 26); sy = 1 - r; s = 1 + r * 0.25; }
  const shake = ring(t, land, u * 1.5, 14, 50);
  c.save(); c.translate(whip, shake);
  c.translate(L.W / 2, by); c.scale(s, s * sy); c.translate(-L.W / 2, -by);
  const reg = t < land ? 1 : Math.exp(-(t - land) * 9);
  inkText(c, 'PRESS', x0, by, [{ col: S.bone, dx: u * 2 * reg + u * 0.3, dy: u * 1.5 * reg + u * 0.2 }, { col: S.black }]);
  c.restore();
}
function shot12(c, L, t) {   // LIFT: letters peel up on a stagger
  const u = L.u, lt = t - T.s12; bg(c, L, S.verte);
  const { px } = bigWord(c, L, 'LIFT'), x0 = L.safe.l, by = L.H * 0.5 + px * 0.36;
  let x = x0;
  [...'LIFT'].forEach((ch, i) => {
    const lt2 = lt - i * 0.04, p = 0.3 + 0.7 * M.spring(lt2, { duration: 0.28, bounce: 0.1 });
    const vy = lt2 > 0 && lt2 < 0.18 ? 1.35 - 0.35 * (lt2 / 0.18) : 1;
    const y = by + (1 - p) * px * 0.9;
    c.save(); c.beginPath(); c.rect(0, 0, L.W, by + u * 0.5); c.clip();
    c.translate(x, y); c.scale(1 / Math.sqrt(vy), vy); c.translate(-x, -y);
    inkText(c, ch, x, y, [{ col: S.black, dx: u * 0.7, dy: u * 0.9 * (1 - p) + u * 0.3, op: 'multiply', a: 0.85 }, { col: S.bone }]);
    c.restore();
    x += c.measureText(ch).width;
  });
  c.fillStyle = S.bone; c.fillRect(x0, by + u * 1.2, (x - x0) * M.spring(lt, 'snappy'), u * 0.5);
  if (lt < 2 / 60) bg(c, L, S.bone);   // 2-frame ink flash on the cut
}
function shot13(c, L, t) {   // BURN: zoom through, then the burn eats it into the end card
  const u = L.u, lt = t - T.s13; bg(c, L, S.black);
  const z = 1 + 0.6 * (1 - M.spring(lt, { duration: 0.16, bounce: 0 })) + 0.06 * lt;
  const { px } = bigWord(c, L, 'BURN'), x0 = L.safe.l, by = L.H * 0.5 + px * 0.36;
  c.save(); c.translate(L.W / 2, L.H / 2); c.scale(z, z); c.translate(-L.W / 2, -L.H / 2);
  inkText(c, 'BURN', x0, by, [{ col: S.sienna, dx: u * 1.1, dy: u * 0.8 }, { col: S.ochre }]);
  c.restore();
}

// ---------- end card ----------
function shot14(c, L, t) {
  const u = L.u, lt = t - T.s14; bg(c, L, S.sienna);
  const push = 1 + 0.03 * clamp(lt / 1.9);
  c.save(); c.translate(L.W / 2, L.H / 2); c.scale(push, push); c.translate(-L.W / 2, -L.H / 2);
  const cx = L.W * 0.815, cy = L.H * 0.4, R = u * 27;
  const dIn = M.spring(lt - 0.05, { duration: 0.5, bounce: 0.12 });
  const pr = 1 - M.spring(t - T.register + 0.06, { duration: 0.18, bounce: 0.15 });
  const off = [[0, 0], [-5 * u * pr, 4 * u * pr], [6 * u * pr, -4 * u * pr]];
  c.save(); c.translate(cx, cy); c.scale(dIn, dIn); c.translate(-cx, -cy);
  disc(c, L, t, cx, cy, R, off, S.ochre, S.black, S.bone, 0.05 * G.pulse(t, 0.14));
  c.restore();
  // CLAUDE lands letter by letter, passes snap into register on T.register
  const px = L.H * 0.42, x0 = L.safe.l + u * 1, by = L.H * 0.64;
  c.font = font(S.display, px, 'bold'); c.textBaseline = 'alphabetic';
  let x = x0;
  [...'CLAUDE'].forEach((ch, i) => {
    const p = M.spring(lt - 0.12 - i * 0.05, M.S.heavy), y = by - (1 - p) * px * 0.35;
    c.save(); c.globalAlpha = clamp(p * 4);
    inkText(c, ch, x, y, [{ col: S.bone, dx: u * 1.6 * pr + u * 0.35, dy: -u * 1.2 * pr - u * 0.1 }, { col: S.black }]);
    c.restore(); x += c.measureText(ch).width;
  });
  const sub = M.spring(lt - 0.45, M.S.heavy);
  c.save(); c.beginPath(); c.rect(0, by + u * 1, L.W, u * 9); c.clip();
  c.font = font(S.slab, u * 7); c.fillStyle = S.bone;
  c.fillText('motion design', x0 + u * 0.5, by + u * 8.2 + (1 - sub) * u * 9);
  c.restore();
  const mp = clamp((lt - 0.7) / 0.15);
  c.globalAlpha = mp; c.font = font(S.mono, u * 1.45); c.fillStyle = S.black; c.textBaseline = 'middle';
  c.fillText('REEL 2026  ·  SEVEN PULLS  ·  SEVEN CRAFTS  ·  ONE NAME IN REGISTER', x0 + u * 0.6, by + u * 13.5);
  c.globalAlpha = 1;
  c.restore();
}

// ---------- HUD: the print sheet's furniture, outside the camera ----------
function chapOf(t) { let k = 's1'; for (const [s] of SHOTS) if (t >= T[s] && CHAP[s]) k = s; else if (t >= T[s] && !CHAP[s]) { /* morph shots keep s4 */ } return k; }
function hud(c, L, t) {
  const u = L.u, key = chapOf(t), ch = CHAP[key], col = ch.hud, m = u * 3.2;
  c.save(); c.globalAlpha = 0.88; c.strokeStyle = col; c.fillStyle = col; c.lineWidth = 1.5;
  // crop marks (gapped, outside the trim)
  c.beginPath();
  for (const [x, y, sx, sy] of [[m, m, 1, 1], [L.W - m, m, -1, 1], [m, L.H - m, 1, -1], [L.W - m, L.H - m, -1, -1]]) {
    c.moveTo(x - sx * u * 2.4, y); c.lineTo(x - sx * u * 0.6, y); c.moveTo(x, y - sy * u * 2.4); c.lineTo(x, y - sy * u * 0.6);
  }
  c.stroke();
  // registration targets mid-left/right; they jolt on slams
  const jol = ring(t, T.slamA, u * 0.6, 12, 40) + ring(t, T.slamB, u * 0.6, 12, 40) + ring(t, T.register, u * 0.6, 12, 40);
  for (const x of [u * 2.4, L.W - u * 2.4]) {
    const y = L.H / 2 + jol; c.beginPath(); c.arc(x, y, u * 0.9, 0, Math.PI * 2); c.moveTo(x - u * 1.6, y); c.lineTo(x + u * 1.6, y); c.moveTo(x, y - u * 1.6); c.lineTo(x, y + u * 1.6); c.stroke();
    c.beginPath(); c.arc(x, y, u * 0.35, 0, Math.PI * 2); c.fill();
  }
  c.font = font(S.mono, u * 1.15); c.textBaseline = 'middle'; c.letterSpacing = '0.08em';
  const ty = m + u * 0.1;
  c.fillText('CLAUDE  /  MOTION REEL 2026', m + u * 3, ty);
  c.textAlign = 'right';
  c.fillText(`PULL ${String(ch.n).padStart(2, '0')}/07  ·  ${ch.ink}`, L.W - m - u * 3, ty);
  c.textAlign = 'left';
  c.fillText(`${String(ch.n).padStart(2, '0')} — ${ch.craft}`, m + u * 3, ty + u * 2.2);
  // timecode + frame
  const f = Math.floor(t * 60 + 1e-6), s = Math.floor(t), fr = f % 60;
  const by = L.H - m;
  c.fillText(`00:00:${String(s).padStart(2, '0')}:${String(fr).padStart(2, '0')}  F${String(f).padStart(3, '0')}`, m + u * 3, by);
  c.textAlign = 'right'; c.fillText('126 BPM', L.W - m - u * 5.2, by); c.textAlign = 'left';
  const pip = G.pulse(t, 0.1);
  c.beginPath(); c.arc(L.W - m - u * 3.8, by, u * (0.35 + 0.35 * pip), 0, Math.PI * 2); c.fill();
  // ink swatches: inks pulled so far filled
  const sw = u * 1.5, sx0 = L.W / 2 - (7 * sw * 1.5) / 2;
  for (let i = 0; i < 7; i++) {
    const x = sx0 + i * sw * 1.5, y = by - sw / 2, done = i < ch.n;
    if (done) { c.globalAlpha = 1; c.fillStyle = SWATCH[i]; c.fillRect(x, y, sw, sw); }
    c.globalAlpha = 0.88; c.strokeStyle = col; c.strokeRect(x, y, sw, sw);
  }
  // pass progress rule
  c.globalAlpha = 0.35; c.fillRect(m + u * 3, by - u * 2.2, L.W - 2 * m - u * 6, 1.5);
  c.globalAlpha = 0.95; c.fillRect(m + u * 3, by - u * 2.2 - 1, (L.W - 2 * m - u * 6) * (t / T.end), 3.5);
  c.restore(); c.letterSpacing = '0px';
}

// ---------- grain ----------
function grain(c, L, t) {
  const f = Math.floor(t * 30), ox = Math.floor(M.hash(f) * 512), oy = Math.floor(M.hash(f + 0.5) * 512);
  c.save(); c.globalCompositeOperation = 'multiply'; c.globalAlpha = 0.09;
  for (let y = -oy; y < L.H; y += 512) for (let x = -ox; x < L.W; x += 512) c.drawImage(GRAIN, x, y);
  c.globalCompositeOperation = 'screen'; c.globalAlpha = 0.035;
  for (let y = -((oy * 7) % 512); y < L.H; y += 512) for (let x = -((ox * 3) % 512); x < L.W; x += 512) c.drawImage(GRAIN, x, y);
  c.restore();
}

// ---------- dispatcher with the cross-cut transitions ----------
function draw(c, L, t) {
  if (t < T.s2) return shot1(c, L, t);
  if (t < T.s3) return shot2(c, L, t);
  if (t < T.s4) return shot3(c, L, t);
  if (t < T.s8) return shotMorph(c, L, t);
  if (t < T.s9) return shot8(c, L, t);
  if (t < T.s10) return shot9(c, L, t);
  if (t < T.s11) return shot10(c, L, t);
  if (t < T.s12) return shot11(c, L, t);
  if (t < T.s13) return shot12(c, L, t);
  if (t < T.s14) return shot13(c, L, t);
  return shot14(c, L, t);
}

scene((t, L) => {
  const c = L.ctx;
  // S1 -> S2: burn out from the disc centre, centred on the cut
  const b1 = [T.s2 - 0.22, T.s2 + 0.2], b2 = [T.s14 - 0.26, T.s14 + 0.2], sq = [T.s3 - 0.16, T.s3 + 0.14];
  if (t >= b1[0] && t < b1[1]) {
    shot2(c, L, Math.max(t, T.s2));
    burn(c, L, (t - b1[0]) / (b1[1] - b1[0]), oc => shot1(oc, L, Math.min(t, T.s2 - 1e-4)), 'center', 0.66, 0.5, 3);
  } else if (t >= b2[0] && t < b2[1]) {
    shot14(c, L, Math.max(t, T.s14));
    burn(c, L, (t - b2[0]) / (b2[1] - b2[0]), oc => shot13(oc, L, Math.min(t, T.s14 - 1e-4)), 'up', 0, 0, 9);
  } else if (t >= sq[0] && t < sq[1]) {
    // squeegee: shot 3 is pulled on behind a black blade moving left to right
    const p = (t - sq[0]) / (sq[1] - sq[0]), bx = lerp(-L.u * 8, L.W + L.u * 8, p * p * (3 - 2 * p));
    shot2(c, L, Math.min(t, T.s3 - 1e-4));
    c.save(); c.beginPath(); c.rect(0, 0, bx, L.H); c.clip(); shot3(c, L, Math.max(t, T.s3)); c.restore();
    c.save(); c.fillStyle = S.black; c.fillRect(bx - L.u * 3, -10, L.u * 3, L.H + 20); c.globalAlpha = 0.6; c.fillStyle = S.sienna; c.fillRect(bx - L.u * 6, -10, L.u * 3, L.H + 20); c.restore();
  } else draw(c, L, t);
  grain(c, L, t);
  hud(c, L, t);
});
