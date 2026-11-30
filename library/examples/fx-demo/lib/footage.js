// footage.js: owned video clips drawn at the exact frame for t. window.Footage. Docs: references/fx.md (Footage).
//
// Preferred: a JPEG sequence (every frame is its own file, so any t decodes the same picture in any order):
//   ffmpeg -i clip.mov -vf "fps=30,scale=960:-2" -q:v 3 footage/clip/%04d.jpg
//   Footage.add('clip', { dir: 'footage/clip', fps: 30, count: 90 })      // count = ls footage/clip | wc -l
// Alternative: an all-intra video (every frame a keyframe, so a seek lands exactly, at a fraction of the files):
//   ffmpeg -i clip.mov -vf "fps=30,scale=960:-2" -c:v libx264 -g 1 -bf 0 -crf 16 -pix_fmt yuv420p -an footage/clip.mp4
//   Footage.addVideo('clip', { src: 'footage/clip.mp4', fps: 30 })
//
// In scene.js (paint may be async; the renderer awaits it, so the frame is always decoded before the screenshot):
//   scene(async (t, L) => { await Footage.draw(L.ctx, 'clip', t - T.hero, { x, y, w, h, fit: 'cover' }); ... });
(() => {
  const CLIPS = new Map(), IMGS = new Map(), MAX = 96;
  const pad = (n, w) => String(n).padStart(w, '0');

  // dir/pattern: '%04d.jpg' -> 0001.jpg (ffmpeg's numbering starts at 1)
  function add(name, { dir, fps = 30, count, pattern = '%04d.jpg', start = 1, loop = true }) {
    if (!count) throw new Error(`Footage.add('${name}'): count is required (number of frames in ${dir})`);
    const m = pattern.match(/%0?(\d*)d/), w = m && m[1] ? +m[1] : 0;
    CLIPS.set(name, { kind: 'seq', fps, count, loop, file: k => `${dir}/${pattern.replace(/%0?\d*d/, pad(k + start, w))}` });
  }
  function addVideo(name, { src, fps = 30, loop = true, frames = null }) { CLIPS.set(name, { kind: 'video', src, fps, loop, frames, el: null, ready: null, last: -1, bmp: null }); }

  // frame index for clip-local time t (rate: playback speed; holds the last frame past the end unless loop)
  function index(name, t, { rate = 1 } = {}) {
    const c = CLIPS.get(name); if (!c) throw new Error(`Footage: no clip '${name}'`);
    const n = c.kind === 'seq' ? c.count : (c.frames ?? Infinity), k = Math.floor(Math.max(0, t) * c.fps * rate + 1e-6);
    return c.loop && isFinite(n) ? k % n : Math.min(k, n - 1);
  }

  async function img(src) {
    if (IMGS.has(src)) { const p = IMGS.get(src); IMGS.delete(src); IMGS.set(src, p); return p; }   // LRU touch
    const p = (async () => { const im = new Image(); im.decoding = 'sync'; im.src = src; await im.decode(); return im; })();
    IMGS.set(src, p); if (IMGS.size > MAX) IMGS.delete(IMGS.keys().next().value);
    try { return await p; } catch (e) { IMGS.delete(src); throw new Error(`Footage: cannot load ${src}`); }
  }

  async function videoFrame(c, k) {
    if (!c.ready) c.ready = (async () => {
      const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.preload = 'auto';
      // a blob URL keeps seeks off the network/file layer when the page is served over http; file:// uses the path
      try { if (!location.protocol.startsWith('file')) v.src = URL.createObjectURL(await (await fetch(c.src)).blob()); else v.src = c.src; } catch { v.src = c.src; }
      await new Promise((ok, bad) => { v.onloadeddata = ok; v.onerror = () => bad(new Error(`Footage: cannot load ${c.src}`)); });
      if (c.frames == null) c.frames = Math.max(1, Math.floor(v.duration * c.fps + 1e-3));
      c.el = v;
    })();
    await c.ready;
    if (c.last === k && c.bmp) return c.bmp;
    const v = c.el, target = (k + 0.5) / c.fps;      // mid-frame: never lands on a boundary between two frames
    await new Promise(ok => { v.onseeked = ok; v.currentTime = target; });
    if (v.requestVideoFrameCallback) await new Promise(ok => { v.requestVideoFrameCallback(() => ok()); setTimeout(ok, 50); });
    c.bmp = await createImageBitmap(v); c.last = k; return c.bmp;
  }

  // the decoded picture for clip-local time t (an Image or ImageBitmap), ready to drawImage
  async function frame(name, t, o = {}) {
    const c = CLIPS.get(name); if (!c) throw new Error(`Footage: no clip '${name}'`);
    if (c.kind === 'video' && !c.ready) await videoFrame(c, 0);   // learns the frame count before indexing
    const k = index(name, t, o);
    return c.kind === 'seq' ? img(c.file(k)) : videoFrame(c, k);
  }

  // draw clip-local time t into a rect; fit 'cover' (crop to fill) or 'contain'; r rounds the corners
  async function draw(ctx, name, t, { x = 0, y = 0, w = ctx.canvas.width, h = ctx.canvas.height, fit = 'cover', r = 0, alpha = 1, rate = 1, focus = [0.5, 0.5] } = {}) {
    const im = await frame(name, t, { rate }), iw = im.naturalWidth || im.width, ih = im.naturalHeight || im.height;
    const s = fit === 'cover' ? Math.max(w / iw, h / ih) : Math.min(w / iw, h / ih), dw = iw * s, dh = ih * s;
    ctx.save(); ctx.globalAlpha *= alpha;
    if (r > 0 || fit === 'cover') { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.clip(); }
    ctx.drawImage(im, x + (w - dw) * focus[0], y + (h - dh) * focus[1], dw, dh);
    ctx.restore();
    return im;
  }

  // decode every frame of a sequence up front (short clips; call from window.preload)
  async function preload(name) { const c = CLIPS.get(name); if (c.kind === 'seq') for (let k = 0; k < Math.min(c.count, MAX); k++) await img(c.file(k)); else await videoFrame(c, 0); }

  window.Footage = { add, addVideo, index, frame, draw, preload, clips: CLIPS };
})();
