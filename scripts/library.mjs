#!/usr/bin/env node
// library.mjs: the skill's reference library. Every film starts from it; every new reference and every finished film
// that scored 8+ goes back into it, so the bar rises with use.
//
//   node library.mjs list [--kind=reference|example] [--genre=showreel]   everything, one line each
//   node library.mjs find ui loop cursor                                  best matches for these words (genre, tags, title)
//   node library.mjs show <id>                                            the card + the files next to it
//   node library.mjs add <video file or URL> --id=<slug> --genre=<genre> [--tags=a,b] [--vlm] [--keep-video]
//        downloads a URL with yt-dlp (ask the user before downloading), makes the 2 fps contact sheet, runs rea-video
//        (--vlm uses ~/.config/rea-video/.env; without it, no model and no cost), copies its rhythm/sound/timeline/
//        packaging files, and writes card.md with the numbers filled in and the Techniques table left for you.
//   node library.mjs side <your sheet.jpg> <id> [--out=out/check/side.jpg]  your contact sheet next to the reference's
//   node library.mjs index                                                rewrite library/INDEX.md from the cards
// Genres in use: showreel, ui-film, brand-launch, explainer, kinetic-type, music-video, data-viz, 3d, logo-sting.
import { readdirSync, readFileSync, writeFileSync, existsSync, mkdirSync, copyFileSync, rmSync, mkdtempSync } from 'node:fs';
import { join, dirname, resolve, basename } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { homedir, tmpdir } from 'node:os';

const LIB = join(dirname(fileURLToPath(import.meta.url)), '..', 'library');
const argv = process.argv.slice(2), pos = argv.filter(a => !a.startsWith('--'));
const A = Object.fromEntries(argv.filter(a => a.startsWith('--')).map(a => { const i = a.indexOf('='); return i < 0 ? [a.slice(2), true] : [a.slice(2, i), a.slice(i + 1)]; }));
const die = m => { console.error('library: ' + m); process.exit(1); };
const cmd = pos.shift();

// ---- cards: markdown with a small YAML front matter (scalars, [lists], {k: v} maps) ----
function parseFront(text) {
  const m = text.match(/^---\n([\s\S]*?)\n---/); if (!m) return {};
  const val = v => { v = v.trim();
    if (v.startsWith('[')) return v.slice(1, -1).split(',').map(s => s.trim()).filter(Boolean);
    if (v.startsWith('{')) return Object.fromEntries(v.slice(1, -1).split(',').map(s => s.split(':').map(x => x.trim())).map(([k, x]) => [k, isNaN(+x) ? x : +x]));
    return v === '' ? '' : isNaN(+v) ? v.replace(/^['"]|['"]$/g, '') : +v; };
  return Object.fromEntries(m[1].split('\n').filter(l => /^\w[\w-]*:/.test(l)).map(l => { const i = l.indexOf(':'); return [l.slice(0, i), val(l.slice(i + 1))]; }));
}
function cards() {
  const out = [];
  for (const kind of ['refs', 'examples', 'prompts']) {
    const d = join(LIB, kind); if (!existsSync(d)) continue;
    for (const id of readdirSync(d)) { const f = join(d, id, 'card.md'); if (existsSync(f)) out.push({ ...parseFront(readFileSync(f, 'utf8')), dir: join(d, id), id }); }
  }
  return out;
}
const line = c => `${c.id.padEnd(24)} ${String(c.kind).padEnd(9)} ${String(c.genre).padEnd(12)} ${String(c.format || '').padEnd(22)} ${c.length || '?'} s  ${c.bpm || '?'} BPM  ${c.shots || '?'} shots  | ${(c.tags || []).slice(0, 8).join(' ')}`;

if (cmd === 'list') {
  const cs = cards().filter(c => (!A.kind || c.kind === A.kind) && (!A.genre || c.genre === A.genre));
  cs.forEach(c => console.log(line(c))); console.log(`${cs.length} entries in ${LIB}`);
} else if (cmd === 'find') {
  if (!pos.length) die('usage: library.mjs find <words>');
  const words = pos.map(w => w.toLowerCase());
  const scored = cards().map(c => {
    const hay = { genre: String(c.genre).toLowerCase(), tags: (c.tags || []).map(t => String(t).toLowerCase()), title: String(c.title || '').toLowerCase() };
    let s = 0; for (const w of words) { if (hay.genre.includes(w)) s += 3; if (hay.tags.some(t => t.includes(w))) s += 2; if (hay.title.includes(w)) s += 1; }
    const q = c.bar || c.scores || {}, vals = Object.values(q).filter(v => typeof v === 'number' && v > 0);
    const avg = vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : 0;
    return { c, s, avg };
  }).filter(x => x.s > 0).sort((a, b) => b.s - a.s || b.avg - a.avg); // equal matches: the stronger film first (it's the bar)
  if (!scored.length) console.log('no match: the library has no reference for this yet. Find one (research-sources: X / YouTube search), ask the user, then `library.mjs add` it.');
  for (const { c, s, avg } of scored) console.log(`${String(s).padStart(2)}  bar ${avg ? avg.toFixed(1) : '-'}  ${line(c)}\n    ${c.dir}/card.md   sheet: ${c.dir}/sheet.jpg`);
} else if (cmd === 'show') {
  const c = cards().find(c => c.id === pos[0]); if (!c) die(`no entry "${pos[0]}"; run list`);
  console.log(readFileSync(join(c.dir, 'card.md'), 'utf8')); console.log('files: ' + readdirSync(c.dir).map(f => join(c.dir, f)).join('\n       '));
} else if (cmd === 'side') {
  const [mine, id] = pos; if (!mine || !id) die('usage: library.mjs side <your sheet.jpg> <id>');
  const c = cards().find(c => c.id === id); if (!c) die(`no entry "${id}"`);
  const out = A.out || join(dirname(resolve(mine)), `side-${id}.jpg`);
  const r = spawnSync('ffmpeg', ['-v', 'error', '-y', '-i', mine, '-i', join(c.dir, 'sheet.jpg'), '-filter_complex', '[0]scale=-2:1100[a];[1]scale=-2:1100[b];[a][b]hstack=inputs=2', '-q:v', '3', out]);
  if (r.status) die(r.stderr.toString());
  console.log(`${out}   (left: yours, right: ${id}). Read it and ask: would this stand next to it?`);
} else if (cmd === 'add') {
  const src = pos[0], id = A.id, genre = A.genre;
  if (!src || !id || !genre) die('usage: library.mjs add <file|URL> --id=<slug> --genre=<genre> [--tags=a,b] [--vlm]');
  const dir = join(LIB, 'refs', id); if (existsSync(join(dir, 'card.md')) && !A.force) die(`${id} exists (pass --force to redo)`);
  mkdirSync(dir, { recursive: true });
  const tmp = mkdtempSync(join(tmpdir(), 'mr-lib-'));
  let video = src;
  if (/^https?:\/\//.test(src)) {
    console.log('downloading with yt-dlp ...');
    video = join(tmp, 'ref.mp4');
    const d = spawnSync('yt-dlp', ['-q', '--no-warnings', '-f', 'bv*+ba/b', '--merge-output-format', 'mp4', '-o', video, src], { stdio: 'inherit' });
    if (d.status || !existsSync(video)) die('download failed (is yt-dlp installed? is the post public?)');
  } else if (!existsSync(src)) die(`no file ${src}`);
  const probe = JSON.parse(spawnSync('ffprobe', ['-v', 'error', '-show_streams', '-show_format', '-of', 'json', video], { encoding: 'utf8' }).stdout);
  const v = probe.streams.find(s => s.codec_type === 'video'), [fn, fd] = v.r_frame_rate.split('/').map(Number), dur = +(+probe.format.duration).toFixed(2);
  const aspect = (() => { const r = v.width / v.height; return r > 1.6 ? '16x9' : r < 0.65 ? '9x16' : r < 0.9 ? '4x5' : '1x1'; })();
  // contact sheet, 2 fps
  const cols = v.height > v.width ? 8 : 5, tw = v.height > v.width ? 200 : 384;
  spawnSync('ffmpeg', ['-v', 'error', '-y', '-i', video, '-vf', `fps=2,scale=${tw}:-2,tile=${cols}x${Math.ceil(dur * 2 / cols)}:padding=4`, '-frames:v', '1', '-q:v', '3', join(dir, 'sheet.jpg')]);
  // breakdown
  const env = join(homedir(), '.config/rea-video/.env'), useVlm = A.vlm && existsSync(env);
  const rea = join(tmp, 'rea');
  const ra = [...(useVlm ? ['--env-file', env] : []), 'decompose', video, '-o', rea, '--lang', 'en', useVlm ? '--vlm' : '--no-vlm', '--no-moments', '--workers', '4'];
  console.log(`rea-video ${useVlm ? 'with the VLM from ' + env : 'without a VLM (free)'} ... (a few minutes)`);
  const rr = spawnSync('rea-video', ra, { encoding: 'utf8', maxBuffer: 1 << 28 });
  if (rr.error) die('rea-video not found: install the rea-video skill/CLI, or fill the card by eye from sheet.jpg');
  for (const f of ['rhythm.md', 'sound.md', 'timeline.md', 'packaging.md']) if (existsSync(join(rea, 'video', f))) copyFileSync(join(rea, 'video', f), join(dir, f));
  if (existsSync(join(rea, 'storyboard.jpg'))) copyFileSync(join(rea, 'storyboard.jpg'), join(dir, 'storyboard.jpg'));
  const rh = existsSync(join(dir, 'rhythm.md')) ? readFileSync(join(dir, 'rhythm.md'), 'utf8') : '', so = existsSync(join(dir, 'sound.md')) ? readFileSync(join(dir, 'sound.md'), 'utf8') : '';
  const bpm = +(so.match(/Tempo:\s*([\d.]+)/)?.[1] || 0) || '', mean = +(rh.match(/mean shot ([\d.]+)s/)?.[1] || 0) || '', shots = +(rh.match(/^shots:\s*(\d+)/m)?.[1] || 0) || (rh.match(/shot lengths: ([\d. ]+)/)?.[1].trim().split(/\s+/).length ?? '');
  // without a VLM rhythm.md has no shot list: count the timeline's shot lines instead
  const tl = existsSync(join(dir, 'timeline.md')) ? (readFileSync(join(dir, 'timeline.md'), 'utf8').match(/^#\d+ /gm) || []).length : 0;
  const shotsN = shots || tl || '', meanN = mean || (shotsN ? +(dur / shotsN).toFixed(2) : '');
  const tags = (A.tags ? String(A.tags).split(',') : []).map(s => s.trim()).filter(Boolean);
  writeFileSync(join(dir, 'card.md'), `---
id: ${id}
kind: reference
title: ${A.title || 'TODO one line: what it is'}
genre: ${genre}
tags: [${tags.join(', ')}]
format: ${aspect} ${v.width}x${v.height} ${Math.round(fn / fd)}fps
length: ${dur}
bpm: ${bpm}
shots: ${shotsN}
mean_shot: ${meanN}
bar: {hook: 0, idea: 0, reference: 0, composition: 0, type: 0, motion: 0, rhythm: 0, transitions: 0, sound: 0, finish: 0}
source: ${/^https?:/.test(src) ? src : 'TODO: where it came from (URL or "user file")'}
---

# ${A.title || id}

Breakdown: \`rhythm.md\`, \`timeline.md\`, \`sound.md\`, \`packaging.md\` (rea-video, ${useVlm ? 'with a VLM' : 'no VLM: no change curve, fewer cuts'}).
Contact sheet at 2 fps: \`sheet.jpg\`. Fill everything marked TODO by reading the sheet and the breakdown, then
score the reference on the rubric (references/critique.md) into \`bar\`: that is the bar films made against it must reach.

## Numbers
TODO: shot lengths pattern (from rhythm.md), cuts/min, transitions used, where the lift is.

## Techniques
| Technique | When | How to build it in this engine |
|---|---|---|
| TODO: each thing that makes it look expensive | s | TODO |

## Sound
TODO: BPM, sections, which events carry SFX.

## Don't copy
TODO: its content, words, palette, layouts, logo.
`);
  if (A['keep-video']) copyFileSync(video, join(dir, 'ref.mp4'));
  rmSync(tmp, { recursive: true, force: true });
  console.log(`wrote ${dir}/card.md (+ sheet.jpg${existsSync(join(dir, 'rhythm.md')) ? ', rhythm.md, sound.md, timeline.md, packaging.md' : ''})`);
  console.log('next: read sheet.jpg and the breakdown, fill the TODOs in card.md, score the bar, then `library.mjs index`');
} else if (cmd === 'index') {
  const cs = cards();
  const rows = cs.map(c => `| [${c.id}](${c.kind === 'example' ? 'examples' : c.kind === 'prompt' ? 'prompts' : 'refs'}/${c.id}/card.md) | ${c.kind} | ${c.genre} | ${c.format || ''} | ${c.length || ''} s | ${c.bpm || ''} | ${c.shots || ''} | ${(c.tags || []).join(', ')} |`);
  writeFileSync(join(LIB, 'INDEX.md'), `# Library index

Generated by \`node scripts/library.mjs index\`; edit the cards, not this file. \`reference\` = someone else's film,
broken down (card, contact sheet, rhythm/sound files; the video itself is not kept). \`example\` = a film made with
this skill, with its scene.js to borrow showpieces from. \`prompt\` = a published production prompt structure.

| id | kind | genre | format | length | BPM | shots | tags |
|---|---|---|---|---|---|---|---|
${rows.join('\n')}
`);
  console.log(`INDEX.md: ${cs.length} entries`);
} else {
  console.log(readFileSync(fileURLToPath(import.meta.url), 'utf8').split('\n').filter(l => l.startsWith('//')).slice(0, 14).map(l => l.slice(3)).join('\n'));
}
