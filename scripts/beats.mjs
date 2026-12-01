#!/usr/bin/env node
// beats.mjs: measure a supplied track so the picture can be cut on it. Needs ffmpeg.
//   node beats.mjs song.mp3 [--out=beats.js] [--min=70 --max=180] [--start=12.5 --dur=15]
// Writes beats.js (window.BEATS = {bpm, beats[], downbeat, perBar, energy[], peaks[]}) for index.html, and prints a
// summary: tempo, the first downbeat, and the loudest bars (where a drop or the hero shot belongs).
// --start/--dur cut a window of the song first (the film's audio then starts at --start; trim the track the same way).
// Check it by ear-and-eye: render with B.measured(BEATS) and a flash on g.pulse(t); if it drifts, pass --min/--max to
// stop half/double-tempo picks.
import { spawnSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

// Decode a file (or a window of it) to mono samples.
export function decode(file, { start, dur, sr = 22050 } = {}) {
  const r = spawnSync('ffmpeg', ['-v', 'error', ...(start ? ['-ss', String(start)] : []), ...(dur ? ['-t', String(dur)] : []), '-i', file, '-ac', '1', '-ar', String(sr), '-f', 'f32le', '-'], { maxBuffer: 1 << 30 });
  if (r.status) throw new Error(r.stderr.toString());
  return new Float32Array(r.stdout.buffer, r.stdout.byteOffset, r.stdout.length / 4);
}

// Tempo, beats, downbeat phase, loudness per beat, lifts, and brightness of mono samples.
export function analyse(x, { SR = 22050, min = 70, max = 180 } = {}) {
  const dur = x.length / SR;
  // ---- onset strength: spectral flux on a log-magnitude spectrogram ----
  const NF = 1024, HOP = 256, fr = SR / HOP;
  function fft(re, im) { const n = re.length; for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; } } for (let len = 2; len <= n; len <<= 1) { const a = -2 * Math.PI / len, wr = Math.cos(a), wi = Math.sin(a); for (let i = 0; i < n; i += len) { let cr = 1, ci = 0; for (let k = 0; k < len / 2; k++) { const ur = re[i + k], ui = im[i + k], vr = re[i + k + len / 2] * cr - im[i + k + len / 2] * ci, vi = re[i + k + len / 2] * ci + im[i + k + len / 2] * cr; re[i + k] = ur + vr; im[i + k] = ui + vi; re[i + k + len / 2] = ur - vr; im[i + k + len / 2] = ui - vi; const t = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = t; } } } }
  const win = Float32Array.from({ length: NF }, (_, i) => 0.5 - 0.5 * Math.cos(2 * Math.PI * i / NF));
  const nFrames = Math.max(0, Math.floor((x.length - NF) / HOP));
  const flux = new Float32Array(nFrames), low = new Float32Array(nFrames), rms = new Float32Array(nFrames);
  let prev = new Float32Array(NF / 2), cen = 0, cw = 0;
  const lowBin = Math.round(150 / (SR / NF));
  for (let f = 0; f < nFrames; f++) {
    const re = new Float32Array(NF), im = new Float32Array(NF); let e = 0;
    for (let i = 0; i < NF; i++) { const v = x[f * HOP + i]; re[i] = v * win[i]; e += v * v; }
    fft(re, im); let s = 0, l = 0; const mag = new Float32Array(NF / 2);
    for (let k = 1; k < NF / 2; k++) { mag[k] = Math.log1p(100 * Math.hypot(re[k], im[k])); cen += k * mag[k]; cw += mag[k]; const d = mag[k] - prev[k]; if (d > 0) { s += d; if (k <= lowBin) l += d; } }
    flux[f] = s; low[f] = l; rms[f] = Math.sqrt(e / NF); prev = mag;
  }
  // remove the local mean so sustained loudness doesn't count as onsets
  const sm = new Float32Array(nFrames), W = Math.round(fr * 0.5);
  for (let f = 0; f < nFrames; f++) { let a = 0, n = 0; for (let k = Math.max(0, f - W); k < Math.min(nFrames, f + W); k++) { a += flux[k]; n++; } sm[f] = Math.max(0, flux[f] - a / n); }

  // ---- tempo: autocorrelation of the onset curve, weighted toward ~120 BPM ----
  const minB = +min, maxB = +max;
  let best = 0, bestLag = 0;
  for (let lag = Math.floor(fr * 60 / maxB); lag <= Math.ceil(fr * 60 / minB); lag++) {
    let c = 0; for (let f = lag; f < nFrames; f++) c += sm[f] * sm[f - lag];
    const bpm = 60 * fr / lag, w = Math.exp(-0.5 * (Math.log2(bpm / 120) / 0.9) ** 2);
    if (c * w > best) { best = c * w; bestLag = lag; }
  }
  if (!bestLag) return null;
  // refine to a fractional lag with a parabola through the neighbours
  const ac = lag => { let c = 0; for (let f = lag; f < nFrames; f++) c += sm[f] * sm[f - lag]; return c; };
  const [y0, y1, y2] = [ac(bestLag - 1), ac(bestLag), ac(bestLag + 1)], dl = (y0 - y2) / (2 * (y0 - 2 * y1 + y2) || 1);
  const period = (bestLag + (Math.abs(dl) < 1 ? dl : 0)) / fr, bpm = 60 / period;

  // ---- beat tracking: dynamic programming (Ellis 2007), so beats follow small drifts in a real recording ----
  // onsets normalised by their spread so the tempo penalty (tightness 100, as in Ellis) means the same for any track
  const sdv = Math.sqrt(sm.reduce((a, v) => a + v * v, 0) / nFrames) || 1;
  const pf = period * fr, score = Float32Array.from(sm, v => v / sdv), back = new Int32Array(nFrames).fill(-1);
  for (let f = 0; f < nFrames; f++) {
    let bs = -1e9, bi = -1;
    for (let p = Math.max(0, Math.round(f - 2 * pf)); p <= f - Math.round(pf / 2); p++) { const v = score[p] - 100 * Math.log((f - p) / pf) ** 2; if (v > bs) { bs = v; bi = p; } }
    if (bi >= 0) { score[f] += bs; back[f] = bi; }
  }
  let f = 0; for (let k = Math.max(0, nFrames - Math.round(pf)); k < nFrames; k++) if (score[k] > score[f]) f = k;
  const idx = []; while (f >= 0) { idx.push(f); f = back[f]; } idx.reverse();
  const beats = idx.map(i => +((i * HOP + NF / 2) / SR).toFixed(4));

  // ---- downbeat: the phase (of 4) with the most low-end onset ----
  const perBar = 4; let down = 0, dv = -1;
  for (let ph = 0; ph < perBar; ph++) { let v = 0; for (let i = ph; i < idx.length; i += perBar) v += low[idx[i]] + 0.3 * sm[idx[i]]; if (v > dv) { dv = v; down = ph; } }
  // loudness per beat, and the loudest bars
  const energy = idx.map((i, k) => { const j = idx[k + 1] ?? nFrames; let a = 0; for (let q = i; q < j; q++) a += rms[q]; return +(a / Math.max(1, j - i)).toFixed(4); });
  const bars = []; for (let k = down; k < beats.length; k += perBar) bars.push({ t: beats[k], e: energy.slice(k, k + perBar).reduce((a, b) => a + b, 0) / perBar });
  // a "lift" is a bar that's much louder than the bar before it: the drop, the chorus
  const lifts = bars.map((b, i) => ({ t: b.t, jump: i ? b.e / Math.max(1e-6, bars[i - 1].e) : 0 })).filter(b => b.jump > 1.35).map(b => b.t);

  const loud = rms.reduce((a, v) => a + v, 0) / Math.max(1, nFrames);
  return { duration: +dur.toFixed(3), bpm: +bpm.toFixed(2), perBar, downbeat: down, beats, energy, lifts, bars,
    loudness: +loud.toFixed(4), brightness: +((cen / (cw || 1)) * SR / NF).toFixed(0) };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const pos = process.argv.slice(2).filter(a => !a.startsWith('--'));
  const A = Object.fromEntries(process.argv.slice(2).filter(a => a.startsWith('--')).map(a => { const i = a.indexOf('='); return i < 0 ? [a.slice(2), true] : [a.slice(2, i), a.slice(i + 1)]; }));
  if (!pos[0]) { console.error('usage: node beats.mjs <audio file> [--out=beats.js]'); process.exit(1); }
  let x; try { x = decode(pos[0], { start: A.start, dur: A.dur }); } catch (e) { console.error(e.message); process.exit(1); }
  const res = analyse(x, { min: A.min || 70, max: A.max || 180 });
  if (!res) { console.error('beats: no tempo found (silent or too short?)'); process.exit(1); }
  const { bars, loudness, brightness, ...rest } = res, { bpm, beats, lifts, downbeat: down } = res, dur = res.duration;
  const maxE = Math.max(...bars.map(b => b.e));
  const data = { source: pos[0], start: +(A.start || 0), ...rest };
  const out = A.out || 'beats.js';
  writeFileSync(out, out.endsWith('.json') ? JSON.stringify(data) : `// generated by beats.mjs from ${pos[0]}\nwindow.BEATS = ${JSON.stringify(data)};\n`);
  console.log(`${out}: ${bpm.toFixed(1)} BPM, ${beats.length} beats over ${dur.toFixed(1)} s, first downbeat ${beats[down]?.toFixed(2)} s`);
  console.log(`loudest bars: ${bars.slice().sort((a, b) => b.e - a.e).slice(0, 4).map(b => b.t.toFixed(2) + 's').join(', ')}  (max energy ${maxE.toFixed(3)})`);
  console.log(`lifts (bar much louder than the one before; cut the hero shot here): ${lifts.length ? lifts.map(t => t.toFixed(2) + 's').join(', ') : 'none'}`);
}
