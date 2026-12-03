#!/usr/bin/env node
// assets.mjs: search the local media pack (sound effects, transitions, backgrounds, music, fonts). The files stay on
// this machine and are never committed with the skill; without a pack the skill works with its own synthesised sound.
//
//   node assets.mjs where                                      the pack folder in use
//   node assets.mjs list [kind]                                kinds, or the categories of one kind, with counts
//   node assets.mjs find sfx whoosh --max=1.5 --n=8            matches by category / file name; --max/--min seconds
//   node assets.mjs find music lofi --min=30                   (music: prefer music.mjs pick, which knows tempo and drops)
//   node assets.mjs find fonts bold condensed --cyrillic       only fonts with Cyrillic glyphs; --open: open licence only.
//                                                              Fonts, transitions and backgrounds ship with the skill
//                                                              (fonts/, media/); the pack adds sfx and music
//   node assets.mjs index                                      rebuild <pack>/catalog.json after adding files
// Pack folder: $MOTION_ASSETS, else the path written in ~/.config/motion-assets/root.
// Kinds = its subfolders: sfx, transitions, backgrounds, music, fonts.
// Rights: the pack has no licence files. The user's films are non-commercial, so its music and fonts are used freely
// there; name what was used in the film's README and swap it before any commercial use.
import { readdirSync, readFileSync, writeFileSync, existsSync, statSync, openSync, readSync, closeSync } from 'node:fs';
import { join, relative, extname, basename, dirname } from 'node:path';
import { homedir, cpus } from 'node:os';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { pathToFileURL, fileURLToPath } from 'node:url';

const run = promisify(execFile);
const EXT = { sfx: /\.(mp3|wav|m4a|aac)$/i, music: /\.(mp3|wav|m4a)$/i, transitions: /\.(mp4|mov|webm)$/i, backgrounds: /\.(mp4|mov|webm)$/i, fonts: /\.(ttf|otf)$/i };

export function packRoot() {
  const cfg = join(homedir(), '.config/motion-assets/root');
  const p = process.env.MOTION_ASSETS || (existsSync(cfg) ? readFileSync(cfg, 'utf8').trim() : '');
  return p && existsSync(p) ? p : null;
}

const walk = d => readdirSync(d, { withFileTypes: true }).flatMap(e => e.name.startsWith('.') ? [] : e.isDirectory() ? walk(join(d, e.name)) : [join(d, e.name)]);

// does the font's cmap (format 4 or 12) contain the Russian alphabet?
function hasCyrillic(file) {
  try {
    const fd = openSync(file, 'r'), size = statSync(file).size;
    const at = (pos, len) => { const b = Buffer.alloc(len); readSync(fd, b, 0, len, pos); return b; };
    try {
      const n = at(4, 2).readUInt16BE(0), dir = at(12, 16 * n);
      let off = 0, len = 0;
      for (let i = 0; i < n; i++) if (dir.toString('latin1', 16 * i, 16 * i + 4) === 'cmap') { off = dir.readUInt32BE(16 * i + 8); len = dir.readUInt32BE(16 * i + 12); }
      if (!off || off + len > size) return false;
      const c = at(off, len), need = [0x410, 0x416, 0x42F, 0x430, 0x436, 0x44F];
      for (let k = 0; k < c.readUInt16BE(2); k++) {
        const so = c.readUInt32BE(8 + 8 * k), fmt = c.readUInt16BE(so);
        if (fmt === 4) {
          const sc = c.readUInt16BE(so + 6) / 2;
          const covered = cp => { for (let i = 0; i < sc; i++) if (c.readUInt16BE(so + 16 + 2 * sc + 2 * i) <= cp && cp <= c.readUInt16BE(so + 14 + 2 * i)) return true; return false; };
          if (need.every(covered)) return true;
        } else if (fmt === 12) {
          const g = c.readUInt32BE(so + 12);
          const covered = cp => { for (let i = 0; i < g; i++) if (c.readUInt32BE(so + 16 + 12 * i) <= cp && cp <= c.readUInt32BE(so + 20 + 12 * i)) return true; return false; };
          if (need.every(covered)) return true;
        }
      }
      return false;
    } finally { closeSync(fd); }
  } catch { return false; }
}

// media that ships with the skill (private repo): fonts/ (catalog.json, with a licence per face) and
// media/sfx (the spyr0xz sound pack), media/transitions, media/backgrounds. They work on any machine; the pack adds music. A kind the skill
// ships is not read from the pack again, so results are not doubled.
const REPO = join(dirname(fileURLToPath(import.meta.url)), '..');
const OPEN = new Set(['ofl', 'apache', 'cc0', 'cc-by', 'paratype']);
export function repoFonts() {
  const f = join(REPO, 'fonts', 'catalog.json');
  if (!existsSync(f)) return [];
  return JSON.parse(readFileSync(f, 'utf8')).map(e => ({ kind: 'fonts', abs: join(REPO, 'fonts', e.file), name: `${e.family} ${e.style}`,
    cat: `${e.family} ${e.tags.join(' ')}`, cyr: e.cyr, ps: e.ps, open: OPEN.has(e.license), license: e.license }));
}
const REPO_KINDS = ['sfx', 'transitions', 'backgrounds'];

async function scan(root, kinds, cache, rebuild) {
  if (!rebuild && existsSync(cache)) return JSON.parse(readFileSync(cache, 'utf8')).map(it => ({ ...it, abs: join(root, it.path) }));
  const files = kinds.flatMap(kind => existsSync(join(root, kind)) ? walk(join(root, kind)).filter(f => EXT[kind].test(f)).sort().map(f => ({ kind, f })) : []);
  const items = new Array(files.length);
  let next = 0;
  await Promise.all(Array.from({ length: Math.max(4, cpus().length) }, async () => {
    while (next < files.length) {
      const i = next++, { kind, f } = files[i];
      const it = { kind, path: relative(root, f), name: basename(f, extname(f)), cat: dirname(relative(join(root, kind), f)).replace(/^\.$/, '') };
      if (kind === 'fonts') it.cyr = hasCyrillic(f);
      else {
        try { it.dur = +(+(await run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f])).stdout).toFixed(2); }
        catch { it.broken = true; }
      }
      items[i] = it;
    }
  }));
  writeFileSync(cache, JSON.stringify(items));
  return items.map(it => ({ ...it, abs: join(root, it.path) }));
}

export async function catalog(rebuild = false) {
  const root = packRoot(), fonts = repoFonts();
  const mine = await scan(join(REPO, 'media'), REPO_KINDS, join(REPO, 'media', 'catalog.json'), rebuild);
  const skip = new Set([...REPO_KINDS.filter(k => mine.some(i => i.kind === k)), ...(fonts.length ? ['fonts'] : [])]);
  const pack = root ? (await scan(root, Object.keys(EXT), join(root, 'catalog.json'), rebuild)).filter(i => !skip.has(i.kind)) : [];
  return { root, items: [...fonts, ...mine, ...pack] };
}

export function search(items, kind, words = [], o = {}) {
  const ws = words.map(w => w.toLowerCase());
  return items.filter(it => it.kind === kind && !it.broken
    && (o.max === undefined || it.dur <= o.max) && (o.min === undefined || it.dur >= o.min) && (!o.cyrillic || it.cyr) && (!o.open || it.open)
    && ws.every(w => `${it.cat}/${it.name}`.toLowerCase().includes(w)));
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const argv = process.argv.slice(2), pos = argv.filter(a => !a.startsWith('--'));
  const A = Object.fromEntries(argv.filter(a => a.startsWith('--')).map(a => { const i = a.indexOf('='); return i < 0 ? [a.slice(2), true] : [a.slice(2, i), a.slice(i + 1)]; }));
  const [cmd, kind, ...words] = pos;
  const c = await catalog(cmd === 'index');
  if (!c.root && (cmd === 'where' || ['sfx', 'music'].includes(kind))) console.log('no media pack for sfx and music: set $MOTION_ASSETS or write its path into ~/.config/motion-assets/root (fonts, transitions and backgrounds ship with the skill)');
  if (cmd === 'where') console.log(c.root || '(none)');
  else if (cmd === 'list' || cmd === 'index') {
    const of = c.items.filter(i => !kind || i.kind === kind), key = i => kind ? i.cat || '(root)' : i.kind, n = {};
    for (const i of of) n[key(i)] = (n[key(i)] || 0) + 1;
    console.log(Object.entries(n).map(([k, v]) => `${String(v).padStart(5)}  ${k}`).join('\n'));
  } else if (cmd === 'find') {
    const hits = search(c.items, kind, words, { max: A.max === undefined ? undefined : +A.max, min: A.min === undefined ? undefined : +A.min, cyrillic: !!A.cyrillic, open: !!A.open });
    const n = +(A.n || 10);
    for (const h of hits.slice(0, n)) console.log(`${h.dur !== undefined ? String(h.dur + 's').padEnd(9) : (h.cyr ? 'cyr ' : '    ') + (h.open === false ? `${h.license.slice(0, 4)} ` : '     ')}${h.abs}`);
    console.log(`${hits.length} match(es)${hits.length > n ? `, showing ${n} (--n=)` : ''}`);
    if (kind === 'music') console.log('rights: tests and private drafts only unless the user holds the rights to the track');
  } else console.log('usage: assets.mjs where | list [kind] | find <kind> [words] [--max=s] [--min=s] [--cyrillic] [--open] [--n=10] | index');
}
