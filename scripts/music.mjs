#!/usr/bin/env node
// music.mjs: find a real track for the film and the window of it to use. Needs ffmpeg; `get` needs yt-dlp.
//
//   node music.mjs index                                   measure every track in the pack (BPM, energy, lifts, tone)
//   node music.mjs pick --dur=30 --bpm=110-130 --energy=high --lift=8 [--tone=dark|bright] [--words=funk] [--n=6]
//   node music.mjs get "https://youtu.be/..."               download any link yt-dlp knows (YouTube, SoundCloud, ...)
//   node music.mjs get "phonk instrumental 2024"            or search YouTube and take the first hit
//   node music.mjs show <file>                             measure one file
//
// pick prints the best tracks with the second to start them at, so the film's beats and its lift (the drop) land
// where the picture wants them:
//   --dur     film length (s). The window must fit inside the track.
//   --lift    film time (s) of the hero shot: the window is placed so a lift (bar much louder than the one before)
//             falls there. Omit for "even energy, no drop needed".
//   --bpm     range or single value; half and double tempo count too (a 65 BPM track cuts like 130).
//   --energy  low | mid | high, relative to the rest of the pack.   --tone  dark | bright (spectral centre).
//   --words   words that must appear in the file name.             --avoid  file names to skip (comma list).
// Then: synth.mjs --sfx-only --track=<file> --track-start=<s> --dur=<film> --cues=cues.json --pack, and
// beats.mjs <file> --start=<s> --dur=<film> --out=beats.js to cut on its beats.
//
// Tracks live in <pack>/music (downloads go to <pack>/music/fetched); without a pack, in ./assets/music.
// Use: the user makes non-commercial films, so any track is fair game for their own films. Write the track's name
// in the film's README; if a film is ever published commercially, swap the music first.
import { readdirSync, readFileSync, writeFileSync, existsSync, mkdirSync, statSync } from 'node:fs';
import { join, basename, relative } from 'node:path';
import { spawnSync } from 'node:child_process';
import { cpus } from 'node:os';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { fileURLToPath } from 'node:url';
import { decode, analyse } from './beats.mjs';
import { packRoot } from './assets.mjs';

const EXT = /\.(mp3|wav|m4a|aac|flac|ogg|opus|webm)$/i;

function measure(file) {
  const x = decode(file);          // same rate as beats.mjs, so tempo and lifts agree
  const a = analyse(x);
  if (!a) return null;
  // bars kept compact: [time, energy]; beats are recomputed by beats.mjs on the chosen window
  return { bpm: a.bpm, duration: a.duration, loudness: a.loudness, brightness: a.brightness,
    bars: a.bars.map(b => [+b.t.toFixed(2), +b.e.toFixed(4)]), lifts: a.lifts.map(t => +t.toFixed(2)) };
}

if (!isMainThread) {
  for (const f of workerData) { let m = null; try { m = measure(f); } catch {} parentPort.postMessage({ f, m }); }
}

const pos = process.argv.slice(2).filter(a => !a.startsWith('--'));
const A = Object.fromEntries(process.argv.slice(2).filter(a => a.startsWith('--')).map(a => { const i = a.indexOf('='); return i < 0 ? [a.slice(2), true] : [a.slice(2, i), a.slice(i + 1)]; }));
const root = packRoot();
const dir = root ? join(root, 'music') : join(process.cwd(), 'assets/music');
const idxFile = join(dir, 'music-index.json');
const walk = d => existsSync(d) ? readdirSync(d, { withFileTypes: true }).flatMap(e => e.name.startsWith('.') ? [] : e.isDirectory() ? walk(join(d, e.name)) : EXT.test(e.name) ? [join(d, e.name)] : []) : [];
const load = () => existsSync(idxFile) ? JSON.parse(readFileSync(idxFile, 'utf8')) : {};
const save = ix => writeFileSync(idxFile, JSON.stringify(ix));

async function index(files, ix) {
  const todo = files.filter(f => { const k = relative(dir, f), s = statSync(f); return !ix[k] || ix[k].size !== s.size; });
  if (!todo.length) return ix;
  const n = Math.max(1, Math.min(cpus().length - 1, todo.length)), parts = Array.from({ length: n }, (_, i) => todo.filter((_, j) => j % n === i));
  let done = 0;
  await Promise.all(parts.map(p => new Promise(res => {
    const w = new Worker(fileURLToPath(import.meta.url), { workerData: p });
    w.on('message', ({ f, m }) => { done++; if (m) ix[relative(dir, f)] = { ...m, size: statSync(f).size }; if (done % 25 === 0 || done === todo.length) process.stderr.write(`  measured ${done}/${todo.length}\n`); });
    w.on('exit', res); w.on('error', res);
  })));
  save(ix); return ix;
}

const pct = (arr, v) => arr.filter(a => a <= v).length / arr.length;

function pick(ix) {
  const dur = +(A.dur || 15), want = A.lift != null ? +A.lift : null, n = +(A.n || 6);
  const [bl, bh] = A.bpm ? String(A.bpm).split('-').map(Number).concat([]).map((v, i, a) => v || a[0]) : [0, 999];
  const words = A.words ? String(A.words).toLowerCase().split(/[ ,]+/) : [], avoid = A.avoid ? String(A.avoid).toLowerCase().split(',') : [];
  const all = Object.entries(ix), louds = all.map(([, m]) => m.loudness), brights = all.map(([, m]) => m.brightness);
  const out = [];
  for (const [k, m] of all) {
    const name = k.toLowerCase();
    if (words.some(w => !name.includes(w)) || avoid.some(w => w && name.includes(w))) continue;
    if (m.duration < dur + 2) continue;
    // tempo: accept the track's tempo, half or double
    const tempos = [m.bpm, m.bpm * 2, m.bpm / 2], tempo = tempos.find(b => b >= bl - 0.5 && b <= bh + 0.5);
    if (!tempo) continue;
    let s = 0;
    const e = pct(louds, m.loudness), b = pct(brights, m.brightness);
    if (A.energy === 'high') s += e; else if (A.energy === 'low') s += 1 - e; else if (A.energy === 'mid') s += 1 - 2 * Math.abs(e - 0.5);
    if (A.tone === 'bright') s += b; else if (A.tone === 'dark') s += 1 - b;
    // window: start on a bar; with --lift, a lift lands within 0.15 s of it; prefer a full window (no quiet tail)
    let best = null;
    for (const [t] of m.bars) {
      if (t + dur > m.duration - 0.5) break;
      const inWin = m.bars.filter(([bt]) => bt >= t && bt < t + dur), mean = inWin.reduce((a, [, v]) => a + v, 0) / (inWin.length || 1);
      const peak = Math.max(...m.bars.map(([, v]) => v)) || 1;
      let w = mean / peak;
      if (want != null) {
        const hit = m.lifts.map(l => Math.abs(l - t - want)).reduce((a, d) => Math.min(a, d), 9);
        w += hit < 0.15 ? 1.5 : hit < 0.6 ? 0.5 : 0;
      }
      if (!best || w > best.w) best = { t, w };
    }
    if (!best) continue;
    const lb = want == null ? 0 : (d => d < 0.15 ? 1.5 : d < 0.6 ? 0.5 : 0)(m.lifts.map(l => Math.abs(l - best.t - want)).reduce((a, d) => Math.min(a, d), 9));
    // windows to re-measure: the best-energy one, plus those that put a whole-track lift on the wanted time
    const alts = want == null ? [] : m.lifts.map(l => l - want).filter(t0 => t0 >= 0 && t0 + dur <= m.duration - 0.5).slice(0, 3);
    out.push({ k, m, tempo, start: best.t, alts, score: s + best.w, liftBonus: lb, lift: want != null && m.lifts.some(l => Math.abs(l - best.t - want) < 0.15) });
  }
  out.sort((a, b) => b.score - a.score);
  if (!out.length) { console.log('no track fits; widen --bpm, drop --words, or `get` one'); return; }
  // re-measure the best windows exactly as beats.mjs will (same decode, same window), so the lift printed here is the
  // lift beats.js reports; the whole-track index only shortlists
  for (const o of out.slice(0, n * 2)) {
    let bestW = null;
    for (const st of [o.start, ...(o.alts || [])]) {
      try {
        const w = analyse(decode(join(dir, o.k), { start: st, dur }));
        if (!w) continue;
        const lifts = w.lifts.map(l => +l.toFixed(2)), hit = want == null ? 9 : lifts.reduce((m, l) => Math.min(m, Math.abs(l - want)), 9);
        const bonus = want == null ? 0 : hit < 0.15 ? 1.5 : hit < 0.6 ? 0.5 : 0;
        if (!bestW || bonus > bestW.bonus) bestW = { st, lifts, bonus, hit, bpm: w.bpm };
      } catch {}
    }
    if (bestW) { o.start = bestW.st; o.lifts = bestW.lifts; o.lift = bestW.hit < 0.15; o.tempo = bestW.bpm; o.score += bestW.bonus - (o.liftBonus || 0); }
  }
  out.splice(n * 2); out.sort((a, b) => b.score - a.score);
  console.log(`${out.length} tracks fit; best ${Math.min(n, out.length)}:`);
  for (const o of out.slice(0, n))
    console.log(`  ${o.score.toFixed(2)}  ${o.tempo.toFixed(0)} BPM  start ${o.start.toFixed(2)} s  lifts in the window at ${o.lifts ? o.lifts.slice(0, 4).join(', ') || 'none' : '?'} s${o.lift ? ` (one on ${A.lift} s)` : ''}  ${(o.m.duration / 60).toFixed(1)} min  ${join(dir, o.k)}`);
  console.log(`then: synth.mjs --sfx-only --track="<file>" --track-start=<start> --dur=${dur} --cues=cues.json --pack`);
}

async function get(what) {
  const yt = spawnSync('yt-dlp', ['--version']);
  if (yt.status !== 0) { console.error('get needs yt-dlp (brew install yt-dlp)'); process.exit(1); }
  const dest = join(dir, 'fetched'); mkdirSync(dest, { recursive: true });
  const src = /^https?:\/\//.test(what) ? what : `ytsearch8:${what}`;
  const r = spawnSync('yt-dlp', ['-x', '--audio-format', 'm4a', '--no-playlist', '--restrict-filenames', '--max-filesize', '60M', '--max-downloads', '1', '--match-filter', '!is_live & !was_live & duration < 600',
    '-o', join(dest, '%(title).80s.%(ext)s'), '--print', 'after_move:filepath', src], { encoding: 'utf8' });
  const got = r.stdout.trim();
  if (!got) { console.error(r.stderr.trim().split('\n').slice(-3).join('\n')); process.exit(1); }
  const file = got.split('\n').pop();
  const ix = await index([file], load()), m = ix[relative(dir, file)];
  console.log(`${file}\n  ${m ? `${m.bpm} BPM, ${(m.duration / 60).toFixed(1)} min, lifts at ${m.lifts.slice(0, 8).join(', ')} s` : 'could not measure'}`);
}

const cmd = isMainThread ? pos[0] : 'worker';
if (cmd === 'index') { const ix = await index(walk(dir), load()); console.log(`${Object.keys(ix).length} tracks measured -> ${idxFile}`); }
else if (cmd === 'pick') pick(await index(walk(dir), load()));
else if (cmd === 'get' && pos[1]) await get(pos.slice(1).join(' '));
else if (cmd === 'show' && pos[1]) console.log(JSON.stringify({ ...measure(pos[1]), bars: undefined }, null, 1));
else if (cmd !== 'worker') { console.error(readFileSync(fileURLToPath(import.meta.url), 'utf8').split('\n').slice(1, 22).map(l => l.replace(/^\/\/ ?/, '')).join('\n')); process.exit(1); }
