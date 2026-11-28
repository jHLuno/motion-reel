#!/usr/bin/env node
// qc.mjs: checks a finished MP4 the way a picky editor would, before anyone else sees it. Needs ffmpeg/ffprobe.
//   node qc.mjs out/reel-9x16.mp4 [--loop] [--expect=15] [--sheet=out/check/master.jpg]
// Reports (FAIL makes the exit code 1):
//   FAIL  duration off by > 1 frame from --expect; no video; odd size; not yuv420p (won't play everywhere)
//   FAIL  first frame nearly empty (one flat colour): the feed shows frame 0 as the thumbnail and the hook
//   FAIL  --loop and the last frame doesn't match the first
//   FAIL  more than 3 full-frame flashes within any second (photosensitivity guideline)
//   WARN  dead stretches: > 1.2 s where almost nothing moves (a hold must be a decision, not an accident);
//         intended holds go in --holds=13.6-15,20-21.5 and are skipped
//   WARN  audio missing, loudness outside -16..-12 LUFS, true peak above -1 dBTP
//   WARN  hook: almost no change in the first 0.5 s
// Always writes a contact sheet of the encoded master (2 frames/s) for you to read: the encode is what ships.
import { spawnSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';

const pos = process.argv.slice(2).filter(a => !a.startsWith('--'));
const A = Object.fromEntries(process.argv.slice(2).filter(a => a.startsWith('--')).map(a => { const i = a.indexOf('='); return i < 0 ? [a.slice(2), true] : [a.slice(2, i), a.slice(i + 1)]; }));
const file = pos[0]; if (!file) { console.error('usage: node qc.mjs <video.mp4> [--loop] [--expect=seconds]'); process.exit(1); }
const sh = (cmd, a, buf = false) => { const r = spawnSync(cmd, a, { maxBuffer: 1 << 30, encoding: buf ? 'buffer' : 'utf8' }); if (r.status) { console.error(`${cmd} failed: ${r.stderr}`); process.exit(1); } return r; };
const fails = [], warns = [], notes = [];

const probe = JSON.parse(sh('ffprobe', ['-v', 'error', '-show_streams', '-show_format', '-of', 'json', file]).stdout);
const v = probe.streams.find(s => s.codec_type === 'video'), au = probe.streams.find(s => s.codec_type === 'audio');
if (!v) { console.log('FAIL no video stream'); process.exit(1); }
const [fn, fd] = v.r_frame_rate.split('/').map(Number), fps = fn / fd, dur = +probe.format.duration;
notes.push(`${v.width}x${v.height} ${fps.toFixed(2)} fps ${dur.toFixed(3)} s ${v.codec_name} ${v.pix_fmt}${au ? `, audio ${au.codec_name} ${au.sample_rate} Hz` : ', no audio'}`);
if (v.pix_fmt !== 'yuv420p') fails.push(`pixel format ${v.pix_fmt}: re-encode with -pix_fmt yuv420p or it won't play on phones/Safari`);
if (v.width % 2 || v.height % 2) fails.push('odd frame size: H.264 needs even width and height');
if (A.expect && Math.abs(dur - +A.expect) > 1.5 / fps) fails.push(`duration ${dur.toFixed(3)} s, expected ${A.expect} s`);

// ---- picture: decode tiny grey frames ----
const w = 64, h = Math.max(2, Math.round(64 * v.height / v.width / 2) * 2);
const raw = sh('ffmpeg', ['-v', 'error', '-i', file, '-vf', `scale=${w}:${h}:flags=area,format=gray`, '-f', 'rawvideo', '-'], true).stdout;
const n = Math.floor(raw.length / (w * h)), fr = i => raw.subarray(i * w * h, (i + 1) * w * h);
const mean = b => b.reduce((a, x) => a + x, 0) / b.length;
const sd = b => { const m = mean(b); return Math.sqrt(b.reduce((a, x) => a + (x - m) ** 2, 0) / b.length); };
const diff = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += Math.abs(a[i] - b[i]); return s / a.length; };
if (n < 2) fails.push('fewer than 2 frames decoded');
else {
  if (sd(fr(0)) < 2.5) fails.push(`frame 0 is one flat colour (sd ${sd(fr(0)).toFixed(1)}): open on something already on screen; the first frame is the thumbnail`);
  const d = []; for (let i = 1; i < n; i++) d.push(diff(fr(i), fr(i - 1)));
  // hook
  // measured at 256 px wide: small UI motion (a cursor, a counter) is a valid hook but vanishes at 64 px
  const hw = 256, hh = Math.max(2, Math.round(hw * v.height / v.width / 2) * 2);
  const hr = sh('ffmpeg', ['-v', 'error', '-t', '0.6', '-i', file, '-vf', `scale=${hw}:${hh}:flags=area,format=gray`, '-f', 'rawvideo', '-'], true).stdout;
  const hn = Math.floor(hr.length / (hw * hh)), hf = k => hr.subarray(k * hw * hh, (k + 1) * hw * hh);
  let changed = 0; for (let k = 1; k < hn; k++) { const a = hf(k), b = hf(k - 1); for (let q = 0; q < a.length; q++) if (Math.abs(a[q] - b[q]) > 8) changed++; }
  if (hn > 1 && changed / (hw * hh) < 0.01) warns.push(`hook: under 1% of the frame changes in the first 0.6 s: the first 2 s decide the scroll; open mid-action`);
  // dead stretches
  let run = 0, start = 0; const dead = [];
  for (let i = 0; i < d.length; i++) { if (d[i] < 0.15) { if (!run) start = i; run++; } else { if (run / fps > 1.2) dead.push([start / fps, (start + run) / fps]); run = 0; } }
  if (run / fps > 1.2) dead.push([start / fps, (start + run) / fps]);
  const holds = A.holds ? String(A.holds).split(',').map(h => h.split('-').map(Number)) : [];
  const inHold = ([a, b]) => holds.some(([h0, h1]) => a >= h0 - 0.1 && b <= h1 + 0.1);
  for (let k = dead.length - 1; k >= 0; k--) if (inHold(dead[k])) { notes.push(`intended hold ${dead[k][0].toFixed(2)}-${dead[k][1].toFixed(2)} s`); dead.splice(k, 1); }
  if (dead.length) warns.push(`dead stretches (nothing moves): ${dead.map(([a, b]) => `${a.toFixed(2)}-${b.toFixed(2)} s`).join(', ')}. If a hold is intended, give it life (breathing scale, drifting light, a blink)`);
  // flashes: big global luminance jumps
  const lum = []; for (let i = 0; i < n; i++) lum.push(mean(fr(i)));
  const flashT = []; for (let i = 1; i < n; i++) if (Math.abs(lum[i] - lum[i - 1]) > 0.2 * 255) flashT.push(i / fps);
  for (let i = 0; i < flashT.length; i++) { const k = flashT.filter(t => t >= flashT[i] && t < flashT[i] + 1).length; if (k > 3) { fails.push(`${k} full-frame flashes within 1 s at ${flashT[i].toFixed(2)} s: max 3 per second (photosensitive viewers)`); break; } }
  // loop
  if (A.loop) { const ld = diff(fr(0), fr(n - 1)); if (ld > 3) fails.push(`--loop: last frame differs from the first (mean diff ${ld.toFixed(1)}/255); the loop will jump`); else notes.push(`loop seam ok (diff ${ld.toFixed(2)})`); }
  // pace
  const cuts = d.filter(x => x > 25).length; notes.push(`${cuts} hard cuts, mean motion ${mean(d).toFixed(2)}/255 per frame`);
}

// ---- sound ----
if (!au) warns.push('no audio track: a silent reel loses to one with sound; run synth.mjs or set VIDEO.audio');
else {
  const r = spawnSync('ffmpeg', ['-v', 'info', '-nostats', '-i', file, '-map', '0:a:0', '-af', 'ebur128=peak=true', '-f', 'null', '-'], { encoding: 'utf8' });
  const I = +(r.stderr.match(/I:\s+(-?[\d.]+) LUFS/g)?.pop()?.match(/-?[\d.]+/)?.[0] ?? NaN), P = +(r.stderr.match(/Peak:\s+(-?[\d.]+) dBFS/g)?.pop()?.match(/-?[\d.]+/)?.[0] ?? NaN);
  notes.push(`loudness ${I} LUFS, true peak ${P} dBTP`);
  if (!(I >= -16 && I <= -12)) warns.push(`loudness ${I} LUFS: aim for -14 (synth.mjs does this; for a supplied track: ffmpeg -af loudnorm=I=-14:TP=-1.5)`);
  if (P > -1) warns.push(`true peak ${P} dBTP: above -1 clips after the platform re-encodes`);
}

// ---- contact sheet of the master ----
const out = A.sheet || file.replace(/\.mp4$/, '') + '-master-sheet.jpg';
mkdirSync(dirname(out), { recursive: true });
const cols = v.height > v.width ? 8 : 5, tw = v.height > v.width ? 200 : 320, rows = Math.ceil(dur * 2 / cols);
sh('ffmpeg', ['-v', 'error', '-y', '-i', file, '-vf', `fps=2,scale=${tw}:-2,tile=${cols}x${rows}:padding=4:color=0x202020`, '-frames:v', '1', '-q:v', '3', out]);
notes.push(`master contact sheet (2 frames/s, left to right): ${out}`);

for (const x of notes) console.log('     ' + x);
for (const x of warns) console.log('WARN ' + x);
for (const x of fails) console.log('FAIL ' + x);
console.log(fails.length ? `qc: ${fails.length} fail, ${warns.length} warn` : `qc: pass (${warns.length} warn)`);
process.exit(fails.length ? 1 : 0);
