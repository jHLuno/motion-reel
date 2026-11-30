#!/usr/bin/env node
// blender.mjs: runs render_product.py in headless Blender and reports timing. No npm dependencies.
//   node "$SKILL/scripts/blender/blender.mjs" --primitive=phone --out=blender/phone --dur=6 --cam=turntable [--mp4]
// Every flag is passed through to render_product.py (see its header): --model, --primitive, --fps, --dur, --cam,
// --spin, --push, --arc, --land, --hdri, --res, --samples, --engine, --device, --frames, --still, --color, --lens,
// --dof, --floor, --opaque. Extra flags here:
//   --mp4[=path]   also encode the sequence over --bg=#0a0b0d to an H.264 preview (default <out>.mp4)
//   --blender=<path> or BLENDER_PATH   (default: /Applications/Blender.app, then `blender` on PATH)
// Writes <out>/0001.png.. (RGBA), <out>/render.json; prints mean ms/frame and the total.
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const args = Object.fromEntries(process.argv.slice(2).map(a => { const i = a.indexOf('='); return i < 0 ? [a.replace(/^--/, ''), true] : [a.slice(2, i), a.slice(i + 1)]; }));
const die = m => { console.error('blender: ' + m); process.exit(1); };
const here = dirname(fileURLToPath(import.meta.url));
const which = c => { const r = spawnSync('/usr/bin/which', [c], { encoding: 'utf8' }); return r.status === 0 ? r.stdout.trim() : null; };
const bin = [args.blender, process.env.BLENDER_PATH, '/Applications/Blender.app/Contents/MacOS/Blender', which('blender')].find(p => p && existsSync(p));
if (!bin) die('Blender not found: install it (brew install --cask blender) or pass --blender=<path>');
const out = resolve(args.out || 'blender/frames');
const own = new Set(['mp4', 'blender', 'bg', 'out']);
const pass = ['--out', out];
for (const [k, v] of Object.entries(args)) if (!own.has(k)) pass.push(`--${k}`, ...(v === true ? [] : [String(v)]));
const t0 = Date.now();
console.log(`${bin}\n  render_product.py ${pass.join(' ')}`);
const p = spawn(bin, ['-b', '--factory-startup', '-noaudio', '-P', join(here, 'render_product.py'), '--', ...pass], { stdio: ['ignore', 'pipe', 'pipe'] });
let err = '', n = 0;
p.stdout.on('data', d => { for (const line of String(d).split('\n')) {
  if (line.startsWith('MR_FRAME')) { n++; if (n === 1 || n % 15 === 0) console.log('  ' + line.slice(9)); }
  else if (/Error|Traceback/.test(line)) { err += line + '\n'; console.error(line); }
} });
p.stderr.on('data', d => { err += d; });
const code = await new Promise(r => p.on('close', r));
if (code) die(`Blender exited ${code}\n${err.slice(-2000)}`);
const info = JSON.parse(readFileSync(join(out, 'render.json'), 'utf8'));
const wall = (Date.now() - t0) / 1000;
console.log(`done: ${info.frames} frames, ${info.mean_ms} ms/frame mean (first ${info.first_ms} ms incl. shader compile), ${wall.toFixed(1)} s wall incl. Blender start`);
if (args.mp4) {
  const mp4 = args.mp4 === true ? out.replace(/\/$/, '') + '.mp4' : resolve(args.mp4), bg = (args.bg || '#0a0b0d').replace('#', '0x');
  const [W, H] = String(info.res).split('x');
  const r = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'lavfi', '-i', `color=c=${bg}:s=${W}x${H}:r=${info.fps}`, '-framerate', String(info.fps), '-i', join(out, '%04d.png'),
    '-filter_complex', '[0][1]overlay=shortest=1,format=yuv420p', '-c:v', 'libx264', '-crf', '16', '-preset', 'slow', '-movflags', '+faststart', mp4], { stdio: 'inherit' });
  if (r.status) die('ffmpeg failed'); console.log(`wrote ${mp4}`);
}
