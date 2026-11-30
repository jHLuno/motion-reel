// carousel-3d: GL.carousel, eight app cards with real content on a ring in a studio. The ring steps one card per
// beat pair on a heavy spring, the camera pushes in at 3 %/s from slightly above, focus sits on the front card,
// a light sweep crosses on the last step, and the hero card ends centred over its floor reflection.
const STYLE = {
  bgInner: '#1a1a1f', bgOuter: '#060608', ink: '#f4f2ec', dim: '#8d8a84', accent: '#ff6a2b',
  font: '"SF Pro Display", "Helvetica Neue", Helvetica, Arial, sans-serif', mono: '"SF Mono", Menlo, monospace',
};
const G = B.grid({ bpm: VIDEO.bpm, duration: VIDEO.duration });
const T = { open: 0, steps: [G.at(2), G.at(4), G.at(6), G.at(8)], sweep: G.at(8), title: G.at(9), end: VIDEO.duration };
shot(T.open, 'ring');
T.steps.forEach(s => cue(s, 'whoosh', { vol: 0.5 }));

// ---- card faces: real content, painted once at 900 px per unit ----
const F = (w, px, fam = STYLE.font) => `${w} ${px}px ${fam}`;
const round = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
const CARDS = [
  (g, w, h, u) => { // revenue
    g.fillStyle = '#0f1013'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#8d8a84'; g.font = F(500, u * 4.2); g.fillText('Revenue · this week', u * 7, u * 12);
    g.fillStyle = '#f4f2ec'; g.font = F(700, u * 13); g.letterSpacing = `${-u * 0.4}px`; g.fillText('$48,210', u * 7, u * 30); g.letterSpacing = '0px';
    g.fillStyle = '#3ddc84'; g.font = F(600, u * 4.4); g.fillText('▲ 12.4 %', u * 7, u * 39);
    const pts = [42, 48, 44, 57, 53, 66, 61, 74, 70, 83, 79, 92], x0 = u * 7, x1 = w - u * 7, y0 = h - u * 10, sc = u * 0.42;
    const P = pts.map((v, i) => [x0 + (x1 - x0) * i / (pts.length - 1), y0 - v * sc]);
    const gr = g.createLinearGradient(0, y0 - 92 * sc, 0, y0); gr.addColorStop(0, 'rgba(61,220,132,0.35)'); gr.addColorStop(1, 'rgba(61,220,132,0)');
    g.beginPath(); g.moveTo(P[0][0], y0); P.forEach(p => g.lineTo(...p)); g.lineTo(x1, y0); g.fillStyle = gr; g.fill();
    g.beginPath(); P.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.strokeStyle = '#3ddc84'; g.lineWidth = u * 0.8; g.lineJoin = 'round'; g.stroke();
    g.fillStyle = '#f4f2ec'; g.beginPath(); g.arc(...P[P.length - 1], u * 1.4, 0, 7); g.fill();
    g.fillStyle = '#5c5a56'; g.font = F(500, u * 3.4); ['M', 'T', 'W', 'T', 'F', 'S', 'S'].forEach((d, i) => g.fillText(d, x0 + (x1 - x0 - u * 2) * i / 6, h - u * 3.5));
  },
  (g, w, h, u) => { // music
    const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#2a1840'); gr.addColorStop(1, '#0d0a14'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    const a = g.createLinearGradient(u * 7, u * 7, w - u * 7, w - u * 7); a.addColorStop(0, '#ff6a2b'); a.addColorStop(0.55, '#c43d6b'); a.addColorStop(1, '#4b2c8f');
    round(g, u * 7, u * 7, w - u * 14, w - u * 14, u * 3); g.fillStyle = a; g.fill();
    g.fillStyle = 'rgba(255,255,255,0.9)'; g.beginPath(); g.arc(w / 2, u * 7 + (w - u * 14) / 2, u * 9, 0, 7); g.fill();
    g.fillStyle = '#c43d6b'; g.beginPath(); g.arc(w / 2, u * 7 + (w - u * 14) / 2, u * 2.4, 0, 7); g.fill();
    const ty = w + u * 4; g.fillStyle = '#f4f2ec'; g.font = F(700, u * 6); g.fillText('Night Drive', u * 7, ty);
    g.fillStyle = '#a49cb8'; g.font = F(500, u * 4); g.fillText('Lumen Avenue', u * 7, ty + u * 6.5);
    g.fillStyle = 'rgba(255,255,255,0.18)'; round(g, u * 7, ty + u * 12, w - u * 14, u * 1, u * 0.5); g.fill();
    g.fillStyle = '#f4f2ec'; round(g, u * 7, ty + u * 12, (w - u * 14) * 0.38, u * 1, u * 0.5); g.fill();
    g.fillStyle = '#a49cb8'; g.font = F(500, u * 3.2); g.fillText('1:24', u * 7, ty + u * 18); g.textAlign = 'right'; g.fillText('3:41', w - u * 7, ty + u * 18); g.textAlign = 'left';
  },
  (g, w, h, u) => { // calendar
    g.fillStyle = '#f4f2ec'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#ff3b30'; g.font = F(700, u * 4.2); g.fillText('THURSDAY', u * 7, u * 12);
    g.fillStyle = '#141418'; g.font = F(300, u * 20); g.fillText('14', u * 6, u * 33);
    [['9:30', 'Design review', '#6d5dfc', 2], ['12:00', 'Lunch with Aru', '#3ddc84', 1.4], ['16:00', 'Launch film cut', '#ff6a2b', 2.2]].forEach(([tm, ev, c, hh], i) => {
      const y = u * (44 + i * 17); g.fillStyle = '#8d8a84'; g.font = F(500, u * 3.4); g.fillText(tm, u * 7, y + u * 4);
      g.fillStyle = c + '22'; round(g, u * 22, y, w - u * 29, u * 6 * hh, u * 1.6); g.fill(); g.fillStyle = c; round(g, u * 22, y, u * 1.1, u * 6 * hh, u * 0.5); g.fill();
      g.fillStyle = '#141418'; g.font = F(600, u * 3.8); g.fillText(ev, u * 25.5, y + u * 5);
    });
  },
  (g, w, h, u) => { // messages
    g.fillStyle = '#0d0e11'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#f4f2ec'; g.font = F(700, u * 5); g.fillText('Dana', u * 7, u * 12); g.fillStyle = '#3ddc84'; g.beginPath(); g.arc(u * 21, u * 10.4, u * 1, 0, 7); g.fill();
    const msgs = [[0, 'is the cut ready?'], [1, 'rendering the last shot'], [1, 'two minutes'], [0, 'send it straight to me'], [0, '🔥']];
    let y = u * 22; g.font = F(500, u * 3.9);
    msgs.forEach(([me, s]) => { const tw = g.measureText(s).width, bw = tw + u * 7, x = me ? w - u * 6 - bw : u * 6;
      g.fillStyle = me ? '#2f7bff' : '#24262c'; round(g, x, y, bw, u * 8, u * 4); g.fill(); g.fillStyle = '#f4f2ec'; g.fillText(s, x + u * 3.5, y + u * 5.3); y += u * 10.5; });
  },
  (g, w, h, u) => { // weather
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#2f7bff'); gr.addColorStop(1, '#79b8ff'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = '#fff'; g.font = F(600, u * 5); g.fillText('Almaty', u * 7, u * 12);
    g.font = F(200, u * 30); g.fillText('18°', u * 5, u * 44);
    g.font = F(500, u * 4); g.globalAlpha = 0.85; g.fillText('Clear · H 21° L 9°', u * 7, u * 53); g.globalAlpha = 1;
    g.fillStyle = 'rgba(255,255,255,0.16)'; round(g, u * 5, h - u * 30, w - u * 10, u * 25, u * 3); g.fill();
    ['Now', '14', '15', '16', '17'].forEach((tm, i) => { const x = u * 11 + i * (w - u * 22) / 4; g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = F(500, u * 3.2); g.fillText(tm, x, h - u * 22);
      g.fillStyle = '#ffd23f'; g.beginPath(); g.arc(x, h - u * 15, u * 2.2, 0, 7); g.fill(); g.fillStyle = '#fff'; g.font = F(600, u * 3.6); g.fillText(`${18 + (i < 3 ? i : 4 - i)}°`, x, h - u * 7.5); });
    g.textAlign = 'left';
  },
  (g, w, h, u) => { // tasks
    g.fillStyle = '#f4f2ec'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#141418'; g.font = F(700, u * 6.5); g.fillText('Launch', u * 7, u * 15); g.fillStyle = '#8d8a84'; g.font = F(500, u * 3.6); g.fillText('3 of 5 done', u * 7, u * 22);
    [['Write the brief', 1], ['Storyboard 3 versions', 1], ['Pick the music', 1], ['Render final cut', 0], ['Post at 18:00', 0]].forEach(([s, done], i) => {
      const y = u * (34 + i * 12); g.lineWidth = u * 0.6; g.strokeStyle = done ? '#ff6a2b' : '#c9c6bf'; g.fillStyle = done ? '#ff6a2b' : 'transparent';
      g.beginPath(); g.arc(u * 10, y, u * 2.6, 0, 7); done ? g.fill() : g.stroke();
      if (done) { g.strokeStyle = '#fff'; g.lineWidth = u * 0.6; g.beginPath(); g.moveTo(u * 8.8, y); g.lineTo(u * 9.8, y + u * 1); g.lineTo(u * 11.4, y - u * 1); g.stroke(); }
      g.fillStyle = done ? '#a8a49c' : '#141418'; g.font = F(500, u * 4); g.fillText(s, u * 16, y + u * 1.4);
      if (done) { const tw = g.measureText(s).width; g.fillRect(u * 16, y, tw, u * 0.35); }
    });
  },
  (g, w, h, u) => { // code
    g.fillStyle = '#15161a'; g.fillRect(0, 0, w, h);
    [['#ff5f57', 0], ['#febc2e', 1], ['#28c840', 2]].forEach(([c, i]) => { g.fillStyle = c; g.beginPath(); g.arc(u * (8 + i * 4.5), u * 8, u * 1.4, 0, 7); g.fill(); });
    g.fillStyle = '#6b6a70'; g.font = F(500, u * 3.2, STYLE.mono); g.fillText('scene.js', u * 24, u * 9);
    const lines = [[['const ', '#c678dd'], ['ring', '#f4f2ec'], [' = GL.', '#abb2bf'], ['carousel', '#61afef'], ['({', '#abb2bf']],
      [['  n: ', '#abb2bf'], ['8', '#d19a66'], [',', '#abb2bf']], [['  radius: ', '#abb2bf'], ['2.4', '#d19a66'], [',', '#abb2bf']], [['  draw: ', '#abb2bf'], ['paintCard', '#61afef'], [',', '#abb2bf']], [['});', '#abb2bf']], [['', '']],
      [['scene', '#61afef'], ['((t) => {', '#abb2bf']], [['  ring.', '#abb2bf'], ['update', '#61afef'], ['(spin(t));', '#abb2bf']], [['  S.', '#abb2bf'], ['render', '#61afef'], ['(t);', '#abb2bf']], [['});', '#abb2bf']]];
    g.font = F(500, u * 3.6, STYLE.mono);
    lines.forEach((ln, i) => { let x = u * 7; g.fillStyle = '#4a4950'; g.fillText(String(i + 1).padStart(2, ' '), u * 2, u * (22 + i * 7)); ln.forEach(([s, c]) => { g.fillStyle = c; g.fillText(s, x, u * (22 + i * 7)); x += g.measureText(s).width; }); });
  },
  (g, w, h, u) => { // photo
    const sky = g.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, '#ffb38a'); sky.addColorStop(0.55, '#ff6a2b'); sky.addColorStop(1, '#5a1f2e'); g.fillStyle = sky; g.fillRect(0, 0, w, h);
    g.fillStyle = '#fff3d6'; g.beginPath(); g.arc(w * 0.62, h * 0.48, u * 11, 0, 7); g.fill();
    [['#7a2b3a', 0.62, 0.3], ['#4a1a28', 0.72, 0.5], ['#2a0f18', 0.84, 0.8]].forEach(([c, y, f]) => { g.fillStyle = c; g.beginPath(); g.moveTo(0, h);
      for (let x = 0; x <= w; x += w / 40) g.lineTo(x, h * y - Math.sin(x / w * 7 + f * 5) * u * 5 - Math.sin(x / w * 17 + f) * u * 2); g.lineTo(w, h); g.fill(); });
    g.fillStyle = 'rgba(0,0,0,0.35)'; round(g, u * 5, h - u * 17, w - u * 10, u * 12, u * 3); g.fill();
    g.fillStyle = '#fff'; g.font = F(600, u * 4.2); g.fillText('Charyn Canyon', u * 9, h - u * 9.5); g.font = F(500, u * 3); g.globalAlpha = 0.75; g.textAlign = 'right'; g.fillText('19:42', w - u * 9, h - u * 9.5); g.textAlign = 'left'; g.globalAlpha = 1;
  },
];

const S = GL.scene({ L, env: 'studio', overlay: true, background: { inner: STYLE.bgInner, outer: STYLE.bgOuter, center: [0.5, 0.5], radius: 0.95 },
  bloom: { strength: 0.3, threshold: 1.2 }, grain: { amount: 0.04 }, vignette: 0.3, dof: { focus: 4, aperture: 0.05, maxBlur: 10 }, exposure: 1.0, scale: 1.25 });
const RING = GL.carousel({ n: 8, w: 0.9, h: 1.2, radius: 1.95, px: 900, draw: (g, i, w, h) => CARDS[i](g, w, h, w / 100) });
S.root.add(RING.group);
S.scene.fog = new GL.THREE.Fog('#141418', 4.4, 6.6);   // far cards and their backs sink into the dark
S.floor({ y: -0.64, reflect: 0.3, fade: 2.2 });

scene((t, L) => {
  const c = L.ctx, u = L.u;
  // ring: one card per step on a heavy spring, plus a slow constant drift so it never sits dead
  const keys = [[0, 0]]; T.steps.forEach((s, k) => keys.push([s - 0.25, -(k + 1) * RING.step, { duration: 0.9, bounce: 0.02 }]));
  const angle = M.track(t, keys) - 0.006 * (t - T.end);   // drift lands at 0 offset on the last frame
  RING.update(angle, t);
  // camera: slightly above, pushing in 3 %/s, entering moving, landing over the last second
  const d = GL.move.push(t, { t0: -1, t1: T.end, land: 1.2, d0: 4.1, rate: 0.03 });
  const yaw = GL.move.arc(t, { t0: -1, deg0: -6, degPerSec: 1.2 });
  S.look(GL.move.orbit([0, 0.05, 0], yaw, 0.12, d), [0, -0.02, -0.2]);
  S.focus(S.project(RING.cards[RING.front(angle)].card).depth, 0.05);
  S.sweep(M.lerp(-1.4, 1.4, M.win(t, T.sweep - 0.4, T.sweep + 1.0)), { intensity: 0.6, height: 0.8 });
  // 2D: a small label and the title on the last beats
  c.font = `500 ${u * 1.5}px ${STYLE.mono}`; c.fillStyle = STYLE.dim; c.letterSpacing = `${u * 0.15}px`;
  c.fillText('GL.carousel  ·  8 CARDS  ·  REAL 3D', L.safe.l, L.safe.t + u * 1.5); c.letterSpacing = '0px';
  const p = M.spring(t - T.title, M.S.heavy);
  if (p > 0) { c.save(); c.beginPath(); c.rect(0, L.safe.b - u * 7, L.W, u * 8); c.clip(); c.font = `600 ${u * 4.4}px ${STYLE.font}`; c.fillStyle = STYLE.ink; c.textAlign = 'center';
    c.fillText('Everything you open, in one place.', L.W / 2, L.safe.b - u * 1 + (1 - p) * u * 6); c.restore(); }
  S.render(t);
});
