#!/usr/bin/env node
// voice.mjs: an ElevenLabs voice-over whose word times become the film's clock.
//
//   node voice.mjs voices [--lang=ru] [--search=anna] [--library]     voices you can use (name, id, labels)
//   node voice.mjs say script.txt --voice=<id|name> [--model=eleven_multilingual_v2] [--stability=0.5]
//        [--similarity=0.75] [--style=0] [--speed=1] [--lang=ru] [--gap=0.35] [--lead=0] [--format=pcm_48000]
//        [--out=audio/vo.wav] [--dry-run]
//   node voice.mjs mix --vo=audio/vo.wav [--music=bed.wav] [--sfx=audio/sfx.wav] [--out=audio/mix.wav]
//        [--music-db=-10] [--sfx-db=-6] [--music-start=0] [--dur=<s>] [--duck=soft|strong|off]
//   node voice.mjs quota                                               characters used / left this period
//
// Script format (script.txt):
//   one sentence or idea per line; a blank line starts a new paragraph (--gap seconds of silence);
//   [pause 0.6] anywhere inserts exactly that much silence ([pause] = 0.5 s); lines starting with # are notes.
//   Each paragraph / pause-separated piece is one API request, sent with its neighbours as context so the
//   intonation runs on. Edit one line and only that piece is re-rendered: every request is cached by a hash of
//   its text + voice + model + settings in ~/.cache/motion-reel/voice (override with VOICE_CACHE).
//
// `say` writes, next to the current folder (like beats.js):
//   <out>                 48 kHz mono WAV
//   vo_words.json         {dur, words:[{w, text, start, end, line}], lines:[{text, start, end}]}
//   vo_words.js           window.VO = {...} with VO.at('word'), VO.end('word'), VO.line(i), VO.wordAt(t), VO.lineAt(t)
//                         add <script src="vo_words.js"></script> to index.html before scene.js
//
// The key: ELEVENLABS_API_KEY in the environment or in ~/.config/motion-reel/.env. It is read, sent in the
// xi-api-key header, and never printed or written anywhere else.
import { readFileSync, writeFileSync, existsSync, mkdirSync, rmSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { dirname, join } from 'node:path';
import { homedir, tmpdir } from 'node:os';
import { pathToFileURL } from 'node:url';

const API = 'https://api.elevenlabs.io';
const SR = 48000;
const ENV_FILE = join(homedir(), '.config', 'motion-reel', '.env');
const CACHE = process.env.VOICE_CACHE || join(homedir(), '.cache', 'motion-reel', 'voice');
const KEY_HELP = `Put your ElevenLabs key in ${ENV_FILE} as a line\n  ELEVENLABS_API_KEY=...\n(create one at elevenlabs.io > Developers > API keys; it needs Text to Speech and Voices read access).`;

class VoiceError extends Error { constructor(m, http = 0) { super(m); this.http = http; } }
const die = m => { console.error('voice: ' + m); process.exit(1); };

// ---------- key ----------
export function apiKey() {
  if (process.env.ELEVENLABS_API_KEY?.trim()) return process.env.ELEVENLABS_API_KEY.trim();
  if (!existsSync(ENV_FILE)) return null;
  for (const line of readFileSync(ENV_FILE, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*(?:export\s+)?ELEVENLABS_API_KEY\s*=\s*(.*)$/);
    if (m) { const v = m[1].trim().replace(/^(['"])(.*)\1$/, '$2').trim(); return v || null; }
  }
  return null;
}
function needKey() {
  const k = apiKey();
  if (!k) throw new VoiceError(`no ElevenLabs key found.\n${KEY_HELP}`);
  return k;
}

// ---------- HTTP ----------
async function api(path, { method = 'GET', body, query } = {}) {
  const key = needKey();
  const url = new URL(path, API);
  for (const [k, v] of Object.entries(query || {})) if (v !== undefined && v !== null && v !== '') url.searchParams.set(k, v);
  for (let attempt = 0; ; attempt++) {
    let res;
    try {
      res = await fetch(url, { method, headers: { 'xi-api-key': key, 'content-type': 'application/json', accept: 'application/json' }, body: body ? JSON.stringify(body) : undefined });
    } catch (e) { throw new VoiceError(`cannot reach ${API} (${e.cause?.code || e.message}). Check the network.`); }
    if (res.ok) return res.json();
    const text = await res.text();
    let detail = {}; try { detail = JSON.parse(text).detail || {}; } catch { /* not JSON */ }
    const status = typeof detail === 'object' && !Array.isArray(detail) ? detail.status || detail.code || '' : '';
    const msg = (typeof detail === 'string' ? detail : detail.message) || (Array.isArray(detail) ? detail.map(d => d.msg).join('; ') : '') || text.slice(0, 300);
    if ((res.status === 429 || res.status >= 500) && attempt < 3) { await new Promise(r => setTimeout(r, 1500 * 2 ** attempt)); continue; }
    if (status === 'quota_exceeded' || /quota|credits/i.test(msg) && res.status !== 404)
      throw new VoiceError(`out of ElevenLabs credits: ${msg}\nTop up or wait for the monthly reset (elevenlabs.io > Subscription); \`voice.mjs quota\` shows what is left.`);
    if (res.status === 401 && /permission/i.test(status + msg))
      throw new VoiceError(`the key lacks a permission: ${msg}\nEdit the key at elevenlabs.io > Developers > API keys and allow Text to Speech and Voices (read).`);
    if (res.status === 401) throw new VoiceError(`ElevenLabs rejected the key (${status || 'unauthorized'}).\n${KEY_HELP}`);
    if (status === 'voice_not_found' || res.status === 404 && /voice/i.test(msg)) throw new VoiceError(`voice not found: ${msg}\nRun \`voice.mjs voices\` for ids you can use.`);
    throw new VoiceError(`ElevenLabs ${res.status} ${status}: ${msg}`, res.status);
  }
}

// ---------- voices ----------
async function allVoices(query = {}) {
  const out = []; let token;
  for (let page = 0; page < 10; page++) {
    const r = await api('/v2/voices', { query: { page_size: 100, include_total_count: false, next_page_token: token, ...query } });
    out.push(...(r.voices || []));
    if (!r.has_more || !r.next_page_token) break;
    token = r.next_page_token;
  }
  return out;
}
const speaks = (v, lang) => !lang || (v.verified_languages || []).some(l => l.language === lang) || v.labels?.language === lang || (v.fine_tuning?.language === lang);

async function cmdVoices(A) {
  const lang = A.lang && A.lang !== true ? A.lang : '';
  if (A.library) {
    const r = await api('/v1/shared-voices', { query: { page_size: 40, language: lang, search: A.search } });
    const vs = r.voices || [];
    console.log(`${vs.length} voices from the public library${lang ? ` in "${lang}"` : ''} (add one to My Voices on elevenlabs.io before using it):`);
    for (const v of vs) console.log(`  ${v.name.padEnd(28)} ${v.voice_id}  ${[v.gender, v.age, v.accent, v.descriptive, v.use_case].filter(Boolean).join(', ')}${v.cloned_by_count ? `  (used by ${v.cloned_by_count})` : ''}`);
    return;
  }
  const vs = (await allVoices({ search: A.search })).filter(v => speaks(v, lang));
  console.log(`${vs.length} voices in your account${lang ? ` verified for "${lang}"` : ''}:`);
  for (const v of vs) {
    const labels = Object.entries(v.labels || {}).map(([k, x]) => `${k}=${x}`).join(' ');
    const langs = [...new Set((v.verified_languages || []).map(l => l.language))].join(',');
    console.log(`  ${(v.name || '').padEnd(28)} ${v.voice_id}  ${v.category || ''}  ${labels}${langs ? `  [${langs}]` : ''}`);
  }
  if (lang && !vs.length) console.log(`  none: premade voices speak most languages through multilingual models; try without --lang, or --library --lang=${lang}`);
  try { saveVoiceNames(vs); } catch { /* cache is optional */ }
}

// name -> id map kept in the cache so a cached render can resolve --voice=<name> without the API
const NAMES = join(CACHE, 'voice-names.json');
function loadNames() { try { return JSON.parse(readFileSync(NAMES, 'utf8')); } catch { return {}; } }
function saveVoiceNames(vs) { const m = loadNames(); for (const v of vs) if (v.name) m[v.name.toLowerCase()] = v.voice_id; mkdirSync(CACHE, { recursive: true }); writeFileSync(NAMES, JSON.stringify(m, null, 1)); }
const looksLikeId = s => /^[A-Za-z0-9]{20}$/.test(s);
async function resolveVoice(arg, { offline = false } = {}) {
  if (!arg || arg === true) throw new VoiceError('say needs --voice=<id or name>; `voice.mjs voices` lists them');
  if (looksLikeId(arg)) return arg;
  const known = loadNames()[arg.toLowerCase()];
  if (known) return known;
  if (offline) return null;
  const vs = await allVoices({ search: arg });
  const exact = vs.filter(v => v.name?.toLowerCase() === arg.toLowerCase());
  const pick = exact.length ? exact : vs.filter(v => v.name?.toLowerCase().startsWith(arg.toLowerCase()));
  if (pick.length !== 1) throw new VoiceError(pick.length ? `"${arg}" matches several voices: ${pick.map(v => `${v.name} (${v.voice_id})`).join(', ')}; pass the id` : `no voice named "${arg}" in your account; \`voice.mjs voices\` lists them`);
  saveVoiceNames(pick);
  return pick[0].voice_id;
}

// ---------- script ----------
// -> chunks [{text, lines:[text...], pauseAfter}]; lines are the caption / "one sentence, one image" units
export function parseScript(src, { gap = 0.35 } = {}) {
  const chunks = []; let cur = { lines: [] };
  const flush = pause => { if (cur.lines.length) { cur.pauseAfter = pause; chunks.push(cur); } else if (chunks.length) chunks[chunks.length - 1].pauseAfter += pause; cur = { lines: [] }; };
  let lead = 0;
  for (const raw of src.replace(/\r/g, '').split('\n')) {
    if (/^\s*#/.test(raw)) continue;
    if (!raw.trim()) { if (cur.lines.length) flush(gap); continue; }
    // split the line at pause markers
    const parts = raw.split(/\[pause(?:\s+([\d.]+)\s*s?)?\]/i);
    for (let i = 0; i < parts.length; i += 2) {
      const text = parts[i].replace(/\s+/g, ' ').trim();
      if (text) cur.lines.push(text);
      if (i + 1 < parts.length) {
        const p = parts[i + 1] ? +parts[i + 1] : 0.5;
        if (!cur.lines.length && !chunks.length) lead += p; else flush(p);
      }
    }
  }
  flush(0);
  if (chunks.length) chunks[chunks.length - 1].pauseAfter = 0;
  for (const c of chunks) c.text = c.lines.join(' ');
  return { chunks, lead };
}

const FLASH = /flash|turbo/;
export const creditsPerChar = model => FLASH.test(model) ? 0.5 : 1;      // self-serve plans; Flash/Turbo cost half
export const usdPer1k = model => FLASH.test(model) ? 0.04 : 0.08;        // API pay-as-you-go list price, Nov 2026

function settingsFrom(A) {
  const s = { stability: 0.5, similarity_boost: 0.75, style: 0, speed: 1, use_speaker_boost: true };
  if (A.stability !== undefined) s.stability = +A.stability;
  if (A.similarity !== undefined) s.similarity_boost = +A.similarity;
  if (A.style !== undefined) s.style = +A.style;
  if (A.speed !== undefined) s.speed = +A.speed;
  if (A['speaker-boost'] === 'false') s.use_speaker_boost = false;
  for (const [k, v] of Object.entries(s)) if (typeof v === 'number' && !Number.isFinite(v)) throw new VoiceError(`--${k} must be a number`);
  if (s.speed < 0.7 || s.speed > 1.2) console.warn('voice: --speed outside 0.7-1.2 usually sounds wrong (and the API may reject it)');
  return s;
}

export function requestFor(chunks, i, { voice, model, settings, format, lang }) {
  const body = { text: chunks[i].text, model_id: model, voice_settings: settings };
  if (i > 0) body.previous_text = chunks[i - 1].text;
  if (i < chunks.length - 1) body.next_text = chunks[i + 1].text;
  if (lang && !/multilingual_v2/.test(model)) body.language_code = lang;   // multilingual_v2 does not take it
  const hash = createHash('sha256').update(JSON.stringify({ voice, format, ...body })).digest('hex').slice(0, 24);
  return { body, hash, file: join(CACHE, `${hash}.json`) };
}

// ---------- audio ----------
function decode(bytes, format) {
  // -> Float32Array mono at 48 kHz
  const m = format.match(/^pcm_(\d+)$/);
  const inArgs = m ? ['-f', 's16le', '-ar', m[1], '-ac', '1', '-i', 'pipe:0'] : ['-i', 'pipe:0'];
  // PCM is sample-exact against the alignment. ElevenLabs' MP3s carry no gapless header, so ffmpeg drops only its
  // own decoder delay and the encoder's 576 samples remain at the start: measured +15 ms vs the word times. Trim them.
  const trim = /^mp3_/.test(format) ? 'atrim=start_sample=576,asetpts=N/SR/TB,' : '';
  const r = spawnSync('ffmpeg', ['-v', 'error', ...inArgs, '-ac', '1', '-af', `${trim}aresample=${SR}:resampler=soxr`, '-f', 'f32le', 'pipe:1'], { input: bytes, maxBuffer: 1 << 30 });
  if (r.status || !r.stdout.length) throw new VoiceError('ffmpeg could not decode the voice audio: ' + r.stderr.toString().slice(0, 300));
  return new Float32Array(r.stdout.buffer.slice(r.stdout.byteOffset, r.stdout.byteOffset + r.stdout.length));
}
export function wav16(samples, sr = SR) {
  const pcm = Buffer.alloc(samples.length * 2);
  for (let i = 0; i < samples.length; i++) pcm.writeInt16LE(Math.round(Math.max(-1, Math.min(1, samples[i])) * 32767), 2 * i);
  const h = Buffer.alloc(44); h.write('RIFF', 0); h.writeUInt32LE(36 + pcm.length, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22);
  h.writeUInt32LE(sr, 24); h.writeUInt32LE(sr * 2, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([h, pcm]);
}

// ---------- words from character alignment ----------
const isWordChar = ch => /[\p{L}\p{N}'’\-]/u.test(ch);
export const norm = s => s.toLowerCase().replace(/ё/g, 'е').replace(/[^\p{L}\p{N}]+/gu, '');
// alignment {characters[], character_start_times_seconds[], character_end_times_seconds[]} -> [{text, w, start, end}]
export function wordsFromAlignment(al, offset = 0) {
  const ch = al.characters, st = al.character_start_times_seconds, en = al.character_end_times_seconds, words = [];
  let w = null, tag = 0;
  for (let i = 0; i < ch.length; i++) {
    const c = ch[i];
    if (c === '[') tag++;                       // v3 audio tags like [whispers] are not words
    if (tag) { if (c === ']') tag = Math.max(0, tag - 1); if (w) { words.push(w); w = null; } continue; }
    if (/\s/.test(c)) { if (w) { words.push(w); w = null; } continue; }
    if (!w) w = { text: '', start: null, end: null };
    w.text += c;
    if (isWordChar(c)) { if (w.start === null) w.start = st[i]; w.end = en[i]; }
  }
  if (w) words.push(w);
  return words.filter(x => x.start !== null).map(x => ({ w: norm(x.text), text: x.text, start: +(x.start + offset).toFixed(3), end: +(x.end + offset).toFixed(3) }));
}
const countWords = line => line.split(/\s+/).filter(t => /[\p{L}\p{N}]/u.test(t.replace(/\[[^\]]*\]/g, ''))).length;

// chunks with .alignment (and .dur, seconds of audio kept) -> {words, lines, dur}
export function buildTimeline(chunks, lead = 0) {
  const words = [], lines = []; let t = lead;
  for (const c of chunks) {
    const ws = wordsFromAlignment(c.alignment, t);
    let k = 0;
    for (const text of c.lines) {
      const n = countWords(text), mine = ws.slice(k, k + n); k += n;
      const li = lines.length;
      for (const w of mine) { w.line = li; words.push(w); }
      lines.push({ text, start: mine[0]?.start ?? t, end: mine[mine.length - 1]?.end ?? t });
    }
    if (k !== ws.length) { console.warn(`voice: ${ws.length} spoken words vs ${k} written in "${c.text.slice(0, 40)}…"; line times may be off`); for (const w of ws.slice(k)) { w.line = lines.length - 1; words.push(w); } }
    t += c.dur + (c.pauseAfter || 0);
  }
  return { words, lines, dur: +t.toFixed(3) };
}

// the runtime that ships inside vo_words.js (runs in the page, no imports)
function runtime() {
  const norm = s => String(s).toLowerCase().replace(/ё/g, 'е').replace(/[^\p{L}\p{N}]+/gu, '');
  const V = window.VO;
  // find a word or a phrase ('новый продукт'); n = which occurrence (1-based)
  V.word = (q, n = 1) => {
    const qs = String(q).split(/\s+/).map(norm).filter(Boolean); let seen = 0;
    for (let i = 0; i + qs.length <= V.words.length; i++) {
      if (qs.every((x, k) => V.words[i + k].w === x || (k === qs.length - 1 && V.words[i + k].w.startsWith(x) && x.length >= 4))) {
        if (++seen === n) return { ...V.words[i], end: V.words[i + qs.length - 1].end, i };
      }
    }
    throw new Error(`VO: "${q}"${n > 1 ? ` #${n}` : ''} is not in the voice-over (${V.words.length} words; see vo_words.json)`);
  };
  V.at = (q, n) => V.word(q, n).start;
  V.end = (q, n) => V.word(q, n).end;
  V.line = i => { const l = V.lines[i < 0 ? V.lines.length + i : i]; if (!l) throw new Error(`VO.line(${i}): there are ${V.lines.length} lines`); return l; };
  V.wordAt = t => { let k = -1; for (let i = 0; i < V.words.length && V.words[i].start <= t; i++) k = i; return k; };
  V.lineAt = t => { let k = -1; for (let i = 0; i < V.lines.length && V.lines[i].start <= t; i++) k = i; return k; };
}

export function writeWordFiles(tl, meta, dir = '.') {
  const data = { ...meta, dur: tl.dur, words: tl.words, lines: tl.lines };
  writeFileSync(join(dir, 'vo_words.json'), JSON.stringify(data, null, 1));
  writeFileSync(join(dir, 'vo_words.js'), `// generated by voice.mjs from ${meta.script}; re-run it after editing the script\nwindow.VO = ${JSON.stringify(data)};\n(${runtime.toString()})();\n`);
}

// ---------- say ----------
async function cmdSay(A, file) {
  if (!file || !existsSync(file)) throw new VoiceError(`say needs a script file (got ${file || 'nothing'})`);
  const model = A.model || 'eleven_multilingual_v2', out = A.out || 'audio/vo.wav';
  let format = A.format || 'pcm_48000';
  const lang = A.lang && A.lang !== true ? A.lang : '';
  const gap = A.gap !== undefined ? +A.gap : 0.35;
  const { chunks, lead: scriptLead } = parseScript(readFileSync(file, 'utf8'), { gap });
  const lead = scriptLead + (+A.lead || 0);
  if (!chunks.length) throw new VoiceError(`${file} has no text`);
  const settings = settingsFrom(A), dry = !!A['dry-run'];
  const voice = await resolveVoice(A.voice, { offline: dry });
  const reqs = chunks.map((_, i) => requestFor(chunks, i, { voice: voice || A.voice, model, settings, format, lang }));
  const total = chunks.reduce((s, c) => s + c.text.length, 0);
  const todo = reqs.map((r, i) => (!voice || !existsSync(r.file)) ? i : -1).filter(i => i >= 0);
  const chars = todo.reduce((s, i) => s + chunks[i].text.length, 0);
  const cost = `${chars} characters to send (${total} in the script, ${chunks.length - todo.length}/${chunks.length} pieces cached) ≈ ${Math.ceil(chars * creditsPerChar(model))} credits on ${model} ≈ $${(chars / 1000 * usdPer1k(model)).toFixed(3)} at API rates`;
  if (dry) {
    console.log(`dry run: ${chunks.length} pieces, ${chunks.reduce((s, c) => s + c.lines.length, 0)} lines`);
    chunks.forEach((c, i) => console.log(`  ${todo.includes(i) ? 'new   ' : 'cached'} ${String(c.text.length).padStart(4)} ch  ${c.text.slice(0, 70)}${c.text.length > 70 ? '…' : ''}${c.pauseAfter ? `  [+${c.pauseAfter}s]` : ''}`));
    if (!voice) console.log(`  (voice "${A.voice}" not resolved offline, so cache status is unknown; counted as new)`);
    console.log(cost);
    if (!apiKey()) console.log(`no key yet. ${KEY_HELP}`);
    return;
  }
  for (const c of chunks) if (c.text.length > 4500) throw new VoiceError(`a paragraph has ${c.text.length} characters; split it with a blank line (keep pieces under ~4500)`);
  if (todo.length) { needKey(); console.log(`voice: ${cost}`); }
  mkdirSync(CACHE, { recursive: true });
  for (let i = 0; i < chunks.length; i++) {
    if (!existsSync(reqs[i].file)) {
      process.stdout.write(`  rendering ${i + 1}/${chunks.length} (${chunks[i].text.length} ch)… `);
      const call = fmt => api(`/v1/text-to-speech/${encodeURIComponent(voice)}/with-timestamps`, { method: 'POST', body: reqs[i].body, query: { output_format: fmt } });
      let res;
      try { res = await call(format); }
      catch (e) {
        // a plan that does not allow this PCM/WAV rate: fall back to MP3 (delay-trimmed in decode) for the rest of the run
        if (A.format || !(e instanceof VoiceError) || ![400, 403, 422].includes(e.http) || !/format|tier|subscription|plan|pro\b/i.test(e.message)) throw e;
        console.warn(`\nvoice: this plan refuses ${format} (${e.message.split('\n')[0]}); using mp3_44100_128`);
        format = 'mp3_44100_128';
        for (let k = i; k < chunks.length; k++) reqs[k] = requestFor(chunks, k, { voice, model, settings, format, lang });
        if (existsSync(reqs[i].file)) { console.log('cached'); res = null; } else res = await call(format);
      }
      if (res) {
        if (!res.audio_base64 || !res.alignment) throw new VoiceError('the API answered without audio or alignment; try another --model');
        writeFileSync(reqs[i].file, JSON.stringify({ audio_base64: res.audio_base64, alignment: res.alignment, format, request: reqs[i].body, voice, at: new Date().toISOString() }));
        console.log('ok');
      }
    }
    const cached = JSON.parse(readFileSync(reqs[i].file, 'utf8'));
    chunks[i].alignment = cached.alignment;
    chunks[i].pcm = decode(Buffer.from(cached.audio_base64, 'base64'), cached.format || format);
  }
  // join: keep each piece up to 0.25 s past its last sound (so pauses are what the script says), 15 ms fade
  for (const c of chunks) {
    const ends = c.alignment.character_end_times_seconds, last = ends.length ? Math.max(...ends) : c.pcm.length / SR;
    const keep = Math.min(c.pcm.length, Math.round((last + 0.25) * SR)), fade = Math.round(0.015 * SR);
    c.pcm = c.pcm.subarray(0, keep);
    for (let k = 0; k < fade && k < keep; k++) c.pcm[keep - 1 - k] *= k / fade;
    c.dur = keep / SR;
  }
  const tl = buildTimeline(chunks, lead);
  const all = new Float32Array(Math.round(tl.dur * SR) + 1); let o = Math.round(lead * SR);
  for (const c of chunks) { all.set(c.pcm.subarray(0, Math.max(0, Math.min(c.pcm.length, all.length - o))), o); o += c.pcm.length + Math.round((c.pauseAfter || 0) * SR); }
  mkdirSync(dirname(out) || '.', { recursive: true });
  writeFileSync(out, wav16(all));
  writeWordFiles(tl, { script: file, audio: out, voice, model, settings });
  console.log(`wrote ${out}: ${tl.dur.toFixed(2)} s, ${tl.words.length} words, ${tl.lines.length} lines; vo_words.json + vo_words.js`);
  if (todo.length) console.log(`  sent ${chars} characters (${Math.ceil(chars * creditsPerChar(model))} credits)`); else console.log('  all pieces from cache: 0 credits');
}

// ---------- mix ----------
function loudness(file, filter = '') {
  const r = spawnSync('ffmpeg', ['-hide_banner', '-nostats', '-i', file, '-af', `${filter}${filter ? ',' : ''}loudnorm=I=-14:TP=-1.5:print_format=json`, '-f', 'null', '-'], { encoding: 'utf8' });
  const j = (r.stderr.match(/\{[^{}]*"input_i"[^{}]*\}/) || [])[0];
  if (!j) throw new VoiceError(`cannot measure ${file}: ${r.stderr.slice(-300)}`);
  const m = JSON.parse(j); return { i: +m.input_i, tp: +m.input_tp, lra: +m.input_lra, thresh: +m.input_thresh, offset: +m.target_offset };
}
const probeDur = f => +spawnSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f], { encoding: 'utf8' }).stdout || 0;
const db = (x, d) => (x === undefined ? d : +x);

function cmdMix(A) {
  const vo = A.vo; if (!vo || !existsSync(vo)) throw new VoiceError('mix needs --vo=audio/vo.wav');
  for (const k of ['music', 'sfx']) if (A[k] && !existsSync(A[k])) throw new VoiceError(`--${k} file not found: ${A[k]}`);
  const out = A.out || 'audio/mix.wav', VOICE_I = -16;              // voice stem level before the final master
  const musicDb = db(A['music-db'], -10), sfxDb = db(A['sfx-db'], -6);
  const dur = +A.dur || Math.max(probeDur(vo), A.sfx ? probeDur(A.sfx) : 0) + (A.music ? 1.5 : 0.3);
  const gain = (f, target) => { const L = loudness(f); return Number.isFinite(L.i) && L.i > -70 ? target - L.i : 0; };
  const gv = gain(vo, VOICE_I);
  const voice = `[0:a]aformat=sample_rates=${SR}:channel_layouts=mono,highpass=f=75,acompressor=threshold=-22dB:ratio=3:attack=5:release=80:makeup=2,volume=${gv.toFixed(2)}dB,aformat=channel_layouts=stereo,apad=whole_dur=${dur}`;
  const DUCK = { strong: 'threshold=0.015:ratio=12:attack=25:release=450', soft: 'threshold=0.03:ratio=4:attack=40:release=600' }[A.duck || 'soft'];
  let inputs = ['-i', vo], g = [], mixIn = ['[v]'], n = 1;
  let musicChain = null;
  if (A.music) {
    const gm = gain(A.music, VOICE_I + musicDb);
    inputs.push(...(A['music-start'] ? ['-ss', String(A['music-start'])] : []), '-i', A.music);
    musicChain = `[${n}:a]aformat=sample_rates=${SR}:channel_layouts=stereo,atrim=0:${dur},asetpts=N/SR/TB,volume=${gm.toFixed(2)}dB,afade=t=in:d=0.3,afade=t=out:st=${Math.max(0, dur - 1.5)}:d=1.5,apad=whole_dur=${dur}`;
    n++;
  }
  let sfxChain = null;
  if (A.sfx) { const gs = gain(A.sfx, VOICE_I + sfxDb); inputs.push('-i', A.sfx); sfxChain = `[${n}:a]aformat=sample_rates=${SR}:channel_layouts=stereo,volume=${gs.toFixed(2)}dB,apad=whole_dur=${dur}`; n++; }
  // graph: voice -> [v] + sidechain key; music ducked by the voice; sfx straight in
  g.push(`${voice},asplit=2[v][key]`);
  if (musicChain) {
    if (A.duck === 'off') { g.push(`${musicChain}[m]`, '[key]anullsink'); }
    else g.push(`${musicChain}[mraw]`, `[mraw][key]sidechaincompress=${DUCK}:level_sc=1:makeup=1[m]`);
    mixIn.push('[m]');
  } else g.push('[key]anullsink');
  if (sfxChain) { g.push(`${sfxChain}[s]`); mixIn.push('[s]'); }
  const graph = (tail, extra = []) => [...g, ...extra, tail].join(';');
  const raw = join(tmpdir(), `voice-mix-${process.pid}.wav`);
  const run = (fg, file, map = '[out]') => { const r = spawnSync('ffmpeg', ['-y', '-v', 'error', ...inputs, '-filter_complex', fg, '-map', map, '-t', String(dur), '-ar', String(SR), '-c:a', 'pcm_s16le', file], { encoding: 'utf8' }); if (r.status) throw new VoiceError('ffmpeg mix failed:\n' + r.stderr.slice(-800)); };
  run(graph(`${mixIn.join('')}amix=inputs=${mixIn.length}:normalize=0:duration=longest,alimiter=limit=0.95:level=false[out]`), raw);
  const m = loudness(raw);
  // master: gain to -14 LUFS, then a 4x-oversampled limiter so true peaks stay under -1.5 dBTP
  mkdirSync(dirname(out) || '.', { recursive: true });
  let g0 = -14 - m.i, fin;
  for (let pass = 0; pass < 3; pass++) {
    const af = `volume=${g0.toFixed(2)}dB,aresample=${SR * 4},alimiter=limit=0.82:attack=3:release=60:level=false,aresample=${SR}`;
    const r = spawnSync('ffmpeg', ['-y', '-v', 'error', '-i', raw, '-af', af, '-c:a', 'pcm_s16le', out], { encoding: 'utf8' });
    if (r.status) throw new VoiceError('ffmpeg master failed:\n' + r.stderr.slice(-500));
    fin = loudness(out);
    if (Math.abs(fin.i + 14) < 0.3) break;
    g0 += -14 - fin.i;                                   // the limiter ate some level: push the gain and retry
  }
  // how far the ducked music sits under the voice while the voice speaks (stems rendered separately)
  let report = '';
  if (musicChain) {
    const sv = join(tmpdir(), `voice-stem-v-${process.pid}.wav`), sm = join(tmpdir(), `voice-stem-m-${process.pid}.wav`);
    run(graph('[v]anull[out]', [...(sfxChain ? ['[s]anullsink'] : []), '[m]anullsink']), sv);
    run(graph('[m]anull[out]', ['[v]anullsink', ...(sfxChain ? ['[s]anullsink'] : [])]), sm);
    const lv = loudness(sv).i, lm = loudness(sm).i;
    report = `, music ${(lv - lm).toFixed(1)} dB under the voice (integrated, after ducking)`;
    rmSync(sv, { force: true }); rmSync(sm, { force: true });
  }
  rmSync(raw, { force: true });
  console.log(`wrote ${out}: ${dur.toFixed(2)} s, ${fin.i.toFixed(1)} LUFS, ${fin.tp.toFixed(1)} dBTP${report}${A.sfx ? ', sfx in' : ''}`);
}

// ---------- quota ----------
async function cmdQuota() {
  const s = await api('/v1/user/subscription');
  const left = s.character_limit - s.character_count;
  const reset = s.next_character_count_reset_unix ? new Date(s.next_character_count_reset_unix * 1000).toISOString().slice(0, 10) : '?';
  console.log(`${s.tier || 'plan'}: ${s.character_count} of ${s.character_limit} credits used, ${left} left, resets ${reset}`);
}

// ---------- CLI ----------
async function main() {
  const argv = process.argv.slice(2), pos = argv.filter(a => !a.startsWith('--'));
  const A = Object.fromEntries(argv.filter(a => a.startsWith('--')).map(a => { const i = a.indexOf('='); return i < 0 ? [a.slice(2), true] : [a.slice(2, i), a.slice(i + 1)]; }));
  const cmd = pos[0];
  try {
    if (cmd === 'voices') await cmdVoices(A);
    else if (cmd === 'say') await cmdSay(A, pos[1]);
    else if (cmd === 'mix') cmdMix(A);
    else if (cmd === 'quota') await cmdQuota();
    else { console.log(readFileSync(new URL(import.meta.url), 'utf8').split('\n').slice(1, 25).map(l => l.replace(/^\/\/ ?/, '')).join('\n')); process.exit(cmd ? 1 : 0); }
  } catch (e) { if (e instanceof VoiceError) die(e.message); throw e; }
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
