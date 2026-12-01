// engine.js: the stage, the seek(t) contract and the preview player.
//
// A scene file calls:
//   scene((t, L) => { ... })   paint the WHOLE frame for time t. Pure function of t: frames render in parallel and out of
//                              order, so nothing may carry over between calls. May be async (await an image decode).
//   shot(t, 'label')           marks a shot start; the renderer's `--sheet auto` and the preview scrubber use them
//   cue(t, 'hit', {vol, pitch, pan})  a sound on the picture's timeline; scripts/synth.mjs plays it
//   window.preload = async L => {...}  optional: load images/fonts once before the first frame
//   texts((t, L) => [...])     optional: the text on screen at t, for qc's read-time and safe-area checks. Return
//                              [{text, x, y, w, h, kind}] in frame px (box of the text as drawn), kind 'title' |
//                              'caption' | 'label' | 'hook' (the word frame 0 must show; declare it only if SPEC names
//                              one) | 'note' (source line, footnote, secondary UI: exempt from the size check);
//                              only what is readable at t (skip it while it fades in from 0).
//                              Pure function of t like the scene. `render.mjs --texts` samples it at 10 Hz.
// L (from layout.js) also carries L.ctx (2D canvas, cleared each frame), L.canvas, L.dom (a div above the canvas for
// DOM/SVG/CSS work). CSS and Web Animations are frozen and seeked to t too, so they stay deterministic.
//
// URL: ?render (renderer mode: no UI), ?format=9x16|1x1|16x9|4x5|WxH, ?t=3.2 (open the preview at a time)
(() => {
  const FORMATS = { '9x16': [1080, 1920], '1x1': [1080, 1080], '16x9': [1920, 1080], '4x5': [1080, 1350] };
  const q = new URLSearchParams(location.search), V = window.VIDEO;
  if (!V) throw new Error('window.VIDEO missing: include video.js before lib/engine.js');
  const f = q.get('format');
  const [W, H] = f ? (FORMATS[f] || f.split('x').map(Number)) : [V.width, V.height];
  const RENDER = q.has('render');
  window.RENDER = RENDER;

  const stage = document.getElementById('stage');
  Object.assign(stage.style, { width: W + 'px', height: H + 'px', position: 'relative', overflow: 'hidden', background: V.background || '#000' });
  const canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H;
  Object.assign(canvas.style, { position: 'absolute', inset: 0 });
  const dom = document.createElement('div'); Object.assign(dom.style, { position: 'absolute', inset: 0 });
  stage.append(canvas, dom);

  const L = Layout(W, H); L.canvas = canvas; L.ctx = canvas.getContext('2d'); L.dom = dom; L.format = f || `${W}x${H}`;
  window.L = L;

  const SHOTS = [], CUES = []; let paint = null, textsFn = null;
  window.scene = fn => { paint = fn; };
  window.texts = fn => { textsFn = fn; };
  // the readable text at t, normalised (no seek needed: like the scene, fn is a pure function of t)
  window.__texts = t => {
    if (!textsFn) return null;
    const r = num => Math.round(+num || 0);
    return (textsFn(t, L) || []).filter(x => x && x.text != null && String(x.text).trim())
      .map(x => ({ text: String(x.text), kind: ['title', 'caption', 'label', 'hook', 'note'].includes(x.kind) ? x.kind : 'label', x: r(x.x), y: r(x.y), w: r(x.w), h: r(x.h), ...(x.id != null ? { id: String(x.id) } : {}) }));
  };
  window.shot = (t, label) => { SHOTS.push({ t, label }); SHOTS.sort((a, b) => a.t - b.t); };
  window.cue = (t, sound, o = {}) => { CUES.push({ t, sound, ...o }); };

  window.__seek = async t => {
    for (const a of document.getAnimations()) { a.pause(); a.currentTime = t * 1000; }
    // full reset: transform, alpha, font, letterSpacing, textAlign, shadows, filters, clip; a shot can't leak state into the next
    const c = L.ctx; if (c.reset) c.reset(); else { c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.filter = 'none'; c.shadowBlur = 0; c.shadowColor = 'transparent'; c.clearRect(0, 0, W, H); }
    await paint(t, L);
  };
  window.__info = () => ({ name: V.name || 'reel', W, H, fps: V.fps || 60, duration: V.duration, loop: !!V.loop, genre: V.genre || '', audio: V.audio || '',
    formats: V.formats || [], motionBlur: V.motionBlur ?? 'auto', shutter: V.shutter ?? 0.5, grain: V.grain ?? 0, shots: SHOTS, cues: CUES.slice().sort((a, b) => a.t - b.t),
    texts: !!textsFn, safe: L.safe });

  addEventListener('load', async () => {
    try {
      if (!paint) throw new Error('scene.js never called scene((t, L) => ...)');
      await document.fonts.ready;
      if (window.preload) await window.preload(L);
      await window.__seek(+(q.get('t') || 0));
      window.__ready = true;
      if (!RENDER) player();
    } catch (e) { window.__error = String(e && e.stack || e); console.error(e); }
  });

  // ---- preview player (only when opened in a normal browser) ----
  function player() {
    const fps = V.fps || 60, dur = V.duration;
    document.body.style.cssText = 'margin:0;background:#111;color:#ddd;font:13px ui-monospace,Menlo,monospace;overflow:hidden';
    const bar = document.createElement('div');
    bar.style.cssText = 'position:fixed;left:0;right:0;bottom:0;padding:8px 12px;background:#1b1b1b;display:flex;gap:10px;align-items:center';
    bar.innerHTML = `<button id=pp>play</button><span id=tc style="min-width:150px"></span>
      <div style="position:relative;flex:1"><input id=sc type=range min=0 max=${dur} step=${1 / fps} value=0 style="width:100%"><div id=ticks style="position:absolute;inset:0;pointer-events:none"></div></div>
      <select id=fm>${['', ...Object.keys(FORMATS)].map(k => `<option value="${k}" ${k === (f || '') ? 'selected' : ''}>${k || 'default'}</option>`).join('')}</select>`;
    document.body.append(bar);
    for (const s of SHOTS) { const d = document.createElement('div'); d.title = s.label; d.style.cssText = `position:absolute;top:-6px;width:2px;height:6px;background:#f80;left:${(s.t / dur) * 100}%`; bar.querySelector('#ticks').append(d); }
    const fit = () => { const k = Math.min(innerWidth / W, (innerHeight - 50) / H); stage.style.transformOrigin = '0 0'; stage.style.transform = `scale(${k})`; stage.style.left = (innerWidth - W * k) / 2 + 'px'; stage.style.position = 'absolute'; };
    fit(); addEventListener('resize', fit);
    const audio = V.audio ? Object.assign(new Audio(V.audio), { preload: 'auto' }) : null;
    let t = +(q.get('t') || 0), playing = false, t0 = 0, p0 = 0, busy = false;
    const $ = id => bar.querySelector('#' + id);
    const shotAt = x => SHOTS.filter(s => s.t <= x).pop();
    const show = async x => { t = Math.max(0, Math.min(dur, x)); $('sc').value = t; const s = shotAt(t); $('tc').textContent = `${t.toFixed(3)}s f${Math.round(t * fps)}${s ? ' · ' + s.label : ''}`; if (!busy) { busy = true; await window.__seek(t); busy = false; } };
    const play = on => {
      playing = on; $('pp').textContent = on ? 'pause' : 'play';
      if (on) { if (t >= dur) t = 0; t0 = performance.now(); p0 = t; if (audio) { audio.currentTime = t; audio.play().catch(() => {}); } requestAnimationFrame(tick); }
      else if (audio) audio.pause();
    };
    const tick = () => { if (!playing) return; let x = p0 + (performance.now() - t0) / 1000; if (x >= dur) { if (V.loop) { t0 = performance.now(); p0 = 0; x = 0; if (audio) audio.currentTime = 0; } else { show(dur); return play(false); } } show(x); requestAnimationFrame(tick); };
    $('pp').onclick = () => play(!playing);
    $('sc').oninput = e => { play(false); show(+e.target.value); };
    $('fm').onchange = e => { const u = new URL(location); e.target.value ? u.searchParams.set('format', e.target.value) : u.searchParams.delete('format'); u.searchParams.set('t', t.toFixed(3)); location = u; };
    addEventListener('keydown', e => {
      if (e.key === ' ') { e.preventDefault(); play(!playing); }
      else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { play(false); show(t + (e.key === 'ArrowRight' ? 1 : -1) * (e.shiftKey ? 1 : 1 / fps)); }
    });
    show(t);
  }
})();
