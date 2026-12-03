#!/usr/bin/env node
// synth.mjs: an original score + sound effects on the picture's timeline, synthesised in Node. Nothing to license.
//
//   node synth.mjs --dur=15 --bpm=120 --mood=drive --cues=cues.json --out=audio/mix.wav
//   node synth.mjs --sfx-only --track=song.mp3 --cues=cues.json --out=audio/mix.wav   SFX over a supplied track
//
// --mood      drive (four-on-the-floor, plucks) | glow (warm pads, soft kick) | tense (pulse, low drone, risers)
//             | tick (minimal clicks + sub, for UI films) | none (SFX only)
// --key       root note: A, C#, F ... (default A)   --minor / --major (default by mood)
// --sections  "intro:0-2,main:2-12,outro:12-15": intro = no drums, main = full, break = pad only, outro = fade
//             Put the drop on the shot that carries the film. Times are seconds; snap them to the bar.
// --hit=4.0   a downbeat accent (crash + sub drop) at these times, comma separated
// --end=14.5  a final chord + bell that rings out at this time (cut the last shot here)
// --loop      seamless loop: no fade-out; whatever rings past the end is wrapped onto the start
// --seed=7    variation in the arp and drum fills; same seed = same audio
// --cues      JSON [{t, sound, vol, pitch, pan}] from `render.mjs --cues`. Sounds:
//             whoosh swoosh hit thud pop click tick type riser drop glitch chime sparkle swipe bloop shutter page tear crumple
//             Each sound is placed by its measured shape, so what you hear lands on the cue: hits, clicks, pops and
//             every other short sound put their attack (onset) on it; whoosh, swoosh and swipe put their loudest
//             point on it; a riser ends on it. Pack samples and `file:` cues are measured the same way. A cue can
//             override with align: 'onset' | 'peak' | 'end' | 'start'.
// --lead=0.008 every cue sounds this many seconds early (default 8 ms, half a frame at 60 fps): sound may lead
//             the picture by up to a frame and must never lag. --lead=0 puts it exactly on the cue.
// --align-log print where each cue's sound was anchored
// --pack      use real samples from the media pack (assets.mjs) for these cue names where it has a matching category;
//             the same --seed picks the same files. A cue may also name its own file: {t, sound, file: "/path.wav"}.
//             Sounds with no category (or no pack on this machine) stay synthesised. Listen before you ship it.
// --track-start=12.5  start the supplied track at this second; it fades out over the last second
// --duck=4.0-5.2:-13,9-9.5:-60  turn the track down (dB) over film-time ranges, 80 ms ramps: a breath, a real silence
// --duck-hits=2.5  under a supplied track, dip it this many dB for 150 ms under each hit/thud/drop/chime cue so the
//             accent cuts through (default 2.5; 0 = off). Only the main hits: dipping under every cue makes the music pump
// Output is loudness-normalised to -14 LUFS / -1.5 dBTP with ffmpeg (social platforms' target).
import { writeFileSync, readFileSync, existsSync, mkdirSync, rmSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { catalog, search } from './assets.mjs';

const A = Object.fromEntries(process.argv.slice(2).map(a => { const i = a.indexOf('='); return i < 0 ? [a.replace(/^--/, ''), true] : [a.slice(2, i), a.slice(i + 1)]; }));
const SR = 48000, out = A.out || 'audio/mix.wav';
const bpm = +(A.bpm || 120), beat = 60 / bpm, bar = beat * 4;
const mood = A.mood || 'drive';
let dur = +(A.dur || 0);
const cues = A.cues && existsSync(A.cues) ? JSON.parse(readFileSync(A.cues, 'utf8')) : [];
if (!dur && A.track) { const pr = spawnSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', A.track], { encoding: 'utf8' }); dur = +pr.stdout || 0; }
if (!dur) dur = Math.max(10, ...cues.map(c => c.t + 2));
const TAIL = A.loop ? 3 : 0; // seconds rendered past the end, then folded onto the start
const N = Math.ceil((dur + 0.05 + TAIL) * SR), L = new Float32Array(N), R = new Float32Array(N);
const music = new Float32Array(N), drums = new Float32Array(N); // tonal bus (ducked by the kick) and drum bus
let seed = +(A.seed || 1);
const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
let nseed = 0x2545f491; const noise = () => ((nseed ^= nseed << 13, nseed ^= nseed >>> 17, nseed ^= nseed << 5) >>> 0) / 2147483648 - 1; // seeded too: same input, same file

// ---- helpers ----
const NOTES = { C: 0, 'C#': 1, Db: 1, D: 2, 'D#': 3, Eb: 3, E: 4, F: 5, 'F#': 6, Gb: 6, G: 7, 'G#': 8, Ab: 8, A: 9, 'A#': 10, Bb: 10, B: 11 };
const root = NOTES[A.key || 'A'] ?? 9;
const minor = A.major ? false : A.minor ? true : mood !== 'glow';
const hz = m => 440 * 2 ** ((m - 69) / 12);
const put = (buf, t, s, gain = 1) => { const i0 = Math.round(t * SR); for (let i = 0; i < s.length; i++) { const j = i0 + i; if (j >= 0 && j < N) buf[j] += s[i] * gain; } };
const stereo = (t, s, gain = 1, pan = 0) => { const gl = Math.cos((pan + 1) * Math.PI / 4) * Math.SQRT2, gr = Math.sin((pan + 1) * Math.PI / 4) * Math.SQRT2; put(L, t, s, gain * gl); put(R, t, s, gain * gr); };
const env = (n, a, d, curve = 4) => { const e = new Float32Array(n), na = Math.max(1, Math.round(a * SR)); for (let i = 0; i < n; i++) e[i] = i < na ? i / na : Math.exp(-curve * (i - na) / Math.max(1, n - na)); return e; };
function lp(s, cut) { const k = 1 - Math.exp(-2 * Math.PI * cut / SR); let y = 0; for (let i = 0; i < s.length; i++) { y += k * (s[i] - y); s[i] = y; } return s; }
function hp(s, cut) { const k = Math.exp(-2 * Math.PI * cut / SR); let x0 = 0, y = 0; for (let i = 0; i < s.length; i++) { const x = s[i]; y = k * (y + x - x0); x0 = x; s[i] = y; } return s; }
// state-variable band-pass whose centre can sweep (array or number)
function bp(s, f, q = 2) { let lo = 0, ba = 0; for (let i = 0; i < s.length; i++) { const fc = typeof f === 'function' ? f(i / SR) : f, k = 2 * Math.sin(Math.PI * Math.min(fc, SR / 6) / SR); lo += k * ba; const h = s[i] - lo - ba / q; ba += k * h; s[i] = ba; } return s; }

// ---- instruments ----
function kick(v = 1) { const n = Math.round(0.42 * SR), s = new Float32Array(n); let ph = 0; for (let i = 0; i < n; i++) { const t = i / SR, f = 48 + 110 * Math.exp(-t * 28); ph += 2 * Math.PI * f / SR; s[i] = Math.sin(ph) * Math.exp(-t * 7.5) + (i < 90 ? noise() * 0.25 * (1 - i / 90) : 0); } return s.map(x => Math.tanh(x * 1.6) * v); }
function clap(v = 1) { const n = Math.round(0.25 * SR), s = new Float32Array(n); for (let i = 0; i < n; i++) { const t = i / SR, burst = [0, 0.011, 0.022].some(b => t >= b && t < b + 0.008) ? 1 : 0; s[i] = noise() * (burst * 0.8 + Math.exp(-t * 16)); } return bp(s, 1400, 1.2).map(x => x * v * 1.6); }
function hat(v = 1, open = false) { const n = Math.round((open ? 0.22 : 0.05) * SR), s = new Float32Array(n); for (let i = 0; i < n; i++) s[i] = noise() * Math.exp(-(i / SR) * (open ? 14 : 70)); return hp(s, 7000).map(x => x * v); }
function saw(f, n, det = 0) { const s = new Float32Array(n); let p = rnd(); for (let i = 0; i < n; i++) { p += f * (1 + det) / SR; p -= Math.floor(p); s[i] = 2 * p - 1; } return s; }
function pad(midis, len, v = 1) { const n = Math.round(len * SR), s = new Float32Array(n); for (const m of midis) for (const d of [-0.006, 0, 0.007]) { const w = saw(hz(m), n, d); for (let i = 0; i < n; i++) s[i] += w[i] / 3.5; } lp(s, mood === 'glow' ? 1400 : 1000); const e = env(n, 0.25, 0, 0); for (let i = 0; i < n; i++) s[i] *= Math.min(1, e[i]) * Math.min(1, (n - i) / (0.3 * SR)); return s.map(x => x * v); }
// Karplus-Strong pluck
function pluck(m, v = 1, len = 0.6, bright = 0.5) { const n = Math.round(len * SR), p = Math.max(2, Math.round(SR / hz(m))), buf = Float32Array.from({ length: p }, () => rnd() * 2 - 1), s = new Float32Array(n); for (let i = 0; i < n; i++) { const a = buf[i % p], b = buf[(i + 1) % p]; s[i] = a; buf[i % p] = (a * (0.5 + bright * 0.49) + b * (0.5 - bright * 0.49)) * 0.996; } return lp(s, 5000).map(x => x * v); }
function bass(m, len, v = 1) { const n = Math.round(len * SR), s = saw(hz(m), n); const sub = new Float32Array(n); let ph = 0; for (let i = 0; i < n; i++) { ph += 2 * Math.PI * hz(m) / SR; sub[i] = Math.sin(ph); } lp(s, 420); const e = env(n, 0.005, 0, 2.2); return s.map((x, i) => (x * 0.6 + sub[i] * 0.7) * e[i] * Math.min(1, (n - i) / 300) * v); }
function bell(m, len = 2.5, v = 1) { const n = Math.round(len * SR), s = new Float32Array(n), f = hz(m); for (let i = 0; i < n; i++) { const t = i / SR; s[i] = Math.sin(2 * Math.PI * f * t + 2.2 * Math.exp(-t * 3) * Math.sin(2 * Math.PI * f * 3.5 * t)) * Math.exp(-t * 2.2); } return s.map(x => x * v); }

// ---- sound effects (the cue vocabulary) ----
const FX = {
  whoosh: (d = 0.5) => { const n = Math.round(d * SR), s = Float32Array.from({ length: n }, noise); bp(s, t => 300 + 3500 * Math.sin(Math.PI * t / d) ** 2, 1.4); return s.map((x, i) => x * Math.sin(Math.PI * i / n) ** 1.5 * 1.6); },
  swoosh: (d = 0.28) => FX.whoosh(d).map(x => x * 0.9),
  swipe: (d = 0.18) => { const n = Math.round(d * SR), s = Float32Array.from({ length: n }, noise); bp(s, t => 6000 - 4500 * t / d, 2); return s.map((x, i) => x * Math.exp(-6 * i / n) * 1.4); },
  hit: () => { const k = kick(1), n = Math.round(0.6 * SR), s = new Float32Array(n); for (let i = 0; i < n; i++) s[i] = (k[i] || 0) + noise() * 0.5 * Math.exp(-(i / SR) * 9); return lp(s, 6000); },
  thud: () => { const n = Math.round(0.35 * SR), s = new Float32Array(n); let ph = 0; for (let i = 0; i < n; i++) { const t = i / SR; ph += 2 * Math.PI * (60 + 60 * Math.exp(-t * 30)) / SR; s[i] = Math.sin(ph) * Math.exp(-t * 11); } return s; },
  pop: () => { const n = Math.round(0.09 * SR), s = new Float32Array(n); let ph = 0; for (let i = 0; i < n; i++) { const t = i / SR; ph += 2 * Math.PI * (380 + 900 * Math.exp(-t * 60)) / SR; s[i] = Math.sin(ph) * Math.exp(-t * 45); } return s; },
  bloop: () => { const n = Math.round(0.16 * SR), s = new Float32Array(n); let ph = 0; for (let i = 0; i < n; i++) { const t = i / SR; ph += 2 * Math.PI * (300 + 500 * t / 0.16) / SR; s[i] = Math.sin(ph) * Math.sin(Math.PI * t / 0.16); } return s.map(x => x * 0.8); },
  click: () => { const n = Math.round(0.02 * SR), s = Float32Array.from({ length: n }, (_, i) => noise() * Math.exp(-i / 60)); return bp(s, 3200, 3).map(x => x * 2.5); },
  tick: () => { const n = Math.round(0.03 * SR), s = new Float32Array(n); for (let i = 0; i < n; i++) s[i] = Math.sin(2 * Math.PI * 2400 * i / SR) * Math.exp(-i / 120); return s; },
  type: () => { const v = 0.6 + (noise() + 1) * 0.2; return FX.click().map(x => x * v); },
  riser: (d = 1.5) => { const n = Math.round(d * SR), s = Float32Array.from({ length: n }, noise); bp(s, t => 200 * 30 ** (t / d), 3); let ph = 0; for (let i = 0; i < n; i++) { const t = i / SR; ph += 2 * Math.PI * (110 * 4 ** (t / d)) / SR; s[i] = (s[i] * 1.3 + Math.sin(ph) * 0.25) * (t / d) ** 2; } return s; },
  drop: () => { const n = Math.round(1.4 * SR), s = new Float32Array(n); let ph = 0; for (let i = 0; i < n; i++) { const t = i / SR; ph += 2 * Math.PI * (30 + 70 * Math.exp(-t * 3)) / SR; s[i] = Math.tanh(1.5 * Math.sin(ph)) * Math.exp(-t * 2.2); } return s; },
  glitch: () => { const n = Math.round(0.2 * SR), s = new Float32Array(n); let v = 0; for (let i = 0; i < n; i++) { if (i % 220 === 0) v = noise() > 0 ? noise() : 0; s[i] = v * (Math.floor(i / 900) % 2 ? 1 : 0.3); } return s.map(x => x * 0.7); },
  chime: () => { const a = bell(root + 84, 1.6, 0.5), b = bell(root + 91, 1.6, 0.3); return a.map((x, i) => x + (b[i] || 0)); },
  // camera and paper: plain stand-ins for when there are no samples (--pack gives the real ones)
  shutter: () => { const a = FX.click(), n = Math.round(0.12 * SR), s = new Float32Array(n), o = Math.round(0.07 * SR); for (let i = 0; i < a.length; i++) { s[i] += a[i]; if (o + i < n) s[o + i] += a[i] * 0.7; } return s; },
  page: (d = 0.45) => { const n = Math.round(d * SR), s = Float32Array.from({ length: n }, noise); bp(s, t => 1500 + 3000 * t / d, 1.2); return s.map((x, i) => x * Math.sin(Math.PI * i / n) ** 2 * 0.9); },
  tear: (d = 0.7) => { const n = Math.round(d * SR), s = Float32Array.from({ length: n }, (_, i) => noise() * (Math.abs(noise()) < 0.08 ? 1 : 0.25)); bp(s, 2500, 0.8); return s.map((x, i) => x * Math.min(1, 8 * i / n) * (1 - i / n) * 1.4); },
  crumple: (d = 0.9) => { const n = Math.round(d * SR), s = new Float32Array(n); for (let i = 0; i < n; i++) s[i] = Math.abs(noise()) < 0.012 ? noise() : s[i - 1] * 0.92 || 0; bp(s, 3000, 0.7); return s.map(x => x * 2); },
  sparkle: () => { const n = Math.round(0.9 * SR), s = new Float32Array(n); for (let k = 0; k < 7; k++) { const b = bell(root + 96 + [0, 3, 7, 10, 12, 15, 19][k], 0.5, 0.18), o = Math.round(k * 0.06 * SR); for (let i = 0; i < b.length && o + i < n; i++) s[o + i] += b[i]; } return s; },
};

// ---- the score ----
const sections = (A.sections || `main:0-${dur}`).split(',').map(x => { const [k, r] = x.split(':'); const [a, b] = r.split('-').map(Number); return { k, a, b }; });
const secAt = t => (sections.find(s => t >= s.a && t < s.b) || { k: 'main' }).k;
const scale = minor ? [0, 2, 3, 5, 7, 8, 10] : [0, 2, 4, 5, 7, 9, 11];
// progressions as scale degrees; one chord per bar
const PROG = { drive: [[0, 5, 2, 6], [0, 3, 5, 4]], glow: [[0, 4, 5, 3], [3, 0, 4, 5]], tense: [[0, 0, 5, 6], [0, 1, 0, 6]], tick: [[0, 0, 3, 4]] }[mood] || [[0, 5, 3, 4]];
const prog = PROG[Math.floor(rnd() * PROG.length)];
const chord = deg => [0, 2, 4].map(k => { const d = deg + k; return 48 + root + scale[d % 7] + 12 * Math.floor(d / 7); });
const kickT = [], hitT = A.hit ? String(A.hit).split(',').map(Number) : [];

if (mood !== 'none' && !A['sfx-only']) {
  for (let b = 0; b * bar < dur; b++) {
    const t0 = b * bar, sec = secAt(t0 + 0.01), deg = prog[b % prog.length], ch = chord(deg);
    if (sec === 'outro' && t0 > (A.end ? +A.end : dur)) break;
    const padV = { drive: 0.22, glow: 0.4, tense: 0.28, tick: 0.12 }[mood] ?? 0.25;
    put(music, t0, pad(ch.map(m => m + 12 * (mood === 'tick' ? 1 : 0)), bar + 0.2, padV * (sec === 'intro' ? 0.7 : 1)));
    for (let q = 0; q < 4; q++) {
      const t = t0 + q * beat; if (t >= dur) break;
      const full = sec === 'main' || sec === 'outro';
      if (full && mood !== 'tick') { put(drums, t, kick(mood === 'glow' ? 0.6 : 0.9)); kickT.push(t); }
      if (mood === 'tick') { put(music, t, FX.tick().map(x => x * 0.12)); if (q === 0 && full) { put(drums, t, kick(0.5)); kickT.push(t); } }
      if (full && (q === 1 || q === 3) && mood !== 'glow' && mood !== 'tick') put(drums, t, clap(0.35));
      if (full && mood !== 'tick') { put(drums, t + beat / 2, hat(0.18)); if (mood === 'drive') put(drums, t + beat / 4 * 3, hat(0.08)); }
      // bass on the off-beat (drive) or held (others)
      if (sec !== 'intro' && sec !== 'break') {
        if (mood === 'drive') put(music, t + beat / 2, bass(ch[0] - 12, beat / 2 * 0.95, 0.42));
        else if (q === 0) put(music, t, bass(ch[0] - 12, bar * 0.98, mood === 'tense' ? 0.32 : 0.3));
        if (mood === 'tense') for (let e = 0; e < 4; e++) put(music, t + e * beat / 4, bass(ch[0] - 12, beat / 4 * 0.6, 0.12));
      }
      // arp: 16ths over the chord tones
      if ((mood === 'drive' || mood === 'glow') && sec !== 'intro') {
        const pat = [0, 1, 2, 1], steps = mood === 'drive' ? 4 : 2;
        for (let e = 0; e < steps; e++) { const m = ch[pat[(q * steps + e) % 4]] + 12 + (rnd() < 0.15 ? 12 : 0); put(music, t + e * beat / steps, pluck(m, mood === 'drive' ? 0.2 : 0.16, 0.5, mood === 'drive' ? 0.6 : 0.3)); }
      }
    }
  }
  if (A.end) { const t = +A.end, ch = chord(0); put(music, t, pad(ch, 3, 0.35)); put(music, t, bell(ch[2] + 24, 3, 0.25)); put(drums, t, kick(0.8)); }
  for (const t of hitT) { put(music, t, FX.drop().map(x => x * 0.5)); put(music, t, hat(0.35, true)); put(music, t - 1.5, FX.riser(1.5).map(x => x * 0.25)); }
  // sidechain: duck the music under each kick so the pulse breathes
  const duck = new Float32Array(N).fill(1);
  for (const t of kickT) { const i0 = Math.round(t * SR); for (let i = 0; i < 0.22 * SR && i0 + i < N; i++) duck[i0 + i] = Math.min(duck[i0 + i], 0.45 + 0.55 * (i / (0.22 * SR)) ** 0.6); }
  // fade out over the outro / after the end chord
  const fadeFrom = A.loop ? Infinity : A.end ? +A.end + 1.5 : (sections.find(s => s.k === 'outro')?.a ?? dur - 0.8);
  for (let i = 0; i < N; i++) {
    const t = i / SR, f = t > fadeFrom ? Math.max(0, 1 - (t - fadeFrom) / Math.max(0.3, dur - fadeFrom)) : 1;
    const m = music[i] * duck[i] * f + drums[i] * f; L[i] += m; R[i] += m;
  }
  // a slow stereo width: pad/arp copy delayed 11 ms on the right
  const d = Math.round(0.011 * SR); for (let i = N - 1; i >= d; i--) R[i] = R[i] * 0.85 + music[i - d] * duck[i - d] * 0.15;
}

// ---- real samples (optional) ----
// cue sound -> [folder under sfx/, file-name filter (null = any), longest sample kept (s), longest file accepted (s)].
// The spyr0xz pack (media/sfx/spyr0xz, in the skill) is the source; its folders mix kinds (drum hits sit among the
// whooshes, sub drops among the impacts), so the name filter keeps each cue to the right kind. Files longer than the
// last number are skipped: a whoosh or riser cut short loses its peak; a click or key is fine trimmed.
const SP = 'spyr0xz/';
const PACK_CATS = {
  whoosh: [SP + 'Whooshes', /whoosh/i, 2, 2, /impact|explosion|riser|drum|roar|rumble|spinning/i],
  swoosh: [SP + 'Whooshes', /whoosh fast|whoosh_\d|fast-whoosh|sonic/i, 1.5, 1.5],
  swipe: [SP + 'Whooshes', /whip|whoosh fast|whoosh_\d/i, 1, 1.2],
  hit: [SP + 'Impact', /^impact_\d|epic hit/i, 3, 4],
  thud: [SP + 'Impact', /subdrop/i, 2, 6],
  drop: [SP + 'Impact', /subdrop/i, 3, 6],
  click: [SP + 'Clicks', null, 0.6, 3],
  tick: [SP + 'UI', /digital click/i, 0.6, 3],
  pop: [SP + 'UI', /^pop/i, 0.6, 3],
  bloop: [SP + 'UI', /^pop/i, 0.8, 3],
  type: [SP + 'Other', /keyboard/i, 0.6, 30],
  riser: [SP + 'Risers', /riser/i, 6, 6, /click|drop/i],
  glitch: [SP + 'Glitches', null, 1.5, 3],
  chime: [SP + 'UI', /bells/i, 2, 4],
  sparkle: [SP + 'UI', /bells/i, 1.5, 4],
  shutter: [SP + 'Camera', /shutter|camera_click|camera -? ?\d/i, 1, 1.6],
  crumple: [SP + 'Paper', /crumple/i, 2, 2.5],
  tear: [SP + 'Paper', /tear/i, 1.8, 2.5],
  page: [SP + 'Paper', /turn/i, 1.5, 2.5],
};
const pack = A.pack ? await catalog() : null;
if (A.pack && !pack.root) console.warn('synth: --pack given but no media pack on this machine; using synthesised sounds');
// decode, cut the silence before the attack (a late sound reads broken) and after the tail, peak-normalise, cap length
function sample(file, max = 6) {
  const r = spawnSync('ffmpeg', ['-v', 'error', '-i', file, '-ac', '1', '-ar', String(SR), '-f', 'f32le', '-'], { maxBuffer: 1 << 28 });
  if (r.status || !r.stdout.length) return null;
  const x = new Float32Array(r.stdout.buffer, r.stdout.byteOffset, r.stdout.length >> 2);
  let peak = 0; for (const v of x) peak = Math.max(peak, Math.abs(v));
  if (peak < 1e-3) return null;
  let a = 0, b = x.length - 1; while (Math.abs(x[a]) < peak * 0.05) a++; while (Math.abs(x[b]) < peak * 0.02) b--;
  const n = Math.min(b - a + 1, Math.round(max * SR)), fade = Math.min(n, Math.round(0.03 * SR));
  return Float32Array.from({ length: n }, (_, i) => x[a + i] / peak * 0.9 * Math.min(1, (n - i) / fade));
}
const picked = new Map(), used = [];
function fromPack(c) {
  if (c.file) { const s = sample(c.file); if (!s) console.warn(`synth: cannot use ${c.file}`); else used.push(`${c.sound}=${c.file}`); return s; }
  if (!pack || !PACK_CATS[c.sound]) return null;
  if (picked.has(c.sound)) return picked.get(c.sound); // one file per sound per film: repeats stay consistent
  const [cat, rx, max, longest, not] = PACK_CATS[c.sound];
  const list = search(pack.items, 'sfx', [], { max: longest, min: 0.05 }).filter(i => i.cat === cat && (!rx || rx.test(i.name)) && !(not && not.test(i.name)));
  let s = null, k = 0;
  for (const ch of `${A.seed || 1}:${c.sound}`) k = (k * 31 + ch.charCodeAt(0)) >>> 0;
  for (let t = 0; !s && t < Math.min(5, list.length); t++) { const it = list[(k + t) % list.length]; s = sample(it.abs, max); if (s) used.push(`${c.sound}=${it.path}`); }
  picked.set(c.sound, s);
  return s;
}

// ---- cue alignment: where in a sound the cue time sits ----
// envelope: RMS over `win` seconds, one value per millisecond
function envelope(s, win) {
  const hop = SR / 1000, n = Math.ceil(s.length / hop), w = Math.max(1, Math.round(win * SR)), e = new Float32Array(n);
  const sq = new Float64Array(s.length + 1); for (let i = 0; i < s.length; i++) sq[i + 1] = sq[i] + s[i] * s[i];
  for (let k = 0; k < n; k++) { const c = Math.round(k * hop), a = Math.max(0, c - (w >> 1)), b = Math.min(s.length, a + w); e[k] = Math.sqrt((sq[b] - sq[a]) / Math.max(1, b - a)); }
  return e;
}
// attack: the first strong rise of a peak-follower envelope (instant attack, 25 ms release, so a low tone's own
// cycles don't count as rises): the first 1 ms step whose rise over 5 ms is at least half the sound's biggest rise,
// walked back down its slope to where it starts. A soft lead-in (a pre-swell, room tone) rises too little to count;
// a file holding a press and a release lines up on the press.
function onsetOf(s) {
  const hop = SR / 1000, n = Math.ceil(s.length / hop), e = new Float32Array(n), rel = Math.exp(-1 / (0.025 * SR));
  let f = 0;
  for (let i = 0; i < s.length; i++) { f = Math.max(Math.abs(s[i]), f * rel); const k = Math.floor(i / hop); if (f > e[k]) e[k] = f; }
  const rise = new Float32Array(n); let best = 0;
  for (let i = 0; i < n; i++) {
    let lo = i < 5 ? 0 : e[i]; // before the sound starts is silence
    for (let j = Math.max(0, i - 5); j < i; j++) lo = Math.min(lo, e[j]);
    rise[i] = e[i] - lo; best = Math.max(best, rise[i]);
  }
  if (best < 1e-6) return 0;
  let k = 0; while (k < n - 1 && rise[k] < 0.5 * best) k++;
  while (k < n - 1 && rise[k + 1] > rise[k]) k++; // to the top of that rise
  let j = k; while (j > 0 && e[j - 1] < e[j] && e[j - 1] > 0.12 * e[k]) j--;
  // the first sample of that rise clearly above the level before it
  const base = j > 0 ? e[j - 1] : 0, floor = base + 0.1 * (e[k] - base);
  let i0 = Math.max(0, Math.round((j - 1) * hop)); while (i0 < s.length - 1 && Math.abs(s[i0]) < floor) i0++;
  return i0;
}
// loudest point of a swept sound, on a 30 ms envelope so one spike doesn't win
function peakOf(s) { const e = envelope(s, 0.03); let k = 0; for (let i = 1; i < e.length; i++) if (e[i] > e[k]) k = i; return Math.min(s.length - 1, Math.round(k * SR / 1000)); }
const ALIGN = { whoosh: 'peak', swoosh: 'peak', swipe: 'peak', riser: 'end' };
const lead = +(A.lead ?? 0.008), aligned = { onset: 0, peak: 0, end: 0, start: 0 };

// ---- cues ----
for (const c of cues) {
  const real = fromPack(c);
  const f = real ? () => real : FX[c.sound]; if (!f) { console.warn(`synth: unknown cue sound "${c.sound}" at ${c.t}s (have: ${Object.keys(FX).join(' ')})`); continue; }
  let s = real ? real : c.sound === 'riser' ? f(c.dur || 1.5) : c.dur ? f(c.dur) : f();
  if (c.pitch && c.pitch !== 1) { const p = c.pitch, n = Math.floor(s.length / p), r = new Float32Array(n); for (let i = 0; i < n; i++) r[i] = s[Math.floor(i * p)]; s = r; }
  // measured after the pitch shift, which moves the attack and the peak
  const how = ['onset', 'peak', 'end', 'start'].includes(c.align) ? c.align : ALIGN[c.sound] || 'onset';
  const at = how === 'end' ? s.length : how === 'peak' ? peakOf(s) : how === 'onset' ? onsetOf(s) : 0;
  aligned[how]++;
  const t = c.t - lead - at / SR;
  if (A['align-log']) console.log(`  cue ${c.t.toFixed(3)} s ${c.sound}${c.file ? ' (file)' : real ? ' (pack)' : ''}: ${how} at ${(at / SR * 1000).toFixed(1)} ms into the sound, starts at ${t.toFixed(3)} s`);
  stereo(t, s, c.vol ?? 0.5, c.pan || 0);
}

// ---- supplied track underneath ----
if (A.track) {
  const r = spawnSync('ffmpeg', ['-v', 'error', ...(A['track-start'] ? ['-ss', A['track-start']] : []), '-i', A.track, '-vn', '-ac', '2', '-ar', String(SR), '-f', 'f32le', '-'], { maxBuffer: 1 << 30 });
  if (r.status) { console.error(r.stderr.toString()); process.exit(1); }
  const f = new Float32Array(r.stdout.buffer, r.stdout.byteOffset, r.stdout.length / 4), v = +(A['track-vol'] || 0.8);
  const end = Math.round(dur * SR), tail = A.loop ? 0 : Math.min(SR, end);
  const ducks = A.duck ? String(A.duck).split(',').map(d => { const [r, db] = d.split(':'), [a, b] = r.split('-').map(Number); return { a, b, g: 10 ** (+db / 20) }; }) : [];
  const hitDb = A['duck-hits'] != null ? +A['duck-hits'] : 2.5, MAIN = ['hit', 'thud', 'drop', 'chime'];
  if (hitDb > 0) for (const c of cues) if (MAIN.includes(c.sound)) ducks.push({ a: c.t - 0.01, b: c.t + 0.15, g: 10 ** (-hitDb / 20), ramp: 0.02 });
  const duckAt = s => { let g = 1; for (const d of ducks) { if (s < d.a - 0.1 || s > d.b + 0.1) continue; const r = d.ramp || 0.08, k = Math.min(1, Math.max(0, Math.min(s - d.a, d.b - s) / r + 0.5)); g *= 1 + (d.g - 1) * k; } return g; };
  for (let i = 0; i < N && 2 * i + 1 < f.length; i++) { const g = v * (tail ? Math.max(0, Math.min(1, (end - i) / tail)) : 1) * (ducks.length ? duckAt(i / SR) : 1); L[i] += f[2 * i] * g; R[i] += f[2 * i + 1] * g; }
}

// ---- loop: fold the ringing tail past the end back onto the start, so the seam is inaudible ----
let NOUT = N;
if (A.loop) { const end = Math.round(dur * SR); for (let i = end; i < N; i++) { L[i - end] += L[i]; R[i - end] += R[i]; } NOUT = end; }

// ---- master: soft clip, write, loudnorm ----
const pcm = Buffer.alloc(NOUT * 4); let peak = 0;
// effects over someone's finished soundtrack (a voice) must not saturate it: only clamp there
const shape = A['sfx-only'] && A.track ? v => Math.max(-1, Math.min(1, v)) : v => Math.tanh(v * 0.9);
for (let i = 0; i < NOUT; i++) { const l = shape(L[i]), r = shape(R[i]); peak = Math.max(peak, Math.abs(l), Math.abs(r)); pcm.writeInt16LE(Math.round(l * 32000), 4 * i); pcm.writeInt16LE(Math.round(r * 32000), 4 * i + 2); }
const hdr = Buffer.alloc(44); hdr.write('RIFF', 0); hdr.writeUInt32LE(36 + pcm.length, 4); hdr.write('WAVEfmt ', 8); hdr.writeUInt32LE(16, 16); hdr.writeUInt16LE(1, 20); hdr.writeUInt16LE(2, 22); hdr.writeUInt32LE(SR, 24); hdr.writeUInt32LE(SR * 4, 28); hdr.writeUInt16LE(4, 32); hdr.writeUInt16LE(16, 34); hdr.write('data', 36); hdr.writeUInt32LE(pcm.length, 40);
mkdirSync(dirname(out) || '.', { recursive: true });
const raw = out.replace(/\.wav$/, '') + '.raw.wav'; writeFileSync(raw, Buffer.concat([hdr, pcm]));
if (peak < 1e-4) console.warn('synth: output is silent (no music, no cues?)');
// two-pass loudnorm: measure, then apply linearly (one pass misses the target on short clips)
const LN = 'loudnorm=I=-14:TP=-1.5:LRA=11';
const m1 = spawnSync('ffmpeg', ['-hide_banner', '-nostats', '-i', raw, '-af', LN + ':print_format=json', '-f', 'null', '-'], { encoding: 'utf8' });
const j = (m1.stderr.match(/\{[^{}]*"input_i"[^{}]*\}/) || [])[0], ms = j ? JSON.parse(j) : null;
const af = ms ? `${LN}:measured_I=${ms.input_i}:measured_TP=${ms.input_tp}:measured_LRA=${ms.input_lra}:measured_thresh=${ms.input_thresh}:offset=${ms.target_offset}:linear=true` : LN;
const ln = spawnSync('ffmpeg', ['-y', '-v', 'error', '-i', raw, '-af', af, '-ar', String(SR), out]);
if (ln.status) { console.warn('synth: ffmpeg loudnorm failed; keeping the un-normalised mix\n' + ln.stderr); writeFileSync(out, Buffer.concat([hdr, pcm])); }
rmSync(raw, { force: true });
const what = A['sfx-only'] || mood === 'none' ? `SFX only${A.track ? ' over ' + A.track : ''}` : `${mood} ${bpm} BPM in ${A.key || 'A'} ${minor ? 'minor' : 'major'}, sections ${sections.map(s => s.k + ' ' + s.a + '-' + s.b).join(', ')}`;
console.log(`wrote ${out}: ${dur.toFixed(2)} s, ${what}, ${cues.length} cues` + (cues.length ? ` (anchored: ${Object.entries(aligned).filter(([, n]) => n).map(([k, n]) => `${n} ${k}`).join(', ')}; lead ${(lead * 1000).toFixed(0)} ms)` : ''));
for (const u of used) console.log('  sample ' + u);
