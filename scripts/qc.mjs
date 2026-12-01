#!/usr/bin/env node
// qc.mjs: checks a finished MP4 the way a picky editor would, before anyone else sees it. Needs ffmpeg/ffprobe.
//   node qc.mjs out/reel-9x16.mp4 [--loop] [--expect=15] [--holds=13.6-15] [--silences=5.5-6] [--genre=launch]
// Every check, its thresholds, flags and fixes: references/checks.md. FAIL makes the exit code 1.
// Format:   duration vs --expect; video present; even size; yuv420p; frame 0 not one flat colour; --loop seam
// Picture:  photosensitive flashes; hook in the first 0.6 s; dead stretches (--holds skips intended ones);
//           single-frame pops and one-frame jumps (--pop-ratio=3 --pop-min=1 --pops-ok=6.5,7.1)
//           --step=2: animation on twos (3: threes); pops, jumps, cuts and shots are judged one pose at a time
// Text:     read time and safe area from texts.json (render.mjs writes <mp4>.texts.json; or --texts=path)
//           (--title-min=4 --caption-min=1.8 --letters-per-s=15 --read-pad=1.5); text size (--text-min=0.025 of
//           the height; kind 'note' exempt); hook word at frame 0 when declared (--hook-min=0.06); end title by
//           --genre (or VIDEO.genre): launch/ad/brand FAIL under 4 s, others WARN (2.5 s if <= 15 s), music/loop none
// Pacing:   hard cuts -> shot lengths (--min-shot=0.3), look-alike adjacent shots, two stills in a row,
//           frozen last frame (--frozen-max=0.5), an ending that speeds up instead of settling
// Colour:   share of saturated pixels (S >= 0.25 and V >= 0.15) per shot and overall; --genre=launch warns above
//           --color-max=0.25; jumps between adjacent shots above --color-jump=0.35
// Sound:    loudness -16..-12 LUFS, true peak (--tp-max=-1), first sound (--first-sound=0.5), silences
//           (--silence-db=-45 --silence-min=0.15; planned ones in --silences=a-b,...), loudness step at cuts
//           (--lu-step=3 LU/s), salient hits per second (--hits=1.2-1.7)
// Always writes a contact sheet of the encoded master (2 frames/s) for you to read: the encode is what ships.
import { spawnSync } from 'node:child_process';
import { mkdirSync, existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

const pos = process.argv.slice(2).filter(a => !a.startsWith('--'));
const A = Object.fromEntries(process.argv.slice(2).filter(a => a.startsWith('--')).map(a => { const i = a.indexOf('='); return i < 0 ? [a.slice(2), true] : [a.slice(2, i), a.slice(i + 1)]; }));
const file = pos[0]; if (!file) { console.error('usage: node qc.mjs <video.mp4> [--loop] [--expect=seconds]'); process.exit(1); }
const sh = (cmd, a, buf = false) => { const r = spawnSync(cmd, a, { maxBuffer: 1 << 30, encoding: buf ? 'buffer' : 'utf8' }); if (r.status) { console.error(`${cmd} failed: ${r.stderr}`); process.exit(1); } return r; };
const fails = [], warns = [], notes = [];
const num = (k, d) => (A[k] === undefined || A[k] === true ? d : +A[k]);
const ranges = k => (A[k] && A[k] !== true ? String(A[k]).split(',').map(h => h.split('-').map(Number)) : []);
const ts = x => `${x.toFixed(2)} s`;
const median = a => { if (!a.length) return 0; const b = [...a].sort((x, y) => x - y), m = b.length >> 1; return b.length % 2 ? b[m] : (b[m - 1] + b[m]) / 2; };
let cutTimes = [];

const probe = JSON.parse(sh('ffprobe', ['-v', 'error', '-show_streams', '-show_format', '-of', 'json', file]).stdout);
const v = probe.streams.find(s => s.codec_type === 'video'), au = probe.streams.find(s => s.codec_type === 'audio');
if (!v) { console.log('FAIL no video stream'); process.exit(1); }
const [fn, fd] = v.r_frame_rate.split('/').map(Number), fps = fn / fd, fpsAll = fps, dur = +probe.format.duration;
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
  notes.push(`mean motion ${mean(d).toFixed(2)}/255 per frame`);
  picture2(d);
}

// ---- pops, cuts, pacing: grey frames 128 px wide ----
function picture2(d64) {
  const gw = 128, gh = Math.max(2, Math.round(gw * v.height / v.width / 2) * 2), sz = gw * gh;
  // on twos/threes every pose change is a one-frame change by design: sample one frame per pose
  const step = Math.max(1, Math.round(num('step', 1))), fps = fpsAll / step;
  const g = sh('ffmpeg', ['-v', 'error', '-i', file, '-vf', `${step > 1 ? `fps=${fps},` : ''}scale=${gw}:${gh}:flags=area,format=gray`, '-f', 'rawvideo', '-'], true).stdout;
  const m = Math.floor(g.length / sz), G = i => g.subarray(i * sz, (i + 1) * sz);
  if (m < 4) return;
  // D[i]: mean abs diff of frame i -> i+1; C[i]: share of 16 px cells (of 128) whose mean changed by > 3 levels
  const D = [], C = [], cs = 16, cx = Math.floor(gw / cs), cy = Math.max(1, Math.floor(gh / cs));
  for (let i = 0; i + 1 < m; i++) {
    const a = G(i), b = G(i + 1), cell = new Float32Array(cx * cy); let s2 = 0;
    for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) { const q = y * gw + x, dd = Math.abs(a[q] - b[q]); s2 += dd; const k = Math.min(cy - 1, Math.floor(y / cs)) * cx + Math.min(cx - 1, Math.floor(x / cs)); cell[k] += dd; }
    D.push(s2 / sz); C.push(cell.filter(v2 => v2 / (cs * cs) > 3).length / cell.length);
  }
  const nb = i => { const o = []; for (let k = i - 3; k <= i + 3; k++) if (k !== i && k >= 0 && k < D.length) o.push(D[k]); return median(o); };
  const lasting = i => i + 2 >= m || diff(G(i), G(i + 2)) >= 0.5 * D[i];
  const ratio = num('pop-ratio', 3), pmin = num('pop-min', 1), ok = A['pops-ok'] ? String(A['pops-ok']).split(',').map(Number) : [];
  const spike = i => i >= 0 && i < D.length && D[i] >= pmin && D[i] >= ratio * nb(i);
  const okAt = t => ok.some(x => Math.abs(x - t) <= 1.5 / fps);
  // 1. single-frame pops: frame i+1 differs from both neighbours, which match each other (one bad frame)
  const pops = [], inPop = new Set();
  for (let i = 0; i + 2 < m; i++) if (spike(i) && spike(i + 1) && diff(G(i), G(i + 2)) < 0.5 * Math.min(D[i], D[i + 1])) { inPop.add(i); inPop.add(i + 1); if (!okAt((i + 1) / fps)) pops.push((i + 1) / fps); i++; }
  // 2. hard cuts: most of the frame changes in one frame, more than its neighbours, and stays changed
  // (on a dark or empty ground most cells stay the same colour across a cut, so a much sharper spike over a quarter of the frame counts too)
  const isCut = i => !inPop.has(i) && (C[i] >= 0.5 || (C[i] >= 0.25 && D[i] >= 8 * nb(i))) && D[i] >= 2 * nb(i) && D[i] >= 2 && lasting(i);
  const cuts = []; for (let i = 0; i < D.length; i++) if (isCut(i)) cuts.push(i + 1); // the first frame of the new shot
  cutTimes = cuts.map(i => i / fps);
  // 3. jumps: a spike that is neither a pop nor a cut, and stays
  const jumps = []; for (let i = 0; i < D.length; i++) if (!inPop.has(i) && spike(i) && !isCut(i) && lasting(i) && !okAt((i + 1) / fps)) jumps.push((i + 1) / fps);
  if (pops.length) fails.push(`single-frame pop at ${pops.map(ts).join(', ')}: one frame differs from both neighbours (a stray draw, a missed seek, an off-by-one shot test). Look with render.mjs --strip around it; if a flash frame is intended, pass --pops-ok=${pops.map(x => x.toFixed(2)).join(',')}`);
  if (jumps.length) warns.push(`${jumps.length} one-frame jump${jumps.length > 1 ? 's' : ''} at ${jumps.slice(0, 8).map(ts).join(', ')}${jumps.length > 8 ? ' ...' : ''}: something changes in a single frame without moving there (appears, teleports, snaps). Fine on a beat by design; otherwise give it a spring or a mask`);

  // pacing from the detected cuts
  const bounds = [0, ...cuts, m], shots = [];
  for (let k = 0; k + 1 < bounds.length; k++) shots.push({ a: bounds[k], b: bounds[k + 1], len: (bounds[k + 1] - bounds[k]) / fps });
  const lens = shots.map(x => x.len);
  notes.push(`${cuts.length} hard cuts, ${shots.length} shots: mean ${mean(lens).toFixed(2)} s, median ${median(lens).toFixed(2)} s, min ${Math.min(...lens).toFixed(2)} s`);
  const minShot = num('min-shot', 0.3), short = shots.filter((x, k) => x.len < minShot && k > 0 && k < shots.length - 1);
  if (short.length) warns.push(`shot${short.length > 1 ? 's' : ''} shorter than ${minShot} s at ${short.map(x => `${ts(x.a / fps)} (${x.len.toFixed(2)} s)`).join(', ')}: too short to register; hold it or make it a transition`);
  // look-alike neighbours: compare mid frames as 8 px wide thumbnails (layout, not detail)
  const thumb = i => { const tw = 8, th = Math.max(1, Math.round(tw * gh / gw)), o = new Float32Array(tw * th), f = G(i), bx = gw / tw, by = gh / th; for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) o[Math.min(th - 1, Math.floor(y / by)) * tw + Math.min(tw - 1, Math.floor(x / bx))] += f[y * gw + x] / (bx * by); return o; };
  const motionIn = x => { let s2 = 0; for (let i = x.a; i < x.b - 1; i++) s2 += D[i]; return s2 / Math.max(1, x.b - x.a - 1); };
  const alike = [], stills = [];
  for (let k = 0; k + 1 < shots.length; k++) {
    const p = shots[k], q = shots[k + 1], ta = thumb((p.a + p.b) >> 1), tb = thumb((q.a + q.b) >> 1);
    let s2 = 0; for (let j = 0; j < ta.length; j++) s2 += Math.abs(ta[j] - tb[j]);
    if (s2 / ta.length < num('alike', 6)) alike.push(ts(q.a / fps));
    if (motionIn(p) < 0.15 && motionIn(q) < 0.15 && p.len > 0.5 && q.len > 0.5) stills.push(ts(q.a / fps));
  }
  if (alike.length) warns.push(`look-alike cut at ${alike.join(', ')}: the shots either side share their layout, so the cut reads as a jump. Change scale (1.5x or more), position or colour across it`);
  if (stills.length) warns.push(`two still shots in a row at ${stills.join(', ')}: give one of them movement`);
  // frozen tail
  let tail = 0; for (let i = D.length - 1; i >= 0 && D[i] < 0.05; i--) tail++;
  const holds = ranges('holds'), frozen = tail / fps;
  if (frozen > num('frozen-max', 0.5) && !holds.some(([h0, h1]) => dur - frozen >= h0 - 0.1 && dur <= h1 + 0.1)) warns.push(`the last ${frozen.toFixed(2)} s are one frozen frame: the picture stopped before the film did (a short scene, audio longer than the picture). Keep something alive or trim the end`);
  // ending: should settle, not speed up
  if (!A.loop && shots.length >= 4) {
    const tl = Math.max(2, dur * 0.2), lastCuts = cutTimes.filter(t => t > dur - tl).length, rate = cuts.length / dur;
    const lastShot = lens[lens.length - 1], medLen = median(lens);
    const endMotion = mean(d64.slice(-Math.round(fps))), allMotion = mean(d64);
    const why = [];
    if (lastCuts / tl > 1.5 * rate && lastCuts >= 2) why.push(`${lastCuts} cuts in the last ${tl.toFixed(1)} s against ${(rate * tl).toFixed(1)} on average`);
    if (lastShot < Math.max(1, 0.8 * medLen)) why.push(`the last shot lasts ${lastShot.toFixed(2)} s (median ${medLen.toFixed(2)} s)`);
    if (endMotion > 1.5 * allMotion && endMotion > 1) why.push(`the last second moves ${(endMotion / allMotion).toFixed(1)}x the film's average`);
    if (why.length) warns.push(`the ending speeds up instead of settling: ${why.join('; ')}. End on a hold that lands (end card or last line >= 1.5 s)`);
  }
}

// ---- text: read time and safe area ----
{
  const base = file.replace(/\.mp4$/, ''), cands = [A.texts, base + '.texts.json', join(dirname(file), 'texts.json')].filter(x => x && x !== true);
  const tf = cands.find(f => existsSync(f));
  if (A.texts && A.texts !== true && !existsSync(A.texts)) fails.push(`--texts=${A.texts}: no such file`);
  if (!tf) notes.push('no texts.json: read-time and safe-area checks skipped (declare texts() in scene.js; render.mjs --video writes it)');
  else {
    const tx = JSON.parse(readFileSync(tf, 'utf8')), sx = v.width / tx.W, sy = v.height / tx.H, sf = tx.safe;
    const lps = num('letters-per-s', 15), pad = num('read-pad', 1.5), tmin = num('title-min', 4), cmin = num('caption-min', 1.8);
    const short = [], titles = [], out = [], off = [], small = [], smallLab = [];
    const genre = String(A.genre || tx.genre || ''), loop = !!(A.loop || tx.loop), hard = ['launch', 'ad', 'brand'].includes(genre);
    // minimum size: box height >= --text-min (share of frame height) for what must be read; 'note' is exempt
    const tminH = num('text-min', 0.025) * tx.H;
    for (const it of tx.items) {
      const shown = it.end - it.start, letters = it.text.replace(/\s/g, '').length, q = JSON.stringify(it.text.length > 40 ? it.text.slice(0, 38) + '..' : it.text);
      if (it.kind === 'caption') { const need = Math.max(cmin, letters / lps + pad); if (shown + 1e-6 < need) short.push(`${q} at ${ts(it.start)}: ${shown.toFixed(1)} s, needs ${need.toFixed(1)} s`); }
      if (it.kind === 'title' && shown + 1e-6 < tmin && it.end < tx.duration - 0.05) titles.push(`${q} at ${ts(it.start)}: ${shown.toFixed(1)} s`);
      const hMax = Math.max(0, ...it.boxes.map(b => b[4]));
      if (['title', 'caption', 'hook'].includes(it.kind) && hMax < tminH) small.push(`${q} ${Math.round(hMax)} px`);
      else if (it.kind === 'label' && hMax < tminH) smallLab.push(`${q} ${Math.round(hMax)} px`);
      let worst = 0, wt = 0, gone = false;
      for (const [t, x, y, w, h] of it.boxes) {
        const o = Math.max(sf.l - x, sf.t - y, x + w - sf.r, y + h - sf.b); if (o > worst) { worst = o; wt = t; }
        if (x < -1 || y < -1 || x + w > tx.W + 1 || y + h > tx.H + 1) gone = true;
      }
      if (gone) off.push(`${q} at ${ts(wt)}`); else if (worst > 2) out.push(`${q} at ${ts(wt)} (${Math.round(worst)} px outside)`);
    }
    notes.push(`texts: ${tx.items.length} from ${tf}${genre ? `, genre ${genre}` : ''}`);
    // the end title, judged by the kind of film: launch/ad/brand need a CTA that lands; music films and loops need none
    if (!loop && genre !== 'music') {
      const ends = tx.items.filter(it => it.kind === 'title' && it.end >= tx.duration - 0.05), need = hard ? tmin : tx.duration <= 15 ? 2.5 : tmin;
      const last = ends.reduce((m, it) => !m || it.start > m.start ? it : m, null), endT = last ? last.end - last.start : 0; // the card that arrives last
      if (!ends.length && hard) fails.push(`no end title: a ${genre} film ends on its name or CTA (kind 'title', on screen to the last frame, >= ${tmin} s); reserve the time in SPEC`);
      else if (ends.length && endT + 1e-6 < need) (hard ? fails : warns).push(`end title held ${endT.toFixed(1)} s, needs ${need} s${hard ? ` (${genre} film)` : ''}: reserve the last ${need} s for it in SPEC`);
    }
    // the hook word: checked only when the scene declares one (SPEC "Hook word")
    const hooks = tx.items.filter(it => it.kind === 'hook');
    if (!hooks.length) notes.push('no hook word declared: the thumbnail (frame 0) is judged by eye and by the jury');
    for (const it of hooks) {
      const b0 = it.boxes.find(b => b[0] <= 0.001), hMin = num('hook-min', 0.06) * tx.H;
      if (!b0) fails.push(`hook word ${JSON.stringify(it.text)} is not on screen at frame 0 (first at ${ts(it.start)}): the thumbnail must show it`);
      else if (b0[4] < hMin) fails.push(`hook word ${JSON.stringify(it.text)} is ${Math.round(b0[4])} px tall at frame 0, needs >= ${Math.round(hMin)} px (${num('hook-min', 0.06) * 100}% of the height) to read as a thumbnail`);
    }
    if (small.length) fails.push(`text too small to read on a phone (< ${Math.round(tminH)} px, ${(tminH / tx.H * 100).toFixed(1)}% of the height): ${small.join('; ')}. Set it bigger or push the camera in; a source line or footnote is kind 'note'`);
    if (smallLab.length) warns.push(`labels under ${Math.round(tminH)} px: ${smallLab.slice(0, 6).join('; ')}${smallLab.length > 6 ? ' ...' : ''}. If they must be read, enlarge them; if secondary (axis ticks, UI chrome), declare kind 'note'`);
    if (short.length) fails.push(`caption on screen shorter than its read time (letters/${lps} + ${pad} s, at least ${cmin} s): ${short.join('; ')}. Hold it longer or cut words`);
    if (titles.length) warns.push(`title held under ${tmin} s: ${titles.join('; ')}. A title (and the CTA) needs ${tmin} s to land; if it is a flash word in kinetic type, declare it kind 'label'`);
    if (off.length) fails.push(`text cut off by the frame edge: ${off.join('; ')}`);
    if (out.length) warns.push(`text outside the safe area (platform UI covers it): ${out.join('; ')}. Lay it out inside L.safe`);
  }
}

// ---- colour share ----
{
  const cw = 96, chh = Math.max(2, Math.round(cw * v.height / v.width / 2) * 2), sz = cw * chh * 3, rate = 5;
  const c = sh('ffmpeg', ['-v', 'error', '-i', file, '-vf', `fps=${rate},scale=${cw}:${chh}:flags=area,format=rgb24`, '-f', 'rawvideo', '-'], true).stdout;
  const k = Math.floor(c.length / sz), share = [];
  for (let i = 0; i < k; i++) { let n2 = 0; for (let q = i * sz; q < (i + 1) * sz; q += 3) { const mx = Math.max(c[q], c[q + 1], c[q + 2]), mn = Math.min(c[q], c[q + 1], c[q + 2]); if (mx >= 0.15 * 255 && (mx - mn) / mx >= 0.25) n2++; } share.push(n2 / (sz / 3)); }
  if (k) {
    const bounds = [0, ...cutTimes, dur], per = [];
    for (let j = 0; j + 1 < bounds.length; j++) { const xs = share.filter((_, i) => (i + 0.5) / rate >= bounds[j] && (i + 0.5) / rate < bounds[j + 1]); if (xs.length) per.push({ t: bounds[j], s: mean(xs) }); }
    const all = mean(share), pct = x => `${Math.round(x * 100)}%`;
    notes.push(`colour share (S >= 0.25, V >= 0.15): ${pct(all)} overall; per shot ${per.map(x => pct(x.s)).join(' ')}`);
    const cmax = num('color-max', 0.25);
    if (A.genre === 'launch' && all > cmax) warns.push(`colour share ${pct(all)} for a launch film (target <= ${pct(cmax)}, launch films sit near 18%): one accent on a neutral ground; take saturation out of backgrounds`);
    const jump = num('color-jump', 0.35), js = [];
    for (let j = 1; j < per.length; j++) if (Math.abs(per[j].s - per[j - 1].s) > jump) js.push(`${ts(per[j].t)} (${pct(per[j - 1].s)} -> ${pct(per[j].s)})`);
    if (js.length) warns.push(`colour jumps between adjacent shots at ${js.join(', ')}: reads as two films. Carry a colour across the cut unless the jump is the point`);
  }
}

// ---- sound ----
if (!au) warns.push('no audio track: a silent reel loses to one with sound; run synth.mjs or set VIDEO.audio');
else {
  const r = spawnSync('ffmpeg', ['-v', 'info', '-nostats', '-i', file, '-map', '0:a:0', '-af', 'ebur128=peak=true', '-f', 'null', '-'], { encoding: 'utf8', maxBuffer: 1 << 28 });
  const I = +(r.stderr.match(/I:\s+(-?[\d.]+) LUFS/g)?.pop()?.match(/-?[\d.]+/)?.[0] ?? NaN), P = +(r.stderr.match(/Peak:\s+(-?[\d.]+) dBFS/g)?.pop()?.match(/-?[\d.]+/)?.[0] ?? NaN);
  notes.push(`loudness ${I} LUFS, true peak ${P} dBTP`);
  if (!(I >= -16 && I <= -12)) warns.push(`loudness ${I} LUFS: aim for -14 (synth.mjs does this; for a supplied track: ffmpeg -af loudnorm=I=-14:TP=-1.5)`);
  if (P > num('tp-max', -1)) warns.push(`true peak ${P} dBTP: above ${num('tp-max', -1)} clips after the platform re-encodes; lower the hits or re-run loudnorm with TP=-1.5`);
  // momentary loudness every 0.1 s (400 ms window)
  const Mt = [], Mv = []; for (const x of r.stderr.matchAll(/t:\s*([\d.]+)\s+TARGET.*?M:\s*(-?[\d.]+|-inf)/g)) { Mt.push(+x[1]); Mv.push(Math.max(-70, x[2] === '-inf' ? -70 : +x[2])); }
  // short-window level: 10 ms hops of a 50 ms RMS window, mono 16 kHz
  const SR = 16000, pcm = sh('ffmpeg', ['-v', 'error', '-i', file, '-map', '0:a:0', '-ac', '1', '-ar', String(SR), '-f', 'f32le', '-'], true).stdout;
  const x = new Float32Array(pcm.buffer, pcm.byteOffset, pcm.length >> 2), hop = SR / 100, win = SR / 20, nf = Math.floor(x.length / hop);
  const sq = new Float64Array(x.length + 1); for (let i = 0; i < x.length; i++) sq[i + 1] = sq[i] + x[i] * x[i];
  const db = new Float32Array(nf); for (let k = 0; k < nf; k++) { const a = k * hop, b = Math.min(x.length, a + win); db[k] = 10 * Math.log10((sq[b] - sq[a]) / Math.max(1, b - a) + 1e-12); }
  const floor = num('silence-db', -45), planned = ranges('silences');
  const first = db.findIndex(v2 => v2 > floor);
  if (first < 0) fails.push('the audio track is silent');
  else {
    const t1 = first / 100;
    notes.push(`first sound at ${ts(t1)}`);
    if (t1 > num('first-sound', 0.5)) warns.push(`first sound at ${ts(t1)}: start sound within ${num('first-sound', 0.5)} s (pro launch films: 0.13 s median); a hit or the music on frame 0 sells the hook`);
    // silences after the first sound: a run of silent 50 ms windows starting at a and ending at b
    const sil = []; let run = 0;
    for (let k = first; k <= nf; k++) { if (k < nf && db[k] <= floor) run++; else { if (run) { const a = (k - run) / 100, b = Math.min(dur, (k - 1) / 100 + 0.05); if (b - a >= num('silence-min', 0.15)) sil.push([a, b]); } run = 0; } }
    const isPlanned = ([a, b]) => planned.some(([p0, p1]) => a >= p0 - 0.1 && b <= p1 + 0.1);
    const plannedHit = sil.filter(isPlanned), stray = sil.filter(s2 => !isPlanned(s2));
    notes.push(`silences (< ${floor} dBFS for ${num('silence-min', 0.15)} s+): ${sil.length ? sil.map(([a, b]) => `${a.toFixed(2)}-${b.toFixed(2)}`).join(', ') : 'none'}`);
    if (stray.length) warns.push(`unplanned silence at ${stray.map(([a, b]) => `${a.toFixed(2)}-${b.toFixed(2)} s`).join(', ')}: a dropout unless you meant it; if you did, list it in --silences`);
    for (const [p0, p1] of planned) if (!sil.some(([a, b]) => b > p0 && a < p1)) warns.push(`planned silence ${p0}-${p1} s is not silent (above ${floor} dBFS): the stop-down before the key sound is missing`);
    // loudness step at cuts: median momentary loudness in the second before vs the second after
    if (Mt.length > 20 && cutTimes.length) {
      const med = (a, b) => median(Mv.filter((_, i) => Mt[i] >= a && Mt[i] < b));
      const near = c => planned.some(([p0, p1]) => c >= p0 - 1.2 && c <= p1 + 1.2);
      const steps = cutTimes.filter(c => c > 1 && c < dur - 1 && !near(c)).map(c => ({ c, s: med(c, c + 1) - med(c - 1, c) }));
      const maxStep = num('lu-step', 3), big = steps.filter(x2 => Math.abs(x2.s) > maxStep);
      if (steps.length) notes.push(`loudness step at cuts: max ${Math.max(...steps.map(x2 => Math.abs(x2.s))).toFixed(1)} LU/s over ${steps.length} cuts`);
      if (big.length) warns.push(`loudness jumps more than ${maxStep} LU/s across the cut at ${big.map(x2 => `${ts(x2.c)} (${x2.s > 0 ? '+' : ''}${x2.s.toFixed(1)} LU)`).join(', ')}: the bed changes level with the picture. Ramp it over the transition, or make it a planned stop-down`);
    }
  }
  // onsets: spectral flux of 1024-point frames every 512 samples; salient hits are the onsets that stand out
  const N2 = 1024, H2 = 512, frames = Math.max(0, Math.floor((x.length - N2) / H2)), fluxT = new Float32Array(frames);
  const re = new Float64Array(N2), im = new Float64Array(N2), hann = Float64Array.from({ length: N2 }, (_, i) => 0.5 - 0.5 * Math.cos(2 * Math.PI * i / N2));
  let prev = new Float64Array(N2 / 2);
  for (let f = 0; f < frames; f++) {
    for (let i = 0; i < N2; i++) { re[i] = x[f * H2 + i] * hann[i]; im[i] = 0; }
    fft(re, im); let fl = 0; const cur = new Float64Array(N2 / 2);
    for (let b = 1; b < N2 / 2; b++) { cur[b] = Math.log1p(100 * Math.hypot(re[b], im[b])); const dd = cur[b] - prev[b]; if (dd > 0) fl += dd; }
    fluxT[f] = fl; prev = cur;
  }
  const fr2 = SR / H2, gap = Math.round(0.05 * fr2), on = [];
  for (let f = 1; f < frames - 1; f++) {
    let isMax = true; for (let j = Math.max(0, f - gap); j <= Math.min(frames - 1, f + gap); j++) if (fluxT[j] > fluxT[f]) { isMax = false; break; }
    if (!isMax) continue;
    const loc = []; for (let j = Math.max(0, f - Math.round(fr2 / 2)); j < Math.min(frames, f + Math.round(fr2 / 2)); j++) loc.push(fluxT[j]);
    const lm = mean(loc); if (fluxT[f] > lm * 1.5 && fluxT[f] > 1) on.push(f);
  }
  if (on.length) {
    const str = on.map(f => fluxT[f]), mu = mean(str), sd2 = Math.sqrt(mean(str.map(q => (q - mu) ** 2)));
    // salient: an onset clearly stronger than the film's typical onset, at most one per 150 ms
    const sal = []; for (const f of on) if (fluxT[f] >= mu + 0.75 * sd2 && (!sal.length || (f - sal[sal.length - 1]) / fr2 >= 0.15)) sal.push(f);
    const len = Math.max(1, dur - first / 100), [h0, h1] = String(A.hits && A.hits !== true ? A.hits : '1.2-1.7').split('-').map(Number), rate = sal.length / len;
    notes.push(`onsets ${(on.length / len).toFixed(1)}/s, salient hits ${rate.toFixed(2)}/s (target ${h0}-${h1}/s, an estimate): ${sal.slice(0, 12).map(f => (f * H2 / SR).toFixed(2)).join(' ')}${sal.length > 12 ? ' ...' : ''}`);
    if (rate < h0 * 0.67) warns.push(`about ${rate.toFixed(2)} salient hits/s (target ${h0}-${h1}): the sound has few accents; put hits on the reveal, the logo, the key UI action and section changes`);
    else if (rate > h1 * 1.5) warns.push(`about ${rate.toFixed(2)} salient hits/s (target ${h0}-${h1}): too many accents, they stop meaning anything; drop the hits that only double a cut and let the music carry`);
  }
}

// in-place radix-2 FFT
function fft(re, im) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) { let bit = n >> 1; for (; j & bit; bit >>= 1) j ^= bit; j ^= bit; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; } }
  for (let len = 2; len <= n; len <<= 1) {
    const a = -2 * Math.PI / len, wr = Math.cos(a), wi = Math.sin(a);
    for (let i = 0; i < n; i += len) { let cr = 1, ci = 0; for (let j = 0; j < len / 2; j++) { const ur = re[i + j], ui = im[i + j], k = i + j + len / 2, vr = re[k] * cr - im[k] * ci, vi = re[k] * ci + im[k] * cr; re[i + j] = ur + vr; im[i + j] = ui + vi; re[k] = ur - vr; im[k] = ui - vi; const t2 = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = t2; } }
  }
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
