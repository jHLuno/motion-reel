// scene.js: THE FILM. Replace everything below with the film from SPEC.md; keep the structure.
//
// Structure that keeps a film editable:
//   1. STYLE: the style guide's tokens, pasted verbatim (palette, type, texture). Nothing else picks a colour or font.
//   2. T: every time in the film, named, on the beat grid. Shots, cues and animations read from T, so moving one cut
//      moves its sound with it.
//   3. shot() and cue() calls built from T.
//   4. one function per shot, painting the whole frame from local time; scene() picks the shot.
// Rules: pure function of t (no state between frames, no Math.random: use M.rng/M.hash; no Date.now).
//        Motion comes from M.to / M.track springs, timing from the grid G, positions from L (never fixed pixels).

const STYLE = {
  bg: '#101014', ink: '#f2efe6', accent: '#ff4d2e',
  font: '"Helvetica Neue", Arial, sans-serif',
};

const G = B.grid({ bpm: VIDEO.bpm, duration: VIDEO.duration });   // or B.measured(BEATS) for a supplied track
const T = {
  open: 0,
  title: G.at(2),      // beat 2
  end: VIDEO.duration,
};

shot(T.open, 'open');
shot(T.title, 'title');
cue(T.title, 'hit', { vol: 0.5 });

function shotOpen(t, lt, L) {
  const c = L.ctx;
  c.fillStyle = STYLE.bg; c.fillRect(0, 0, L.W, L.H);
  // frame 0 already shows something (the feed uses it as the thumbnail)
  const r = M.to(t, 0, L.u * 8, L.u * 30, 'heavy') * (1 + 0.04 * G.pulse(t, 0.15));
  c.fillStyle = STYLE.accent; c.beginPath(); c.arc(L.safe.cx, L.safe.cy, r, 0, Math.PI * 2); c.fill();
}

function shotTitle(t, lt, L) {
  shotOpen(t, lt + T.title, L);
  const c = L.ctx, word = 'REPLACE ME', px = L.fit(word, `800 {}px ${STYLE.font}`, L.safe.w * 0.9, L.u * 18);
  c.font = `800 ${px}px ${STYLE.font}`; c.textBaseline = 'middle';
  let x = L.safe.cx - c.measureText(word).width / 2;
  [...word].forEach((ch, i) => {           // letters arrive one by one, each on its own spring
    const p = M.spring(M.stagger(t, T.title, i, 0.035), M.S.snappy);
    c.globalAlpha = M.clamp(p * 3);
    c.fillStyle = STYLE.ink; c.fillText(ch, x, L.safe.cy + (1 - p) * L.u * 12);
    x += c.measureText(ch).width;
  });
  c.globalAlpha = 1;
}

scene((t, L) => {
  if (t < T.title) shotOpen(t, t - T.open, L);
  else shotTitle(t, t - T.title, L);
});
