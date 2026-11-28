#!/usr/bin/env node
// render.mjs: renders a motion-reel project (index.html calling seek(t)) in headless Chrome over the DevTools protocol.
// No npm dependencies: Node 22+ (global WebSocket), Chrome or Chromium, ffmpeg. Run it from the project folder.
//
// Look (then open the image with the Read tool):
//   node render.mjs --sheet=auto                     a contact sheet: start, middle and end state of every shot
//   node render.mjs --sheet=0,1.5,3,4.5 [--cols=4]   chosen times
//   node render.mjs --strip=2.0:2.5                  EVERY frame in a stretch: check fast moves, contacts, morphs
//   node render.mjs --stills=1.2,3.4                 full-size PNGs (zoom into details, type, edges)
// Check:
//   node render.mjs --verify                         renders sample frames twice, out of order, in two tabs; fails if
//                                                    any frame differs (state carried between frames, Math.random, Date)
//   node render.mjs --cues                           writes cues.json from the page's cue() calls (for synth.mjs)
// Make:
//   node render.mjs --video [--range=0:4]            frames (parallel, resumable) -> out/<name>-<format>.mp4 with audio
//   node render.mjs --video --formats                every format in VIDEO.formats, same timeline
//   node render.mjs --video --blur=4 [--shutter=0.5] motion blur: 4 sub-frames per frame, averaged (or VIDEO.motionBlur)
//   A full render deletes its frame folder afterwards (--keep-frames keeps it); --range renders keep theirs for resuming.
// Flags: --format=9x16|1x1|16x9|4x5|WxH  --fps=30 (preview renders)  --workers=4  --out=path  --page=index.html
//        --chrome=<path> or CHROME_PATH  --crf=16  --scale=0.5 (sheets: thumbnail size factor)
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync, existsSync, statSync, renameSync, readdirSync, rmSync, mkdtempSync, readFileSync } from 'node:fs';
import { dirname, resolve, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { homedir, tmpdir } from 'node:os';
import { createHash } from 'node:crypto';
import { inflateSync } from 'node:zlib';

const args = Object.fromEntries(process.argv.slice(2).map(a => { const i = a.indexOf('='); return i < 0 ? [a.replace(/^--/, ''), true] : [a.slice(2, i), a.slice(i + 1)]; }));
const die = m => { console.error('render: ' + m); process.exit(1); };
const PAGE = resolve(args.page || 'index.html');
if (!existsSync(PAGE)) die(`no ${PAGE}; run from the project folder or pass --page=`);

// ---------- Chrome ----------
function findChrome() {
  const pw = d => existsSync(d) ? readdirSync(d).filter(n => /^chromium(_headless_shell)?-\d+$/.test(n)).sort((a, b) => b.split('-').pop() - a.split('-').pop())
    .flatMap(n => [`${d}/${n}/chrome-mac/Chromium.app/Contents/MacOS/Chromium`, `${d}/${n}/chrome-mac-arm64/Chromium.app/Contents/MacOS/Chromium`, `${d}/${n}/chrome-linux64/chrome`, `${d}/${n}/chrome-linux/chrome`, `${d}/${n}/chrome-win/chrome.exe`]) : [];
  return [args.chrome, process.env.CHROME_PATH,
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Chromium.app/Contents/MacOS/Chromium',
    '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser',
    'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
    process.env.LOCALAPPDATA && `${process.env.LOCALAPPDATA}/Google/Chrome/Application/chrome.exe`,
    // Edge is Chromium and ships with every Windows: a working fallback
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
    ...pw(`${homedir()}/Library/Caches/ms-playwright`), ...pw(`${homedir()}/.cache/ms-playwright`)].find(p => p && existsSync(p));
}

class CDP {
  constructor(ws) { this.ws = ws; this.id = 0; this.wait = new Map(); this.on = []; ws.onmessage = e => this.msg(JSON.parse(e.data)); }
  msg(m) {
    if (m.id && this.wait.has(m.id)) { const [ok, bad] = this.wait.get(m.id); this.wait.delete(m.id); m.error ? bad(new Error(m.error.message)) : ok(m.result); }
    else if (m.method) for (const f of this.on) f(m);
  }
  send(method, params = {}, sessionId) { const id = ++this.id; this.ws.send(JSON.stringify({ id, method, params, sessionId })); return new Promise((ok, bad) => this.wait.set(id, [ok, bad])); }
}

async function launch() {
  const chrome = findChrome(); if (!chrome) die('Chrome not found: pass --chrome=<path> or set CHROME_PATH');
  const profile = mkdtempSync(join(tmpdir(), 'motion-reel-'));
  const gpu = process.platform === 'darwin' ? ['--use-angle=metal'] : process.platform === 'win32' ? ['--use-angle=d3d11'] : ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'];
  const proc = spawn(chrome, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run', '--no-default-browser-check',
    '--hide-scrollbars', '--mute-audio', '--allow-file-access-from-files', '--force-color-profile=srgb', '--ignore-gpu-blocklist', '--enable-gpu-rasterization', ...gpu,
    '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows', '--disable-extensions',
    ...(process.platform === 'linux' ? ['--no-sandbox'] : []), 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
  const url = await new Promise((ok, bad) => {
    let buf = ''; const t = setTimeout(() => bad(new Error('Chrome did not start: ' + buf.slice(-500))), 30000);
    proc.stderr.on('data', d => { buf += d; const m = buf.match(/DevTools listening on (ws:\/\/\S+)/); if (m) { clearTimeout(t); ok(m[1]); } });
    proc.on('exit', c => bad(new Error('Chrome exited ' + c + ': ' + buf.slice(-500))));
  });
  const ws = new WebSocket(url); await new Promise((ok, bad) => { ws.onopen = ok; ws.onerror = bad; });
  const cdp = new CDP(ws);
  const close = () => { try { ws.close(); } catch {} proc.kill(); setTimeout(() => rmSync(profile, { recursive: true, force: true }), 500); };
  process.on('exit', close); process.on('SIGINT', () => process.exit(130));
  return { cdp, close };
}

// a tab with the project loaded at a format. Each tab gets its own window: in headless Chrome a second tab in one
// window counts as hidden and stops producing frames.
async function openTab(cdp, format, tag = '') {
  const { targetId } = await cdp.send('Target.createTarget', { url: 'about:blank', newWindow: true });
  const { sessionId: s } = await cdp.send('Target.attachToTarget', { targetId, flatten: true });
  const tab = { s, targetId, send: (m, p) => cdp.send(m, p, s), errors: [] };
  cdp.on.push(m => {
    if (m.sessionId !== s) return;
    if (m.method === 'Runtime.exceptionThrown') { const d = m.params.exceptionDetails; tab.errors.push(d.exception?.description || d.text); console.error(`[page${tag}]`, d.exception?.description || d.text); }
    if (m.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(m.params.type)) console.error(`[page${tag} ${m.params.type}]`, m.params.args.map(a => a.value ?? a.description).join(' '));
  });
  await tab.send('Runtime.enable'); await tab.send('Page.enable');
  const u = new URL(pathToFileURL(PAGE).href); u.searchParams.set('render', ''); if (format) u.searchParams.set('format', format);
  await tab.send('Page.navigate', { url: u.href });
  const ev = async e => { const r = await tab.send('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result.value; };
  tab.ev = ev;
  const t0 = Date.now();
  for (;;) {
    const st = await ev('({ready: !!window.__ready, error: window.__error || null})').catch(() => ({}));
    if (st.error) die('page failed to start:\n' + st.error);
    if (st.ready) break;
    if (Date.now() - t0 > 60000) die('page never set __ready (60 s). Does scene.js call scene(...)? Errors: ' + tab.errors.join('\n'));
    await new Promise(r => setTimeout(r, 50));
  }
  tab.info = await ev('window.__info()');
  await tab.send('Emulation.setDeviceMetricsOverride', { width: tab.info.W, height: tab.info.H, deviceScaleFactor: 1, mobile: false });
  await tab.send('Emulation.setDefaultBackgroundColorOverride', { color: { r: 0, g: 0, b: 0, a: 1 } });
  return tab;
}

async function frame(tab, t, format = 'jpeg', quality = 92) {
  await tab.ev(`window.__seek(${t}).then(() => new Promise(r => requestAnimationFrame(() => r(1))))`);
  const { data } = await tab.send('Page.captureScreenshot', { format, ...(format === 'jpeg' ? { quality } : {}), clip: { x: 0, y: 0, width: tab.info.W, height: tab.info.H, scale: 1 }, captureBeyondViewport: false, fromSurface: true });
  return Buffer.from(data, 'base64');
}

// contact sheet composed in a page (no ffmpeg drawtext needed): labelled thumbnails in a grid
async function sheet(cdp, items, out, cols, thumbW) {
  const tab = await (async () => { const { targetId } = await cdp.send('Target.createTarget', { url: 'about:blank' }); const { sessionId: s } = await cdp.send('Target.attachToTarget', { targetId, flatten: true }); return { send: (m, p) => cdp.send(m, p, s) }; })();
  const rows = Math.ceil(items.length / cols), th = Math.round(thumbW * items[0].h / items[0].w), W = cols * (thumbW + 8) + 8, H = rows * (th + 30) + 8;
  const html = `<body style="margin:0;background:#202020;font:600 15px Menlo,monospace;color:#ddd"><div style="display:grid;grid-template-columns:repeat(${cols},${thumbW}px);gap:8px;padding:8px">${items.map(i => `<div><img src="data:image/jpeg;base64,${i.buf.toString('base64')}" style="width:${thumbW}px;height:${th}px;display:block"><div style="height:22px;padding-top:4px">${i.label}</div></div>`).join('')}</div></body>`;
  await tab.send('Page.enable');
  const { frameId } = await tab.send('Page.getFrameTree').then(r => r.frameTree.frame).then(f => ({ frameId: f.id }));
  await tab.send('Page.setDocumentContent', { frameId, html });
  await tab.send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: false });
  await new Promise(r => setTimeout(r, 150));
  const { data } = await tab.send('Page.captureScreenshot', { format: 'jpeg', quality: 88, clip: { x: 0, y: 0, width: W, height: H, scale: 1 } });
  mkdirSync(dirname(out), { recursive: true }); writeFileSync(out, Buffer.from(data, 'base64'));
  console.log(`${out}  (${items.length} frames)`);
}

const run = (cmd, a) => new Promise((ok, bad) => { const p = spawn(cmd, a, { stdio: ['ignore', 'inherit', 'inherit'] }); p.on('close', c => c ? bad(new Error(`${cmd} exited ${c}`)) : ok()); p.on('error', bad); });
const nums = s => String(s).split(',').map(Number);
const span = s => String(s).split(':').map(Number);
const label = (t, info, fps) => { const s = info.shots.filter(x => x.t <= t + 1e-6).pop(); return `${t.toFixed(2)}s f${Math.round(t * fps)}${s ? ' ' + s.label : ''}`; };

// ---------- main ----------
const { cdp, close } = await launch();
try {
  const probe = await openTab(cdp, args.format);
  const info = probe.info, fps = +(args.fps || info.fps), dur = info.duration;
  const fmtName = args.format || (info.formats[0] && `${info.W}x${info.H}` === fmtSize(info.formats[0]) ? info.formats[0] : `${info.W}x${info.H}`);
  const outDir = 'out';

  if (args.cues) {
    const out = args.out || 'cues.json'; writeFileSync(out, JSON.stringify(info.cues, null, 1));
    console.log(`${out}: ${info.cues.length} cues`);
  } else if (args.sheet) {
    let ts;
    if (args.sheet === 'auto' || args.sheet === true) {
      const shots = info.shots.length ? info.shots : [{ t: 0, label: '' }];
      ts = shots.flatMap((s, i) => { const e = (shots[i + 1]?.t ?? dur) - 1 / fps; return [s.t, (s.t + e) / 2, e]; });
    } else ts = nums(args.sheet);
    const items = []; for (const t of ts) items.push({ buf: await frame(probe, t, 'jpeg', 85), label: label(t, info, fps), w: info.W, h: info.H });
    const cols = +(args.cols || (args.sheet === 'auto' ? 3 : Math.min(4, ts.length)));
    await sheet(cdp, items, args.out || `${outDir}/check/sheet-${Date.now().toString(36)}.jpg`, cols, Math.round((info.W > info.H ? 480 : 300) * +(args.scale || 1)));
  } else if (args.strip) {
    const [a, b] = span(args.strip), ts = []; for (let i = Math.round(a * fps); i <= Math.round(b * fps); i++) ts.push(i / fps);
    if (ts.length > 60) die(`strip of ${ts.length} frames is too long to read; keep it under 1 s at 60 fps (or pass --fps=24)`);
    const items = []; for (const t of ts) items.push({ buf: await frame(probe, t, 'jpeg', 80), label: label(t, info, fps), w: info.W, h: info.H });
    await sheet(cdp, items, args.out || `${outDir}/check/strip-${Date.now().toString(36)}.jpg`, +(args.cols || 6), Math.round((info.W > info.H ? 320 : 200) * +(args.scale || 1)));
  } else if (args.stills) {
    const out = args.out || `${outDir}/stills`; mkdirSync(out, { recursive: true });
    for (const t of nums(args.stills)) { const f = `${out}/${fmtName}-t${t.toFixed(2)}.png`; writeFileSync(f, await frame(probe, t, 'png')); console.log(f); }
  } else if (args.verify) {
    // frames that straddle every shot boundary and cue, plus random ones, rendered in order in tab A and reversed in tab B
    const ts = new Set([0, dur - 1 / fps]);
    for (const s of info.shots) [s.t - 1 / fps, s.t, s.t + 1 / fps].forEach(x => x >= 0 && x < dur && ts.add(+x.toFixed(4)));
    for (const c of info.cues.slice(0, 20)) ts.add(+Math.max(0, c.t).toFixed(4));
    for (let i = 0; i < 12; i++) ts.add(+((i + 0.37) * dur / 12).toFixed(4));
    const list = [...ts].sort((a, b) => a - b), other = await openTab(cdp, args.format, '#B');
    // GPU rasterisation can differ by a level or two on a few anti-aliased edge pixels between tabs. That is invisible
    // and harmless; a real bug (state between frames, randomness) moves whole shapes. So: tolerate tiny raster noise.
    const A = new Map(); for (const t of list) A.set(t, decodePNG(await frame(probe, t, 'png')));
    const bad = [], noise = [];
    for (const t of list.slice().reverse()) {
      const a = A.get(t), b = decodePNG(await frame(other, t, 'png'));
      let n = 0, max = 0; for (let i = 0; i < a.px.length; i++) { const d = Math.abs(a.px[i] - b.px[i]); if (d) { n++; max = Math.max(max, d); } }
      const share = n / a.px.length;
      // raster noise: a few edge pixels off by a few levels. A real bug: many values off, or some off by a lot
      if (share > 0.002 || (max > 40 && share > 0.0002)) bad.push(`${t.toFixed(3)}s (${(share * 100).toFixed(2)}% of values differ, max ${max})`);
      else if (n) noise.push(t);
    }
    if (probe.errors.length || other.errors.length) die('page threw during verify; fix the errors above');
    if (bad.length) die(`NOT deterministic at ${bad.length}/${list.length} frames: ${bad.slice(0, 8).join(', ')}\n` +
      'Large differences: something depends on render order or wall time (state kept between frames, Math.random(), Date/performance.now(),\n' +
      'an image drawn before it decoded, a CSS transition). Render the first bad time alone with --stills in both orders to bisect.');
    console.log(`verify ok: ${list.length} frames match across order and tabs` + (noise.length ? ` (${noise.length} with sub-visible GPU raster noise, ignored)` : ''));
  } else if (args.video) {
    const formats = args.formats ? info.formats : [args.format || null];
    for (const f of formats) await video(f);
  } else console.log('nothing to do: see the usage notes at the top of render.mjs');

  async function video(format) {
    const tab0 = format === (args.format || null) ? probe : await openTab(cdp, format);
    const inf = tab0.info, name = format || fmtName;
    const [a, b] = args.range ? span(args.range) : [0, dur];
    const dir = `${outDir}/frames-${name}`; mkdirSync(dir, { recursive: true });
    // cached frames are reused only while size, fps and every source file are unchanged; any edit re-renders all
    // motion blur: N sub-frames per frame spread over the shutter (0.5 = a 180-degree film shutter), averaged by ffmpeg
    const N = Math.max(1, Math.round(+(args.blur ?? inf.motionBlur ?? 1))), shutter = +(args.shutter ?? inf.shutter ?? 0.5);
    const stamp = `${inf.W}x${inf.H}@${fps}b${N}s${shutter}#${sourceHash()}`, sf = `${dir}/.stamp`;
    if (existsSync(sf) && readFileSync(sf, 'utf8') !== stamp) console.log(`  sources or size changed since the last render: discarding cached frames`);
    if (existsSync(sf) && readFileSync(sf, 'utf8') !== stamp) { rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true }); }
    writeFileSync(sf, stamp);
    const first = Math.round(a * fps), last = Math.min(Math.round(dur * fps) - 1, Math.round(b * fps) - 1);
    const fileOf = k => `${dir}/f${String(k).padStart(7, '0')}.jpg`;
    const timeOf = k => { const i = Math.floor(k / N), j = k % N; return Math.min(dur - 1e-6, Math.max(0, i / fps + (N > 1 ? ((j - (N - 1) / 2) / N) * shutter / fps : 0))); };
    const todo = []; for (let k = first * N; k <= last * N + N - 1; k++) if (!existsSync(fileOf(k)) || statSync(fileOf(k)).size < 500) todo.push(k);
    const workers = Math.max(1, Math.min(+(args.workers || 4), todo.length));
    console.log(`${name}: ${todo.length} ${N > 1 ? `sub-frames (${N} per frame, shutter ${shutter})` : 'frames'} to render (${(last - first + 1) * N - todo.length} cached), ${workers} workers`);
    const tabs = [tab0]; while (tabs.length < workers) tabs.push(await openTab(cdp, format, '#' + tabs.length));
    let next = 0, done = 0; const start = Date.now();
    await Promise.all(tabs.map(async tab => {
      while (next < todo.length) {
        const k = todo[next++], buf = await frame(tab, timeOf(k), 'jpeg', 95);
        writeFileSync(fileOf(k) + '.tmp', buf); renameSync(fileOf(k) + '.tmp', fileOf(k));
        if (++done % (fps * 2) === 0 || done === todo.length) { const el = (Date.now() - start) / 1000; console.log(`  ${done}/${todo.length}  ${(el / done * 1000).toFixed(0)} ms/frame  eta ${((todo.length - done) * el / done).toFixed(0)} s`); }
      }
    }));
    if (tabs.some(t => t.errors.length)) die('page threw while rendering; frames are suspect. Fix the errors above and re-run.');
    const out = args.out && formats1() ? args.out : `${outDir}/${inf.name}-${name}${args.range ? `-${a}-${b}` : ''}.mp4`;
    const audio = inf.audio && existsSync(resolve(inf.audio)) ? resolve(inf.audio) : '';
    if (inf.audio && !audio) console.warn(`  warning: VIDEO.audio is ${inf.audio} but the file does not exist; rendering silent`);
    const blurVf = N > 1 ? `tmix=frames=${N},select='eq(mod(n\\,${N})\\,${N - 1})',setpts=N/(${fps}*TB),` : '';
    await run('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(fps * N), '-start_number', String(first * N), '-i', `${dir}/f%07d.jpg`,
      ...(audio ? ['-ss', String(a), '-t', String(b - a), '-i', audio, '-map', '0:v', '-map', '1:a', '-c:a', 'aac', '-b:a', '256k', '-shortest'] : []),
      '-frames:v', String(last - first + 1), // screenshots are full-range sRGB: convert to limited-range BT.709 and tag it, or players show crushed or washed colours
      '-vf', blurVf + 'scale=in_range=pc:out_range=tv:out_color_matrix=bt709,format=yuv420p', '-r', String(fps), '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv',
      '-c:v', 'libx264', '-preset', 'slow', '-crf', String(args.crf || 16), '-movflags', '+faststart', out]);
    console.log(`wrote ${out}${audio ? ' (with ' + inf.audio + ')' : ' (silent)'}`);
    // a full render's frames run to gigabytes (sub-frames x fps x seconds); keep them only for partial renders or on request
    if (!args.range && !args['keep-frames']) { rmSync(dir, { recursive: true, force: true }); console.log(`  removed ${dir} (pass --keep-frames to keep it)`); }
  }
  function formats1() { return !args.formats; }
} finally { close(); }
process.exit(0);

// hash of everything the page can load: the project folder minus renders, audio and dependencies
function sourceHash() {
  const h = createHash('sha1'), root = dirname(PAGE), skip = new Set(['out', 'audio', 'node_modules', '.git', 'refs']);
  const walk = d => { for (const n of readdirSync(d, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
    if (n.name.startsWith('.') || skip.has(n.name)) continue; const p = join(d, n.name);
    if (n.isDirectory()) walk(p); else if (/\.(html|js|mjs|css|json|svg|png|jpe?g|webp|woff2?|ttf|otf)$/i.test(n.name)) h.update(p).update(readFileSync(p)); } };
  walk(root); return h.digest('hex').slice(0, 12);
}

// minimal PNG decoder (8-bit RGB/RGBA, as Chrome writes them) for --verify
function decodePNG(buf) {
  let i = 8, w = 0, hgt = 0, ct = 6; const idat = [];
  while (i < buf.length) {
    const len = buf.readUInt32BE(i), type = buf.toString('ascii', i + 4, i + 8), d = buf.subarray(i + 8, i + 8 + len);
    if (type === 'IHDR') { w = d.readUInt32BE(0); hgt = d.readUInt32BE(4); ct = d[9]; if (d[8] !== 8) throw new Error('PNG bit depth ' + d[8]); }
    else if (type === 'IDAT') idat.push(d); else if (type === 'IEND') break;
    i += 12 + len;
  }
  const bpp = ct === 6 ? 4 : ct === 2 ? 3 : (() => { throw new Error('PNG colour type ' + ct); })(), stride = w * bpp;
  const raw = inflateSync(Buffer.concat(idat)), px = new Uint8Array(hgt * stride);
  for (let y = 0; y < hgt; y++) {
    const f = raw[y * (stride + 1)], src = y * (stride + 1) + 1, o = y * stride;
    for (let x = 0; x < stride; x++) {
      const a = x >= bpp ? px[o + x - bpp] : 0, b = y ? px[o - stride + x] : 0, c = x >= bpp && y ? px[o - stride + x - bpp] : 0, r = raw[src + x];
      let v = r;
      if (f === 1) v = r + a; else if (f === 2) v = r + b; else if (f === 3) v = r + ((a + b) >> 1);
      else if (f === 4) { const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c); v = r + (pa <= pb && pa <= pc ? a : pb <= pc ? b : c); }
      px[o + x] = v & 255;
    }
  }
  return { w, h: hgt, px };
}

function fmtSize(f) { return { '9x16': '1080x1920', '1x1': '1080x1080', '16x9': '1920x1080', '4x5': '1080x1350' }[f] || f; }
