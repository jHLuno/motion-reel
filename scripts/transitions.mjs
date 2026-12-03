#!/usr/bin/env node
// transitions.mjs: lay light-on-black transition clips from the media pack over the cuts of a finished video.
//   node transitions.mjs list                                       clips, with length and where each one peaks
//   node transitions.mjs apply out/film.mp4 --at=2.0,5.5 --use=film-1,glitch-2 [--opacity=0.9] [--out=film-fx.mp4]
// Each clip is placed so its brightest moment lands on the cut time, blended with "screen" (black stays invisible).
// --use cycles through the given names; names are the start of the file name with spaces as dashes. The audio is
// copied unchanged. Re-run qc.mjs on the result: bright transitions count as flashes (max 3 per second).
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { catalog, search } from './assets.mjs';

const argv = process.argv.slice(2), pos = argv.filter(a => !a.startsWith('--'));
const A = Object.fromEntries(argv.filter(a => a.startsWith('--')).map(a => { const i = a.indexOf('='); return i < 0 ? [a.slice(2), true] : [a.slice(2, i), a.slice(i + 1)]; }));
const die = m => { console.error('transitions: ' + m); process.exit(1); };
const pack = await catalog();
const short = it => it.name.replace(/\s*(veti|тгк|тг)\b.*$/i, '').trim().toLowerCase().replace(/[ _]+/g, '-');
const clips = search(pack.items, 'transitions').map(it => ({ ...it, id: short(it), file: it.abs }));
if (!clips.length) die('no transition clips (media/transitions in the skill, or a pack)');

// time of the brightest frame
function peakAt(file) {
  const r = spawnSync('ffmpeg', ['-v', 'error', '-i', file, '-vf', 'scale=64:36,format=gray,signalstats,metadata=print:key=lavfi.signalstats.YAVG:file=-', '-an', '-f', 'null', '-'], { encoding: 'utf8', maxBuffer: 1 << 26 });
  let t = 0, best = -1, at = 0;
  for (const line of r.stdout.split('\n')) {
    const p = line.match(/pts_time:([\d.]+)/); if (p) { t = +p[1]; continue; }
    const y = line.match(/YAVG=([\d.]+)/); if (y && +y[1] > best) { best = +y[1]; at = t; }
  }
  return { at, best };
}

const [cmd, video] = pos;
if (cmd === 'list') {
  for (const c of clips) { const p = peakAt(c.file); console.log(`${c.id.padEnd(16)} ${String(c.dur + 's').padEnd(8)} peak at ${p.at.toFixed(2)}s, brightness ${p.best.toFixed(0)}/255`); }
} else if (cmd === 'apply') {
  if (!video || !A.at || !A.use) die('usage: transitions.mjs apply <video> --at=2.0,5.5 --use=film-1[,glitch-2]');
  const at = String(A.at).split(',').map(Number);
  const use = String(A.use).split(',').map(n => clips.find(c => c.id === n) || clips.find(c => c.id.startsWith(n)) || die(`no transition "${n}"; run: transitions.mjs list`));
  const probe = JSON.parse(spawnSync('ffprobe', ['-v', 'error', '-show_streams', '-of', 'json', video], { encoding: 'utf8' }).stdout || '{}');
  const v = probe.streams?.find(s => s.codec_type === 'video') || die(`cannot read ${video}`);
  const W = v.width, H = v.height, fps = v.r_frame_rate, op = +(A.opacity || 1), out = A.out || video.replace(/\.(\w+)$/, '-fx.$1');
  const inputs = ['-i', video], graph = [`[0:v]format=gbrp[v0]`];
  at.forEach((t, i) => {
    const c = use[i % use.length], p = peakAt(c.file).at;
    const start = t - p, skip = Math.max(0, -start), delay = Math.max(0, start);
    const info = JSON.parse(spawnSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height', '-of', 'json', c.file], { encoding: 'utf8' }).stdout).streams[0];
    const turn = (info.width > info.height) !== (W > H) && W !== H ? 'transpose=1,' : '';  // rotate a sideways clip instead of cropping it to a sliver
    inputs.push('-i', c.file);
    graph.push(`[${i + 1}:v]trim=start=${skip},setpts=PTS-STARTPTS,${turn}scale=${W}:${H}:force_original_aspect_ratio=increase,crop=${W}:${H},fps=${fps},format=gbrp,` +
      `tpad=start_duration=${delay}:color=black:stop=-1:stop_mode=add[t${i}]`);
    graph.push(`[v${i}][t${i}]blend=all_mode=screen:all_opacity=${op}:shortest=1[v${i + 1}]`);
    console.log(`  ${t.toFixed(2)}s  ${c.id}`);
  });
  graph.push(`[v${at.length}]scale=out_color_matrix=bt709:out_range=tv,format=yuv420p[out]`);
  const r = spawnSync('ffmpeg', ['-y', '-v', 'error', ...inputs, '-filter_complex', graph.join(';'), '-map', '[out]', '-map', '0:a?', '-c:a', 'copy',
    '-c:v', 'libx264', '-crf', '17', '-preset', 'slow', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-movflags', '+faststart', out], { stdio: ['ignore', 'inherit', 'inherit'] });
  if (r.status) die('ffmpeg failed');
  console.log('wrote ' + out);
} else console.log('usage: transitions.mjs list | apply <video> --at=t1,t2 --use=name[,name] [--opacity=1] [--out=file]');
