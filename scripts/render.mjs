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
//   node render.mjs --texts                          writes texts.json from the page's texts() (10 samples a second):
//                                                    qc.mjs reads it for read time and the safe area. --video writes
//                                                    out/<name>-<format>.texts.json next to the MP4 by itself
//   node render.mjs --probe=1.2,3.4 --expr="..."     numbers before frames: seeks to each time and prints the page
//                                                    expression as JSON, one line per time (`t` is in scope).
//                                                    --probe=2:3 probes every frame in a span. Example:
//                                                    --probe=2:2.5 --expr="({x: window.cardX, w: L.safe.w})"
// Make:
//   node render.mjs --video [--range=0:4]            frames (parallel, resumable) -> out/<name>-<format>.mp4 with audio
//   node render.mjs --video --formats                every format in VIDEO.formats, same timeline
//   node render.mjs --video --blur=4 [--shutter=0.5] motion blur: 4 sub-frames per frame (or VIDEO.motionBlur)
//   node render.mjs --video --blur=auto              adaptive motion blur (the default when VIDEO.motionBlur is unset or
//                                                    'auto'): a quick quarter-size pass measures how far things move
//                                                    each frame, and each frame gets 1..48 sub-frames so neighbouring
//                                                    samples are at most --blur-px=6 px apart (--blur-max=16; --blur=high: 3 px / 48). Sub-frames
//                                                    never cross a shot() boundary. They are summed exactly, averaged in
//                                                    floating point, TPDF-dithered and quantised once (no 8-bit banding).
//   A full render deletes its frame folder afterwards (--keep-frames keeps it); --range renders keep theirs for resuming.
// Flags: --format=9x16|1x1|16x9|4x5|WxH  --fps=30 (preview renders)  --workers=4  --out=path  --page=index.html
//        --chrome=<path> or CHROME_PATH  --crf=16  --scale=0.5 (sheets: thumbnail size factor)
// Grain: VIDEO.grain (or --grain=0.035) adds film grain at encode, not in the page: a seeded temporal noise plate,
//        softened to film-grain size and overlay-blended (strongest in the midtones, none in pure black or white).
//        Frames stay clean PNGs, so they compress and blur-average fast; 0 = off. Sheets and stills show no grain.
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync, existsSync, statSync, renameSync, readdirSync, rmSync, mkdtempSync, readFileSync } from 'node:fs';
import { dirname, resolve, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { homedir, tmpdir } from 'node:os';
import { createHash } from 'node:crypto';
import { Worker } from 'node:worker_threads';
import { inflateSync, deflateSync, crc32 } from 'node:zlib';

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

async function frame(tab, t, format = 'jpeg', quality = 92, scale = 1) {
  await tab.ev(`window.__seek(${t}).then(() => new Promise(r => requestAnimationFrame(() => r(1))))`);
  const { data } = await tab.send('Page.captureScreenshot', { format, ...(format === 'jpeg' ? { quality } : { optimizeForSpeed: true }), clip: { x: 0, y: 0, width: tab.info.W, height: tab.info.H, scale }, captureBeyondViewport: false, fromSurface: true });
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
  } else if (args.texts && !args.video) {
    if (!info.texts) die('scene.js never called texts((t, L) => [...]): nothing to sample (see the top of lib/engine.js)');
    const out = args.out || 'texts.json', tx = await sampleTexts(probe, dur, fmtName);
    writeFileSync(out, JSON.stringify(tx));
    console.log(`${out}: ${tx.items.length} texts (${['hook', 'title', 'caption', 'label', 'note'].map(k => `${tx.items.filter(i => i.kind === k).length} ${k}`).join(', ')})`);
  } else if (args.probe) {
    if (!args.expr || args.expr === true) die('--probe needs --expr="<page expression>", e.g. --expr="L.safe"');
    let ts;
    if (String(args.probe).includes(':')) { const [p0, p1] = span(args.probe); ts = []; for (let i = Math.round(p0 * fps); i <= Math.round(p1 * fps); i++) ts.push(+(i / fps).toFixed(6)); }
    else ts = nums(args.probe);
    for (const t of ts) {
      const value = await probe.ev(`(async () => { await window.__seek(${t}); const t = ${t}; return (${args.expr}); })()`);
      console.log(JSON.stringify({ t, value }));
    }
    if (probe.errors.length) die('page threw during --probe');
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
    const inf = tab0.info, name = format || fmtName, W = inf.W, H = inf.H;
    const [a, b] = args.range ? span(args.range) : [0, dur];
    const dir = `${outDir}/frames-${name}`; mkdirSync(dir, { recursive: true });
    // motion blur: sub-frames spread over the shutter (0.5 = a 180-degree film shutter). 'auto' measures the motion
    // of every frame and picks the sub-frame count per frame; a number is a fixed count (1 = off)
    const blur = args.blur ?? inf.motionBlur ?? 'auto', shutter = Math.max(0, +(args.shutter ?? inf.shutter ?? 0.5));
    const auto = (String(blur) === 'auto' || String(blur) === 'high') && shutter > 0, NFIX = auto ? 0 : shutter > 0 ? Math.max(1, Math.min(64, Math.round(+blur || 1))) : 1;
    // default 6 px / 16 sub-frames: smooth trails at ~2.3x the speed of 3 px / 48 (measured on a whip: 13.9 s vs 31.9 s);
    // 'high' (VIDEO.motionBlur or --blur=high) keeps 3 px / 48 for final masters with very fast moves
    const HIGH = String(blur) === 'high';
    const PX = Math.max(0.5, +(args['blur-px'] || (HIGH ? 3 : 6))), NMAX = Math.max(1, Math.min(64, Math.round(+(args['blur-max'] || (HIGH ? 48 : 16)))));
    // cached frames are reused only while size, fps, blur settings and every source file are unchanged
    const stamp = `v2 ${W}x${H}@${fps} blur=${auto ? `auto/${PX}px/${NMAX}` : NFIX} s${shutter}#${sourceHash()}`, sf = `${dir}/.stamp`;
    if (existsSync(sf) && readFileSync(sf, 'utf8') !== stamp) { console.log(`  sources, size or blur changed since the last render: discarding cached frames`); rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true }); }
    writeFileSync(sf, stamp);
    const nAll = Math.round(dur * fps), first = Math.round(a * fps), last = Math.min(nAll - 1, Math.round(b * fps) - 1);
    const fileOf = i => `${dir}/f${String(i).padStart(7, '0')}.png`;
    const cuts = [...new Set(inf.shots.map(s => s.t))].filter(t => t > 0 && t < dur).sort((x, y) => x - y);
    const crosses = (t0, t1) => cuts.some(c => c > t0 + 1e-9 && c <= t1 + 1e-9);
    const todo = []; for (let i = first; i <= last; i++) if (!existsSync(fileOf(i)) || statSync(fileOf(i)).size < 100) todo.push(i);
    const workers = Math.max(1, Math.min(+(args.workers || 4), todo.length || 1));
    const tabs = [tab0]; while (tabs.length < workers) tabs.push(await openTab(cdp, format, '#' + tabs.length));
    if (inf.texts) { const tf = `${outDir}/${inf.name}-${name}.texts.json`; mkdirSync(outDir, { recursive: true }); writeFileSync(tf, JSON.stringify(await sampleTexts(tab0, dur, name))); }

    // ---- how many sub-frames each frame gets ----
    let count = () => NFIX;
    if (auto && todo.length) {
      const mf = `${dir}/.motion.json`, need = new Set();
      for (const i of todo) { need.add(i - 1); need.add(i); }
      let motion = existsSync(mf) ? JSON.parse(readFileSync(mf, 'utf8')) : {};
      const pairs = [...need].filter(k => k >= 0 && k + 1 < nAll && !(k in motion) && !crosses(k / fps, (k + 1) / fps)).sort((x, y) => x - y);
      if (pairs.length) {
        const t0 = Date.now(), AS = 0.25;
        // contiguous runs of frames, split across the tabs; each tab keeps its previous frame so a pair costs one capture
        const runs = []; for (const k of pairs) { const r = runs[runs.length - 1]; if (r && r[1] === k) r[1] = k + 1; else runs.push([k, k + 1]); }
        const jobs = []; const per = Math.max(8, Math.ceil(pairs.length / tabs.length / 4));
        for (const [r0, r1] of runs) for (let k = r0; k < r1; k += per) jobs.push([k, Math.min(r1, k + per)]);
        let jn = 0;
        await Promise.all(tabs.map(async tab => {
          while (jn < jobs.length) {
            const [j0, j1] = jobs[jn++]; let prev = null;
            for (let i = j0; i <= j1; i++) {
              const g = grey(decodePNG(await frame(tab, Math.min(dur - 1e-6, i / fps), 'png', 0, AS)));
              if (prev && !crosses((i - 1) / fps, i / fps)) motion[i - 1] = +Math.min(9999, displacement(prev, g) / AS).toFixed(1); // 9999: too fast to measure
              prev = g;
            }
          }
        }));
        writeFileSync(mf, JSON.stringify(motion));
        console.log(`  motion pass: ${pairs.length} frame pairs at quarter size in ${((Date.now() - t0) / 1000).toFixed(1)} s`);
      }
      const at = k => motion[k] ?? 0;
      count = i => { const px = Math.max(at(i - 1), at(i)); return Math.max(1, Math.min(NMAX, Math.ceil(px * shutter / PX - 1e-6))); };
    }
    // sub-frame times for frame i: centred on it, spread over the shutter, clipped at shot boundaries so a sample of one
    // shot never mixes into the next; a clipped shutter gets proportionally fewer samples
    const subTimes = i => {
      const ti = i / fps, N = count(i);
      if (N <= 1) return [Math.min(dur - 1e-6, ti)];
      const half = shutter / fps / 2; let lo = ti - half, hi = ti + half;
      for (const c of cuts) { if (c <= ti + 1e-9 && c > lo) lo = c; if (c > ti + 1e-9 && c < hi) hi = c - 1e-4; }
      lo = Math.max(0, lo); hi = Math.min(dur - 1e-6, hi);
      const n = Math.max(1, Math.round(N * (hi - lo) / (2 * half)));
      return n <= 1 ? [Math.min(dur - 1e-6, ti)] : Array.from({ length: n }, (_, j) => lo + (j + 0.5) / n * (hi - lo));
    };
    const hist = [0, 0, 0, 0]; let subs = 0, nmax = 1;
    for (const i of todo) { const n = subTimes(i).length; subs += n; nmax = Math.max(nmax, n); hist[n <= 1 ? 0 : n <= 8 ? 1 : n <= 24 ? 2 : 3]++; }
    console.log(`${name}: ${todo.length} frames to render (${last - first + 1 - todo.length} cached), ${subs} screenshots, ${workers} workers; ` +
      (auto ? `adaptive blur (shutter ${shutter}, <= ${PX} px between samples): ${hist[0]} frames x1, ${hist[1]} x2-8, ${hist[2]} x9-24, ${hist[3]} x25+, max ${nmax}`
        : NFIX > 1 ? `${NFIX} sub-frames per frame, shutter ${shutter}` : 'no motion blur'));

    let next = 0, done = 0; const start = Date.now();
    // one blender thread per tab: it decodes each sub-frame while the tab captures the next one
    const pool = subs > todo.length ? tabs.map(() => blender()) : [];
    try {
      await Promise.all(tabs.map(async (tab, w) => {
        while (next < todo.length) {
          const i = todo[next++], ts = subTimes(i);
          let buf;
          if (ts.length === 1) buf = await frame(tab, ts[0], 'png');
          else { for (const t of ts) pool[w].add(await frame(tab, t, 'png')); buf = await pool[w].end(i + 1); }
          writeFileSync(fileOf(i) + '.tmp', buf); renameSync(fileOf(i) + '.tmp', fileOf(i));
          if (++done % (fps * 2) === 0 || done === todo.length) { const el = (Date.now() - start) / 1000; console.log(`  ${done}/${todo.length}  ${(el / done * 1000).toFixed(0)} ms/frame  eta ${((todo.length - done) * el / done).toFixed(0)} s`); }
        }
      }));
    } finally { for (const b of pool) b.close(); }
    if (tabs.some(t => t.errors.length)) die('page threw while rendering; frames are suspect. Fix the errors above and re-run.');
    const out = args.out && formats1() ? args.out : `${outDir}/${inf.name}-${name}${args.range ? `-${a}-${b}` : ''}.mp4`;
    const audio = inf.audio && existsSync(resolve(inf.audio)) ? resolve(inf.audio) : '';
    if (inf.audio && !audio) console.warn(`  warning: VIDEO.audio is ${inf.audio} but the file does not exist; rendering silent`);
    await run('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(fps), '-start_number', String(first), '-i', `${dir}/f%07d.png`,
      ...(audio ? ['-ss', String(a), '-t', String(b - a), '-i', audio, ...(+(args.grain ?? inf.grain ?? 0) > 0 ? [] : ['-map', '0:v']), '-map', '1:a', '-c:a', 'aac', '-b:a', '256k', '-shortest'] : []),
      '-frames:v', String(last - first + 1), // screenshots are full-range sRGB: convert to limited-range BT.709 and tag it, or players show crushed or washed colours
      ...encodeFilter(inf, W, H, fps), '-r', String(fps), '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv',
      '-c:v', 'libx264', '-preset', 'slow', '-crf', String(args.crf || 16), '-movflags', '+faststart', out]);
    console.log(`wrote ${out}${audio ? ' (with ' + inf.audio + ')' : ' (silent)'}`);
    // a full render's frames run to gigabytes; keep them only for partial renders or on request
    if (!args.range && !args['keep-frames']) { rmSync(dir, { recursive: true, force: true }); console.log(`  removed ${dir} (pass --keep-frames to keep it)`); }
  }
  function formats1() { return !args.formats; }
  // the video filter: colour conversion, plus film grain when VIDEO.grain / --grain is set
  function encodeFilter(inf, W, H, fps) {
    const conv = 'scale=in_range=pc:out_range=tv:out_color_matrix=bt709,format=yuv420p', g = +(args.grain ?? inf.grain ?? 0);
    if (!(g > 0)) return ['-vf', conv];
    // grey plate + seeded temporal noise, blurred to grain size (about 1.5 px at 1080p), then overlay onto the picture.
    // Overlay on mid-grey is the identity, so only the noise shows; it fades toward black and white like film.
    const s = Math.min(W, H) / 1080, amp = Math.min(100, Math.round(g * 255 * 2.6)), sigma = (0.75 * s).toFixed(2);
    return ['-filter_complex', `color=c=0x808080:s=${W}x${H}:r=${fps},format=gbrp,noise=alls=${amp}:allf=t:all_seed=20261130,gblur=sigma=${sigma}[n];` +
      `[0:v]format=gbrp[v];[v][n]blend=all_mode=overlay:shortest=1,${conv}[out]`, '-map', '[out]'];
  }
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

// texts() sampled at 10 Hz, grouped into one item per text (by id, else kind + text) with its box at every sample
async function sampleTexts(tab, dur, format) {
  const rate = 10, samples = await tab.ev(`(() => { const o = []; for (let i = 0; i <= ${Math.floor(dur * rate)}; i++) { const t = Math.min(${dur}, i / ${rate}); o.push([t, window.__texts(t) || []]); } return o; })()`);
  const open = new Map(), items = [];
  for (const [t, list] of samples) {
    const seen = new Set();
    for (const x of list) {
      const key = x.id != null ? 'id:' + x.id : x.kind + '|' + x.text; if (seen.has(key)) continue; seen.add(key);
      let it = open.get(key);
      if (!it) { it = { text: x.text, kind: x.kind, ...(x.id != null ? { id: x.id } : {}), start: +t.toFixed(2), end: 0, boxes: [] }; open.set(key, it); items.push(it); }
      if (x.text.length > it.text.length) it.text = x.text; // a line typed on: judge the full line
      it.end = +Math.min(dur, t + 1 / rate).toFixed(2); it.boxes.push([+t.toFixed(2), x.x, x.y, x.w, x.h]);
    }
    for (const k of [...open.keys()]) if (!seen.has(k)) open.delete(k);
  }
  const { W, H, safe, shots, genre, loop } = tab.info;
  return { version: 1, format, W, H, duration: dur, rate, safe, shots, genre, loop, items };
}

// grey (0..255 floats) from a decoded PNG
function grey(img) { const n = img.w * img.h, g = new Float32Array(n), p = img.px, k = img.bpp; for (let i = 0; i < n; i++) g[i] = 0.299 * p[i * k] + 0.587 * p[i * k + 1] + 0.114 * p[i * k + 2]; g.w = img.w; g.h = img.h; return g; }
function half(g) { const w = g.w >> 1, h = g.h >> 1, o = new Float32Array(w * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = 2 * y * g.w + 2 * x; o[y * w + x] = (g[i] + g[i + 1] + g[i + g.w] + g[i + g.w + 1]) / 4; } o.w = w; o.h = h; return o; }
// mean absolute difference of an s x s block of A at (x, y) against B shifted by (dx, dy); Infinity off the image
function sad(A, B, x, y, s, dx, dy, limit = Infinity) {
  const w = A.w; if (x + dx < 0 || y + dy < 0 || x + dx + s > w || y + dy + s > A.h) return Infinity;
  let t = 0; const lim = limit * s * s;
  for (let j = 0; j < s; j++) { const a = (y + j) * w + x, b = (y + j + dy) * w + x + dx; for (let i = 0; i < s; i++) t += Math.abs(A[a + i] - B[b + i]); if (t > lim) return Infinity; }
  return t / (s * s);
}
function search(A, B, x, y, s, cx, cy, r) {
  let best = sad(A, B, x, y, s, cx, cy), bx = cx, by = cy;
  for (let dy = cy - r; dy <= cy + r; dy++) for (let dx = cx - r; dx <= cx + r; dx++) { if (dx === cx && dy === cy) continue; const v = sad(A, B, x, y, s, dx, dy, best); if (v < best) { best = v; bx = dx; by = dy; } }
  return [bx, by, best];
}
// largest displacement (in px of a) that blocks which clearly moved agree on between two grey frames. Block matching over a
// 3-level pyramid: a wide search at 1/4 size, refined at 1/2 and full size. Blocks that did not change, are flat, or
// changed in a way no shift explains (a fade, something appearing) are ignored. A match at the edge of the search
// range means "faster than we can measure": Infinity (the caller caps the sub-frame count).
function displacement(a, b) {
  const a1 = half(a), b1 = half(b), a2 = half(a1), b2 = half(b1), BS = 8, R2 = 12;
  const found = [];
  for (let y = 0; y + BS <= a.h; y += BS) for (let x = 0; x + BS <= a.w; x += BS) {
    const z = sad(a, b, x, y, BS, 0, 0); if (z < 2) continue;
    // coarse: a 4 px window at 1/4 size (16 px here), centred on the block
    const x2 = Math.max(0, Math.min(a2.w - 4, (x >> 2) - 1)), y2 = Math.max(0, Math.min(a2.h - 4, (y >> 2) - 1));
    // a far match must clearly beat standing still, or flat areas (any shift fits) fake huge motion
    let [cx, cy, cb] = search(a2, b2, x2, y2, 4, 0, 0, R2); const c0 = sad(a2, b2, x2, y2, 4, 0, 0);
    if (cb > 0.6 * c0 || c0 - cb < 1) cx = cy = 0;
    const x1 = Math.max(0, Math.min(a1.w - 8, (x >> 1) - 2)), y1 = Math.max(0, Math.min(a1.h - 8, (y >> 1) - 2));
    const [fx, fy] = search(a1, b1, x1, y1, 8, 2 * cx, 2 * cy, 2);
    let [dx, dy, s] = search(a, b, x, y, BS, 2 * fx, 2 * fy, 2);
    // repeated shapes (letter stems, stripes) also match far away: a near match almost as good wins
    if (Math.hypot(dx, dy) > 4) { const [lx, ly, ls] = search(a, b, x, y, BS, 0, 0, 3); if (ls <= 1.25 * s + 0.5) { dx = lx; dy = ly; s = ls; cx = cy = 0; } }
    if (s > 0.5 * z) continue;
    found.push(Math.abs(cx) >= R2 || Math.abs(cy) >= R2 ? Infinity : Math.hypot(dx, dy)); // edge of the search: too fast to measure
  }
  // the largest speed that at least two blocks agree on (within 30%): one stray match doesn't set the frame
  found.sort((p, q) => q - p);
  for (let i = 0; i + 1 < found.length; i++) if (found[i + 1] >= 0.7 * found[i]) return found[i];
  return 0;
}
// a worker thread that sums sub-frames exactly (integer), then averages, dithers and encodes one PNG
function blender() {
  const src = `const { inflateSync, deflateSync, crc32 } = require('node:zlib'); const { parentPort } = require('node:worker_threads');
${decodePNG} ${average} ${encodePNG}
let sum = null, n = 0, w = 0, h = 0, bpp = 3;
parentPort.on('message', m => {
  if (m.op === 'add') { const img = decodePNG(Buffer.from(m.buf)); if (!sum) { sum = new Uint16Array(img.px.length); w = img.w; h = img.h; bpp = img.bpp; } const p = img.px; for (let q = 0; q < p.length; q++) sum[q] += p[q]; n++; }
  else { const png = encodePNG(w, h, average(sum, n, m.seed), bpp); sum = null; n = 0; parentPort.postMessage(png); }
});`;
  const wk = new Worker(src, { eval: true }); let wait = null;
  wk.on('message', m => { const f = wait; wait = null; f[0](Buffer.from(m.buffer, m.byteOffset, m.length)); });
  wk.on('error', e => { if (wait) wait[1](e); else die('blender thread: ' + e.message); });
  return {
    add: buf => wk.postMessage({ op: 'add', buf }),
    end: seed => new Promise((ok, bad) => { wait = [ok, bad]; wk.postMessage({ op: 'end', seed }); }),
    close: () => wk.terminate(),
  };
}
// sum / n, quantised once; values that fall between two levels get TPDF dither (two uniform randoms), seeded per
// frame so a re-render is identical. Exact averages (still pixels) stay exact.
function average(sum, n, seed) {
  const out = new Uint8Array(sum.length); let r = (seed * 2654435761) >>> 0 || 1;
  const rnd = () => { r ^= r << 13; r >>>= 0; r ^= r >>> 17; r ^= r << 5; r >>>= 0; return r / 4294967296; };
  for (let i = 0; i < sum.length; i++) { const s = sum[i]; if (s % n === 0) { out[i] = s / n; continue; } const v = Math.round(s / n + rnd() - rnd()); out[i] = v < 0 ? 0 : v > 255 ? 255 : v; }
  return out;
}
// minimal PNG encoder (8-bit RGB/RGBA, Sub filter, fast deflate)
function encodePNG(w, h, px, bpp) {
  const stride = w * bpp, raw = Buffer.alloc((stride + 1) * h);
  for (let y = 0; y < h; y++) { const o = y * (stride + 1), s = y * stride; raw[o] = 1; for (let x = 0; x < stride; x++) raw[o + 1 + x] = (px[s + x] - (x >= bpp ? px[s + x - bpp] : 0)) & 255; }
  const chunk = (type, data) => { const len = Buffer.alloc(4), crc = Buffer.alloc(4), td = Buffer.concat([Buffer.from(type, 'ascii'), data]); len.writeUInt32BE(data.length); crc.writeUInt32BE(crc32(td)); return Buffer.concat([len, td, crc]); };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = bpp === 4 ? 6 : 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw, { level: 1 })), chunk('IEND', Buffer.alloc(0))]);
}

// minimal PNG decoder (8-bit RGB/RGBA, as Chrome writes them) for --verify and motion blur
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
  return { w, h: hgt, px, bpp };
}

function fmtSize(f) { return { '9x16': '1080x1920', '1x1': '1080x1080', '16x9': '1920x1080', '4x5': '1080x1350' }[f] || f; }
