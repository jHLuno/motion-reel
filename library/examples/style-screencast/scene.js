// scene.js: style-screencast. The motion-reel live player (engine/index.html in Chrome) is the star: scrub a raw
// scene, switch 16x9 -> 9x16 (the page reloads and the layout recomposes), press play, run render.mjs in a terminal,
// and the finished frame comes out of the output line. Helpers: lib/styles/screencast.js (window.STYLES.screencast).
const SC = window.STYLES.screencast;

// ---------- 1. STYLE (style_guide.md) ----------
const STYLE = {
  // world
  mistTop: '#d6dee0', mistBottom: '#c5d0d3', dimInk: '#0d1417',
  // the product, as its CSS says (engine.js player()): page #000, bar #1b1b1b, text #ddd, ticks #f80, range = Chrome blue
  page: '#000000', bar: '#1b1b1b', barInk: '#dddddd', tick: '#ff8800', mono: 'ui-monospace, Menlo, monospace',
  control: 'Arial, sans-serif',
  // terminal (macOS Terminal, Basic profile)
  term: '#ffffff', termInk: '#1d1f21', termDim: '#8a8f94',
  // the raw scene inside the player
  inGround: '#f1f3ee', inInk: '#15201a', inTeal: '#2e7d67', inLilac: '#cfc8f3',
  display: 'Geist, system-ui, sans-serif',
};

// ---------- 2. T on the measured grid ----------
const G = B.measured(BEATS);
const INNER = { dur: 15, fps: 60, name: 'style-screencast', shots: [[0, 'open'], [2, 'title'], [5.5, 'card'], [10, 'end']] };
const T = {
  grab: G.at(1),                       // press on the scrubber thumb
  s1: G.at(2), s2: G.at(3), s3: G.at(4),
  release: G.at(4.5),
  toSelect: G.at(5),
  selClick: G.at(6),                   // select opens the menu
  hover: G.at(6.5),
  pick: G.at(7),                       // 9x16 chosen -> page reloads
  play: G.at(8.5),                     // press play in the vertical page
  term: G.at(12),                      // terminal slides in
  termClick: G.at(12.5),
  type: G.at(13),
  ret: G.at(18),                       // Return
  wrote: G.at(21),                     // "wrote out/...mp4"
  result: G.at(22),                    // the finished frame comes out of the output line
  end: VIDEO.duration,
};
T.reload = T.pick + 0.05; T.loaded = T.reload + 0.1;
const CMD = 'node $SKILL/scripts/render.mjs --video --format=9x16';

shot(0, 'scrub'); shot(T.selClick, 'format'); shot(T.loaded, 'recomposed'); shot(T.term, 'terminal');
shot(T.ret, 'render'); shot(T.result, 'result');

// ---------- geometry (world px; the film is one 16x9 format, world = 1920 x 1080 scaled by L.W / 1920) ----------
const BW = { x: 220, y: 70, w: 1480, h: 940 };          // browser window
const TW = { x: 790, y: 560, w: 980, h: 350 };          // terminal window (resting)
const PK = 1.125;                                       // css px -> world px inside the browser page
function pageGeo(fmt) {
  const content = { x: BW.x, y: BW.y + 80, w: BW.w, h: BW.h - 80 };
  const cw = content.w / PK, ch = content.h / PK;       // the page in css px
  const [iw, ih] = fmt === '9x16' ? [1080, 1920] : [1920, 1080];
  const k = Math.min(cw / iw, (ch - 50) / ih);
  const stage = { x: content.x + (cw - iw * k) / 2 * PK, y: content.y, w: iw * k * PK, h: ih * k * PK, iw, ih };
  const barH = 37, by = content.y + (ch - barH) * PK, cy = by + barH / 2 * PK;
  const btn = { x: content.x + 12 * PK, y: cy - 10.5 * PK, h: 21 };
  const sel = { x: content.x + (cw - 12 - 66) * PK, y: cy - 10 * PK, w: 66 };
  return { content, stage, bar: { x: content.x, y: by, w: content.w, h: barH * PK, cy }, btn, sel };
}
const G16 = pageGeo('16x9'), G9 = pageGeo('9x16');
// slider span depends on the button and timecode widths: css widths measured once
const SLX = G16.content.x + (12 + 40 + 10 + 150 + 10) * PK, SLW = (G16.sel.x - 10 * PK) - SLX;
const thumbX = v => SLX + 8 * PK + (SLW - 16 * PK) * v;
const BAR_Y = G16.bar.cy;
const SEL_C = { x: G16.sel.x + 33 * PK, y: G16.bar.cy };
const MENU_ITEMS = ['default', '9x16', '1x1', '16x9', '4x5'];
const itemY = i => G16.bar.cy + (i - 3) * 22 * PK;      // the menu puts the checked item (16x9) over the select
const PLAY_C = { x: G9.btn.x + 20 * PK, y: G9.bar.cy };

// ---------- cursor path ----------
const V0 = 0.36, V1 = 0.71, V2 = 0.18, V3 = 0.6;          // scrub positions (inner time = v * 15 s)
const PATH = [
  [0, thumbX(V0) - 260, BAR_Y - 230],
  [0.02, thumbX(V0) + 2, BAR_Y + 2],
  [T.grab + 0.06, thumbX(V1), BAR_Y + 3],
  [T.s2 - 0.05, thumbX(V2), BAR_Y + 1],
  [T.s3 - 0.1, thumbX(V3), BAR_Y + 2],
  [T.toSelect, SEL_C.x + 4, SEL_C.y + 3],
  [T.hover - 0.12, SEL_C.x + 10, itemY(1) + 2],
  [T.pick + 0.25, SEL_C.x - 260, SEL_C.y - 260],
  [T.play - 0.38, PLAY_C.x + 2, PLAY_C.y + 2],
  [T.play + 0.3, PLAY_C.x + 170, PLAY_C.y - 120],
  [T.termClick - 0.38, TW.x + 560, TW.y + 200],
  [T.termClick + 0.4, TW.x + 900, TW.y + 380],
  [T.result - 0.1, 1880, 1060],
];
const CLICKS = [T.selClick, T.pick, T.play, T.termClick];
const HOLD = [T.grab, T.release];
// thumb value: 1:1 with the cursor while held
const scrubV = t => {
  if (t < T.grab) return V0;
  const x = FX.cursorState(Math.min(t, T.release), { path: PATH }).x;
  return M.clamp((x - SLX - 8 * PK) / (SLW - 16 * PK));
};
// inner film time on the player: scrubbed, held, then playing after T.play
const innerT = t => t < T.play ? scrubV(t) * INNER.dur : Math.min(INNER.dur, scrubV(T.play) * INNER.dur + (t - T.play));
const fmtAt = t => t < T.reload ? '16x9' : '9x16';

// ---------- typing + render output ----------
const typed = t => SC.typing(t, { t0: T.type, text: CMD, cps: 23, seed: 'cmd', jitter: 0.55, pause: 0.05 });
const PROG = [120, 240, 360, 480, 600, 720, 840];
const progT = i => M.lerp(G.at(18.6), G.at(20.6), i / (PROG.length - 1));
const OUT = () => [
  [T.ret + 0.12, `${INNER.name}: 840 frames to render (0 cached), 840 screenshots, 4 workers; no motion blur`, 'dim'],
  ...PROG.map((n, i) => [progT(i), `  ${n}/840  ${[38, 35, 33, 33, 32, 31, 31][i]} ms/frame  eta ${Math.round((840 - n) * 0.031 / 4)} s`, 'dim']),
  [T.wrote, `wrote out/${INNER.name}-9x16.mp4 (with audio/mix.wav)`, 'ink'],
];
const OUTFILE = `out/${INNER.name}-9x16.mp4`;

// ---------- cues ----------
cue(T.grab, 'click', { vol: 0.32, pitch: 1.05 });
cue(T.release, 'tick', { vol: 0.16 });
cue(T.selClick, 'click', { vol: 0.32, pitch: 0.95 });
cue(T.pick, 'click', { vol: 0.34, pitch: 1.1 });
cue(T.play, 'click', { vol: 0.32 });
cue(T.termClick, 'click', { vol: 0.26, pitch: 0.9 });
typed(99).times.forEach((kt, i) => cue(kt, 'type', { vol: 0.16, pitch: 0.88 + M.hash('k' + i) * 0.3 }));
cue(T.ret, 'click', { vol: 0.42, pitch: 0.8 });
PROG.forEach((n, i) => { if (i % 2 === 1) cue(progT(i), 'tick', { vol: 0.1, pitch: 1 + i * 0.04 }); });
cue(T.wrote, 'chime', { vol: 0.3 });
cue(T.loaded, 'pop', { vol: 0.22 });
cue(T.term, 'swipe', { vol: 0.24 });
cue(0.3, 'tick', { vol: 0.14, pitch: 1.2 }); cue(T.loaded + 0.2, 'tick', { vol: 0.14, pitch: 1.25 });
cue(T.result - 0.1, 'swoosh', { vol: 0.22 });

// ---------- camera ----------
const CAM_KEYS = [
  [0, { x: thumbX(0.42), y: BAR_Y - 170, z: 1.62 }],
  [T.toSelect - 0.1, { x: SEL_C.x - 150, y: SEL_C.y - 40, z: 2.0 }, { duration: 0.75, bounce: 0 }],
  [T.pick + 0.2, { x: 960, y: 540, z: 1.0 }, { duration: 0.9, bounce: 0 }],
  [T.play + 0.25, { x: G9.stage.x + G9.stage.w / 2, y: 560, z: 1.22 }, { duration: 1.6, bounce: 0 }],
  [T.term + 0.1, { x: TW.x + TW.w / 2, y: TW.y + TW.h / 2 - 10, z: 1.86 }, { duration: 0.85, bounce: 0 }],
  [T.result - 0.4, { x: 960, y: 540, z: 1.0 }, { duration: 0.8, bounce: 0 }],
];
const FOLLOW = [[0, 0.55], [T.toSelect - 0.1, 0.25], [T.pick + 0.1, 0], [T.term, 0]];
const camAt = t => {
  const cam = SC.camera(t, { keys: CAM_KEYS, cursor: PATH, lag: 0.16, follow: FOLLOW, clicks: [T.grab, ...CLICKS, T.ret], push: 0.05, W: 1920, H: 1080, bounds: { x0: -200, y0: -150, x1: 2120, y1: 1230 } });
  // a slow creep keeps the hold alive (2 %/s, capped)
  const creep = (t > T.type ? Math.min(t, T.ret) - T.type : 0) * 0.018 + (t > T.result + 0.6 ? (t - T.result - 0.6) * 0.025 : 0);
  cam.z *= 1 + creep; return cam;
};

// ---------- the raw scene inside the player ----------
function inner(c, ti, W, H) {
  const IL = Layout(W, H), u = IL.u, s = IL.safe, P = IL.is === 'portrait';
  c.fillStyle = STYLE.inGround; c.fillRect(0, 0, W, H);
  const card = P ? { side: 62 * u, x: s.l + 2 * u + 31 * u, y: s.t + 31 * u } : { side: 44 * u, x: s.r - 22 * u, y: s.cy - 2 * u };
  const head = P ? { x: s.l + 2 * u, y: s.t + 80 * u, px: 19 * u, lines: ['make it', 'move'] } : { x: s.l, y: s.cy - 1 * u, px: 13.5 * u, lines: ['make it move'] };
  // bars: a raw timeline
  const bars = [[22, STYLE.inLilac], [34, STYLE.inTeal], [12, STYLE.inInk]];
  let by = P ? s.t + 80 * u + head.px * 1.0 * 2 + 4 * u : head.y + 8 * u;
  let bx = head.x;
  bars.forEach(([bw, col], i) => {
    const p = M.spring(ti - 0.2 - i * 0.16, M.S.base), w = bw * u * (P ? 1.3 : 1) * M.clamp(p, 0, 1.04);
    c.fillStyle = col; SC.rr(c, bx, by, Math.max(0, w), 2.6 * u, 1.3 * u); c.fill(); bx += bw * u * (P ? 1.3 : 1) + 1.6 * u;
  });
  // headline: letters rise in
  c.font = `700 ${head.px}px ${STYLE.display}`; c.textBaseline = 'alphabetic'; c.letterSpacing = `${-0.03 * head.px}px`;
  let k = 0;
  head.lines.forEach((line, li) => {
    let x = head.x; const y = head.y + li * head.px * 0.98 - (head.lines.length - 1 - li) * 0;
    for (const ch of line) {
      const p = M.spring(ti - 2.0 - k * 0.055, M.S.snappy); k++;
      c.globalAlpha = M.clamp(p * 2.5); c.fillStyle = STYLE.inInk;
      c.fillText(ch, x, y + (1 - M.clamp(p)) * 0.5 * head.px);
      x += c.measureText(ch).width;
    }
  });
  c.globalAlpha = 1; c.letterSpacing = '0px';
  // underline draws at the end shot
  const ul = M.spring(ti - 10, M.S.base);
  if (ul > 0) { c.fillStyle = STYLE.inTeal; const w = (P ? 50 : 66) * u * M.clamp(ul); c.fillRect(head.x, head.y + 2.2 * u, w, 1.1 * u); }
  // the card swings in
  const pc = M.spring(ti - 5.5, M.S.heavy);
  if (ti > 5.5) {
    const rot = (1 - pc) * -0.22 + Math.sin(ti * 0.9) * 0.012 * M.clamp(ti - 9), dx = (1 - pc) * 50 * u;
    c.save(); c.translate(card.x + dx, card.y); c.rotate(rot);
    const S = card.side; c.fillStyle = STYLE.inTeal; SC.rr(c, -S / 2, -S / 2, S, S, 3 * u); c.fill();
    c.strokeStyle = STYLE.inGround; c.lineWidth = 0.7 * u; const m = S * 0.12, a = S * 0.1;
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([sx, sy]) => { c.beginPath(); c.moveTo(sx * (S / 2 - m), sy * (S / 2 - m - a)); c.lineTo(sx * (S / 2 - m), sy * (S / 2 - m)); c.lineTo(sx * (S / 2 - m - a), sy * (S / 2 - m)); c.stroke(); });
    c.fillStyle = STYLE.inGround; c.font = `600 ${S * 0.085}px ${STYLE.display}`; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(`${INNER.dur} s · ${INNER.fps} fps`, 0, 0); c.textAlign = 'left';
    c.restore();
  }
}

// ---------- the player page (engine.js player(), rebuilt) ----------
function playerPage(c, t, fmt, { loading = false } = {}) {
  const g = fmt === '9x16' ? G9 : G16, ti = innerT(t);
  c.save(); c.beginPath(); c.rect(g.content.x, g.content.y, g.content.w, g.content.h); c.clip();
  c.fillStyle = STYLE.page; c.fillRect(g.content.x, g.content.y, g.content.w, g.content.h);
  if (loading) { c.restore(); return; }
  // stage: the film at its own size, scaled to fit
  c.save(); c.beginPath(); c.rect(g.stage.x, g.stage.y, g.stage.w, g.stage.h); c.clip();
  c.translate(g.stage.x, g.stage.y); c.scale(g.stage.w / g.stage.iw, g.stage.h / g.stage.ih);
  inner(c, ti, g.stage.iw, g.stage.ih); c.restore();
  // bar
  c.fillStyle = STYLE.bar; c.fillRect(g.bar.x, g.bar.y, g.bar.w, g.bar.h + 2);
  const playing = t >= T.play;
  const btn = SC.native.button(c, { x: g.btn.x, y: g.btn.y, h: 21, k: PK, label: playing ? 'pause' : 'play', press: SC.press(t, T.play), font: `${13.333 * PK}px ${STYLE.control}` });
  const shotLabel = INNER.shots.filter(([st]) => st <= ti + 1e-6).pop()[1];
  c.font = `${13 * PK}px ${STYLE.mono}`; c.fillStyle = STYLE.barInk; c.textBaseline = 'middle';
  const tcx = btn.x + btn.w + 10 * PK;
  c.fillText(`${ti.toFixed(3)}s f${Math.round(ti * INNER.fps)} · ${shotLabel}`, tcx, g.bar.cy + 0.5);
  const slx = Math.max(tcx + 160 * PK, SLX), slw = (g.sel.x - 10 * PK) - slx;
  for (const [st] of INNER.shots) { c.fillStyle = STYLE.tick; c.fillRect(slx + slw * st / INNER.dur, g.bar.cy - 16 * PK, 2 * PK, 6 * PK); }
  SC.native.range(c, { x: slx, y: g.bar.cy, w: slw, k: PK, value: ti / INNER.dur, press: SC.press(t, HOLD) });
  SC.native.select(c, { x: g.sel.x, y: g.sel.y, w: 66, k: PK, label: fmt, press: Math.max(SC.press(t, T.selClick), SC.press(t, T.pick)), font: `${13.333 * PK}px ${STYLE.control}` });
  c.restore();
}

// ---------- terminal ----------
function terminal(c, t, active) {
  const p = M.spring(t - T.term, { duration: 0.6, bounce: 0.04 });
  const y = TW.y + (1 - p) * 700, x = TW.x + (1 - p) * 60;
  const title = t < T.ret ? 'project — -zsh — 96×20' : t < T.wrote + 0.15 ? 'project — node render.mjs — 96×20' : 'project — -zsh — 96×20';
  const ct = SC.windowFrame(c, { x, y, w: TW.w, h: TW.h, kind: 'terminal', title, r: 11, active });
  c.save(); c.beginPath(); c.rect(ct.x, ct.y, ct.w, ct.h); c.clip();
  const px = 15.5, lh = px * 1.42, cw = 9.35, x0 = ct.x + 12, cols = Math.floor((ct.w - 24) / cw);
  c.font = `${px}px ${STYLE.mono}`; c.textBaseline = 'middle';
  let row = 0; const line = (txt, col) => {
    for (let i = 0; i < Math.max(1, Math.ceil(txt.length / cols)); i++) { c.fillStyle = col; c.fillText(txt.slice(i * cols, (i + 1) * cols), x0, ct.y + 14 + lh * (row + 0.5)); row++; }
  };
  line('Last login: Tue Dec  1 09:41:07 on ttys002', STYLE.termInk);
  const ty = typed(t), prompt = 'project % ';
  const cmdRow = row;
  line(prompt + ty.str, STYLE.termInk);
  let caretRow = cmdRow, caretCol = (prompt + ty.str).length;
  const outFileRect = { x: 0, y: 0, w: 0, h: 0 };
  if (t >= T.ret) {
    for (const [lt, txt, kind] of OUT()) {
      if (t < lt) break;
      if (kind === 'ink' && txt.startsWith('wrote')) {
        const r0 = row; line(txt, STYLE.termInk);
        outFileRect.x = x0 + 6 * cw; outFileRect.y = ct.y + 14 + lh * r0; outFileRect.w = OUTFILE.length * cw; outFileRect.h = lh;
      } else line(txt, kind === 'dim' ? STYLE.termDim : STYLE.termInk);
    }
    caretRow = row; caretCol = 0;
    if (t >= T.wrote + 0.15) { line(prompt, STYLE.termInk); caretRow = row - 1; caretCol = prompt.length; }
  }
  if (active && !(t >= T.ret && t < T.wrote + 0.15)) SC.caret(c, t, { x: x0 + caretCol * cw, y: ct.y + 14 + lh * caretRow + 2, w: cw, h: lh - 4, color: STYLE.termInk, lastKey: t >= T.ret ? T.wrote + 0.15 : Math.max(ty.lastKey, T.termClick), shape: 'block' });
  c.restore();
  return { rect: { x, y, w: TW.w, h: TW.h }, outFileRect, lh };
}

// ---------- the frame ----------
const CAP1 = 'scrub any frame', CAP2 = '16x9 → 9x16';
scene((t, L) => {
  const c = L.ctx, k = L.W / 1920;
  c.save(); c.scale(k, k);
  const W = 1920, H = 1080, cam = camAt(t);
  c.save(); SC.applyCamera(c, cam, W, H);
  SC.backdrop(c, W, H, { top: STYLE.mistTop, bottom: STYLE.mistBottom, bleed: 300 });
  // put-away: the browser leaves first, the terminal after the frame has left its output line
  const away = i => M.to(t, i ? T.result - 0.34 : T.result + 0.1, 0, 1250, { duration: 0.75, bounce: 0 });
  c.save(); c.translate(0, away(1));
  const fmt = fmtAt(t), termOn = t >= T.term, termActive = t >= T.termClick;
  // browser window: its tab names the film
  const url = fmt === '16x9' ? `file:///…/${INNER.name}/project/index.html?format=16x9&t=5.400`
    : `file:///…/${INNER.name}/project/index.html?format=9x16&t=${(scrubV(T.pick) * INNER.dur).toFixed(3)}`;
  SC.windowFrame(c, { ...BW, kind: 'browser', title: INNER.name, url, r: 12, active: !termActive });
  playerPage(c, t, fmt, { loading: t >= T.reload && t < T.loaded });
  // the select's popup menu
  const menuOpen = t >= T.selClick + 0.03 && t < T.pick + 0.02;
  if (menuOpen) {
    const cs = FX.cursorState(t, { path: PATH });
    let hover = 3; MENU_ITEMS.forEach((_, i) => { if (Math.abs(cs.y - itemY(i)) < 11 * PK && t > T.selClick + 0.15) hover = i; });
    if (t >= T.pick - 0.06) hover = 1;
    SC.native.menu(c, { x: G16.sel.x - 3 * PK, y: G16.sel.y - 1 * PK, items: MENU_ITEMS, checked: 3, hover, k: PK, w: 96 });
  }
  c.restore();
  let term = null;
  if (termOn) { c.save(); c.translate(0, away(0)); term = terminal(c, t, termActive); term.dy = away(0); c.restore(); }
  SC.cursor(c, t, { path: PATH, clicks: [...CLICKS, HOLD], size: 1.35 });
  c.restore();

  // spotlight on the recomposed stage while it plays (screen space)
  const spot = M.to(t, T.loaded + 0.25, 0, 1, 'base') - M.to(t, T.term - 0.1, 0, 1, 'base');
  if (spot > 0.002 && t < T.result) {
    const r = SC.rectToScreen(cam, G9.stage, W, H);
    SC.spotlight(c, { rect: { x: r.x - 6, y: r.y - 6, w: r.w + 12, h: r.h + 12 }, amount: spot, r: 6, W, H, color: STYLE.dimInk, dim: 0.3 });
  }

  // spotlight on the terminal once it has focus
  const tspot = M.to(t, T.termClick, 0, 1, 'base') - M.to(t, T.result - 0.45, 0, 1, { duration: 0.3, bounce: 0 });
  if (tspot > 0.002 && term) {
    const r = SC.rectToScreen(cam, { ...term.rect, y: term.rect.y + away(0) }, W, H);
    SC.spotlight(c, { rect: r, amount: tspot, r: 11 * cam.z, W, H, color: STYLE.dimInk, dim: 0.22 });
  }

  // result: the finished frame comes out of the output line
  if (t >= T.result - 0.2 && term) {
    const from = SC.rectToScreen(cam, term.outFileRect, W, H);
    const fh = 880, fw = fh * 9 / 16, to = { x: 760 - fw / 2, y: (H - fh) / 2, w: fw, h: fh };
    const p = M.spring(t - T.result, { duration: 0.75, bounce: 0.05 });
    const pc = M.clamp(p, 0, 1.2);
    const r = { x: M.lerp(from.x, to.x, pc), y: M.lerp(from.y, to.y, pc), w: M.lerp(from.w, to.w, pc), h: M.lerp(from.h, to.h, pc) };
    if (t >= T.result) {
      c.save(); c.shadowColor = 'rgba(10,20,25,0.35)'; c.shadowBlur = 50; c.shadowOffsetY = 18; c.fillStyle = STYLE.inGround; c.fillRect(r.x, r.y, r.w, r.h); c.restore();
      c.save(); c.beginPath(); c.rect(r.x, r.y, r.w, r.h); c.clip();
      const sc = Math.max(r.w / 1080, r.h / 1920); c.translate(r.x + r.w / 2 - 540 * sc, r.y + r.h / 2 - 960 * sc); c.scale(sc, sc);
      inner(c, 11.2 + (t - T.result), 1080, 1920); c.restore();
      // label: the file and its numbers, in the terminal's mono
      const lp = M.spring(t - T.result - 0.35, M.S.base);
      if (lp > 0) {
        c.save(); c.globalAlpha = M.clamp(lp * 2); c.translate((1 - M.clamp(lp)) * -24, 0);
        c.font = `500 38px ${STYLE.mono}`; c.fillStyle = STYLE.termInk; c.textBaseline = 'alphabetic';
        const lx = to.x + fw + 64, ly = H / 2 + 4;
        c.fillText(OUTFILE, lx, ly);
        c.font = `400 26px ${STYLE.mono}`; c.fillStyle = STYLE.termDim;
        c.fillText('1080 × 1920 · 60 fps · 15.0 s', lx, ly + 48);
        c.restore();
      }
    }
  }

  // captions: chips in the player bar's own style, outside the camera
  SC.toast(c, t, { t0: 0.3, t1: T.toSelect + 0.25, text: CAP1, x: 96, y: 100, px: 30, bg: STYLE.bar, ink: STYLE.barInk });
  SC.toast(c, t, { t0: T.loaded + 0.2, t1: T.term + 0.2, text: CAP2, x: 96, y: 100, px: 30, bg: STYLE.bar, ink: STYLE.barInk });
  c.restore();
});
// readable text for qc (pure function of t, boxes in frame px)
texts((t, L) => {
  const k = L.W / 1920, out = [], box = (text, x, y, w, h, kind) => out.push({ text, x: x * k, y: y * k, w: w * k, h: h * k, kind });
  if (t > 0.42 && t < T.toSelect + 0.25) box(CAP1, 96, 72, 310, 57, 'caption');
  if (t > T.loaded + 0.32 && t < T.term + 0.2) box(CAP2, 96, 72, 250, 57, 'caption');
  if (t > T.result + 0.6) box(OUTFILE, 760 + 880 * 9 / 32 + 64, 505, 680, 90, 'label');
  return out;
});
// canvas does not load @font-face fonts by itself: load both Geist weights before the first frame
window.preload = async () => { await Promise.all(['600 40px Geist', '700 40px Geist'].map(f => document.fonts.load(f))); };
