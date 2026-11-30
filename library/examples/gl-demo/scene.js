// gl-demo: a 10 s product hero built on lib/gl.js. A phone made from geometry, lit by a studio rig, revealed by a
// light sweep, exploded on a bar line with callouts anchored to the 3D parts, a rack focus through the layers, a snap
// home that wakes the screen, and a lockup over a floor reflection. Type lives in the 2D layer, composited inside the
// GL post chain (overlay: true) so it shares the grain.
// Order inside a frame: paint the 2D layer first, set every 3D transform from t, then S.render(t).

const STYLE = {
  bgInner: '#17181c', bgOuter: '#060709',
  ink: '#ece9e2', dim: '#8d8a84', hair: 'rgba(236,233,226,0.45)', accent: '#ffad5c',
  metal: '#9d978d', back: '#25292e',
  font: '"Helvetica Neue", Helvetica, Arial, sans-serif', mono: '"SF Mono", Menlo, monospace',
};

const G = B.grid({ bpm: VIDEO.bpm, duration: VIDEO.duration });   // 96 bpm: a bar is 2.5 s
const T = {
  open: 0, title: G.at(1.5),
  exploded: G.bar(1), callouts: G.at(5), rack: G.at(6.4), retract: G.at(7.6), snap: G.bar(2),
  words: G.at(8.6), lockup: G.bar(3), name: G.at(12.5), end: VIDEO.duration,
};
shot(T.open, 'sweep reveal'); shot(T.exploded, 'exploded'); shot(T.snap, 'snap + wake'); shot(T.lockup, 'lockup');
cue(T.exploded, 'whoosh'); cue(T.snap, 'hit', { vol: 0.8 }); cue(T.lockup, 'hit', { vol: 0.4 });

const S = GL.scene({
  L, env: 'studio', overlay: true, background: { inner: STYLE.bgInner, outer: STYLE.bgOuter, center: [0.5, 0.56], radius: 0.95 },
  bloom: { strength: 0.42, threshold: 1.1 }, grain: { amount: 0.05 }, vignette: 0.28, ca: 1.2,
  dof: { focus: 5, aperture: 0.0, maxBlur: 12 }, exposure: 0.95,
});
const P = GL.models.phone({ metal: STYLE.metal, back: STYLE.back, backRoughness: 0.24 });
S.root.add(P.group);
S.floor({ y: -1.05, reflect: 0.2, fade: 2.6 });

// ---- the screen: a lock screen painted from t (sRGB canvas -> emissive map) ----
function paintScreen(t) {
  const c = P.screenCanvas.getContext('2d'), w = P.screenCanvas.width, h = P.screenCanvas.height, u = w / 100;
  c.reset();
  const g = c.createRadialGradient(w * 0.3, h * 0.78, 0, w * 0.3, h * 0.78, h * 0.8);
  g.addColorStop(0, '#5a3418'); g.addColorStop(0.45, '#1b1420'); g.addColorStop(1, '#07080c');
  c.fillStyle = g; c.fillRect(0, 0, w, h);
  const on = M.clamp((t - T.snap) / 0.6);
  c.fillStyle = STYLE.ink; c.textAlign = 'center'; c.textBaseline = 'alphabetic';
  c.font = `200 ${u * 26}px ${STYLE.font}`; c.letterSpacing = `${-u * 0.8}px`;
  c.fillText('9:41', w / 2, h * 0.24);
  c.font = `500 ${u * 4.6}px ${STYLE.font}`; c.letterSpacing = '0px'; c.globalAlpha = 0.75;
  c.fillText('Friday 12 April', w / 2, h * 0.115); c.globalAlpha = 1;
  // a ring that fills after the wake
  const p = M.to(t, T.snap + 0.25, 0, 0.72, 'heavy'), cx = w / 2, cy = h * 0.62, r = u * 17;
  c.lineWidth = u * 2.6; c.lineCap = 'round';
  c.strokeStyle = 'rgba(255,255,255,0.12)'; c.beginPath(); c.arc(cx, cy, r, 0, Math.PI * 2); c.stroke();
  c.strokeStyle = STYLE.accent; c.beginPath(); c.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * p * on); c.stroke();
  c.font = `300 ${u * 9}px ${STYLE.font}`; c.textBaseline = 'middle'; c.fillStyle = STYLE.ink;
  c.fillText(`${Math.round(p * on * 100)}`, cx, cy);
  // rounded display corners
  c.globalCompositeOperation = 'destination-in'; c.beginPath(); c.roundRect(0, 0, w, h, u * 13); c.fillStyle = '#000'; c.fill();
  c.globalCompositeOperation = 'source-over';
  P.screenTexture.needsUpdate = true;
}

// ---- 2D helpers ----
function font(c, px, weight, fam = STYLE.font, ls = 0) { c.font = `${weight} ${px}px ${fam}`; c.letterSpacing = `${ls * px}px`; }
// a line of type rising out of a mask on a spring
function rise(c, text, x, y, px, t0, t, o = {}) {
  const p = M.spring(t - t0, o.preset ? M.S[o.preset] : M.S.base);
  if (p <= 0) return;
  c.save(); c.beginPath(); c.rect(x - px * 0.2 - (o.align === 'center' ? 2000 : 0), y - px * 1.05, 4000, px * 1.35); c.clip();
  c.globalAlpha = o.alpha ?? 1; c.fillText(text, x, y + (1 - p) * px * 1.15); c.restore();
}
function label(c, L, text, x, y, t0, t) {
  const u = L.u; font(c, u * 2.1, 500, STYLE.mono, 0.14); c.fillStyle = STYLE.dim; c.textBaseline = 'alphabetic';
  rise(c, text, x, y, u * 2.1, t0, t, { preset: 'snappy' });
}

// ---- shots ----
function shotSweep(t, L) {
  const c = L.ctx, u = L.u;
  label(c, L, 'HALO  —  01  FORM', L.safe.l, L.safe.t + u * 2, -1, t);
  font(c, u * 11, 300, STYLE.font, -0.03); c.fillStyle = STYLE.ink;
  rise(c, 'Light,', L.safe.l, L.safe.b - u * 16, u * 11, T.title, t, { preset: 'heavy' });
  rise(c, 'held.', L.safe.l, L.safe.b - u * 4, u * 11, T.title + 0.08, t, { preset: 'heavy' });
  // back of the phone, turning slowly; the camera pushes in; a light strip crosses
  P.group.rotation.set(0.05, GL.move.turntable(t, { deg0: 158, degPerSec: 9 }), 0.04);
  const d = GL.move.push(t, { d0: 4.9, rate: 0.05 });
  S.look(GL.move.orbit([0, 0.05, 0], 0, 0.06, d), [0, 0.08, 0]);
  S.sweep(M.lerp(-1.3, 1.3, M.win(t, 0.15, 2.4)));
  S.focus(d, 0);
  GL.explode(t, P.parts, { at: 99 });
}

// [part, label, anchor point in the part's own space]
const CALLOUTS = [['display', 'CERAMIC GLASS FRONT', [0.3, 0.62, 0]], ['board', 'LOGIC, 3 NM', [0.2, 0.05, 0.01]], ['battery', 'CELL  5 000 MAH', [0.2, -0.1, 0]],
  ['frame', 'TITANIUM BAND', [0.37, -0.45, 0]], ['back', 'FROSTED BACK', [0.25, -0.62, 0]], ['camera', 'TRIPLE CAMERA', [0.08, 0, 0]]];
function shotExploded(t, L) {
  const c = L.ctx, u = L.u;
  // object: 3/4 front, layers fan out along its thickness; snap home on the bar
  // turns toward the viewer as it wakes: the one move that is not constant, and it lands with the snap
  const turn = M.to(t, T.snap + 0.05, 0, -38, 'heavy');
  P.group.rotation.set(-0.1, GL.move.turntable(t, { t0: T.exploded, deg0: 52 + turn, degPerSec: 4 }), 0.02);
  GL.explode(t, P.parts, { at: T.exploded - 0.12, back: T.snap, stagger: 0.05, amount: 0.62 });
  const d = GL.move.push(t, { t0: T.exploded, d0: 8.6, rate: 0.045 });
  const yaw = GL.move.arc(t, { t0: T.exploded, deg0: -14, degPerSec: 2 });
  S.look(GL.move.orbit([0, 0, 0], yaw, 0.2, d), [0.08, -0.02, 0]);
  // rack focus: front layers sharp, then the back; opens up only while the layers are apart
  const ap = M.to(t, T.exploded + 0.2, 0, 0.09, 'heavy') - M.to(t, T.snap - 0.15, 0, 0.09, 'snappy');
  const near = S.project(P.parts.display).depth, far = S.project(P.parts.camera).depth;
  S.focus(M.to(t, T.rack, near, far, 'heavy'), Math.max(0, ap));
  S.sweep(null);
  // callouts: a dot on the part, a hairline to a column at the right, the name rising
  const col = L.safe.r - u * 30, show = M.clamp((T.retract + 0.2 - t) / 0.2);
  S.scene.updateMatrixWorld();
  const pts = CALLOUTS.map(([k, txt, a], i) => ({ k, txt, i, ...S.project(P.parts[k].localToWorld(new GL.THREE.Vector3(...a))) })).sort((a, b) => a.y - b.y);
  let lastY = -1e9; for (const p of pts) { p.ly = Math.max(p.y, lastY + u * 6.5); lastY = p.ly; }
  for (const p of pts) {
    const t0 = T.callouts + p.i * 0.09, grow = M.spring(t - t0, M.S.base) * show;
    if (grow <= 0.001) continue;
    c.strokeStyle = STYLE.hair; c.lineWidth = Math.max(1, u * 0.14); c.globalAlpha = Math.min(1, grow * 1.5);
    const ex = M.lerp(p.x, col - u * 1.5, grow), ey = M.lerp(p.y, p.ly, grow);
    c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(ex, ey); c.stroke();
    c.fillStyle = STYLE.ink; c.beginPath(); c.arc(p.x, p.y, u * 0.55, 0, Math.PI * 2); c.fill();
    c.globalAlpha = show;
    font(c, u * 2.1, 500, STYLE.mono, 0.12); c.fillStyle = STYLE.ink; c.textBaseline = 'middle';
    if (grow > 0.6) rise(c, p.txt, col, ey + u * 0.75, u * 2.1, t0 + 0.12, t, { preset: 'snappy' });
    c.globalAlpha = 1;
  }
  label(c, L, 'HALO  —  02  INSIDE', L.safe.l, L.safe.t + u * 2, T.exploded + 0.1, t);
  // after the snap: three words on the beats
  font(c, u * 8.4, 300, STYLE.font, -0.025); c.fillStyle = STYLE.ink; c.textBaseline = 'alphabetic';
  ['Glass.', 'Titanium.', 'Nothing else.'].forEach((w, i) => rise(c, w, L.safe.l, L.safe.b - u * (21 - i * 9.5), u * 8.4, T.words + G.at(i) - G.at(0), t, { preset: 'heavy', alpha: i === 2 ? 1 : 0.62 }));
  // the wake: screen on with a short over-exposure that the bloom carries
  const wake = M.to(t, T.snap + 0.03, 0, 1.25, 'snappy'), flash = t > T.snap ? Math.exp(-(t - T.snap - 0.03) / 0.09) * M.clamp((t - T.snap) / 0.03) : 0;
  P.screenMat.emissiveIntensity = wake + flash * 1.2;
  S.set({ bloom: 0.42 + flash * 0.5 });
}

function shotLockup(t, L) {
  const c = L.ctx, u = L.u;
  P.group.rotation.set(0, GL.move.turntable(t, { t0: T.lockup, deg0: -16, degPerSec: 3.2 }), 0);
  GL.explode(t, P.parts, { at: 99 });
  P.group.position.y = 0.22;
  const d = GL.move.push(t, { t0: T.lockup, t1: T.end, land: 1.2, d0: 5.6, rate: 0.035 });
  S.look(GL.move.orbit([0, 0.05, 0], 0, 0.045, d), [0, -0.12, 0]);
  S.focus(d, 0);
  S.sweep(M.lerp(1.3, -1.3, M.win(t, T.lockup + 0.4, T.lockup + 2.1)), { intensity: 0.07, height: 2.2 });
  P.screenMat.emissiveIntensity = 1.25; S.set({ bloom: 0.42 });
  font(c, u * 15, 200, STYLE.font, -0.035); c.fillStyle = STYLE.ink; c.textAlign = 'center'; c.textBaseline = 'alphabetic';
  rise(c, 'Halo', L.W / 2, L.safe.b - u * 7, u * 15, T.name, t, { preset: 'heavy', align: 'center' });
  font(c, u * 2.1, 500, STYLE.mono, 0.16); c.fillStyle = STYLE.dim;
  rise(c, 'FROM 12 . 04', L.W / 2, L.safe.b + u * 1, u * 2.1, T.name + 0.35, t, { preset: 'snappy', align: 'center' });
  c.textAlign = 'left';
}

scene((t, L) => {
  P.group.position.set(0, 0, 0); P.screenMat.emissiveIntensity = 0; S.set({ bloom: 0.42 });
  paintScreen(t);
  if (t < T.exploded) shotSweep(t, L);
  else if (t < T.lockup) shotExploded(t, L);
  else shotLockup(t, L);
  S.render(t);
});
