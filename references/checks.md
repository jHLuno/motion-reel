# Checks: what qc.mjs and render.mjs measure, and how to fix each failure

Run after every render: `node "$SKILL/scripts/qc.mjs" out/<name>-<fmt>.mp4 --expect=<s> [flags]`. A FAIL sets exit
code 1; a WARN is a judgement call: fix it or say in `CRITIQUE.md` why the film breaks the rule on purpose. Every
threshold below is a flag with the default shown. qc reads the encoded MP4, so it judges what ships.

## Inputs qc can use

| Input | Where it comes from | What it enables |
|---|---|---|
| `<mp4>.texts.json` (or `--texts=path`, or `texts.json` beside the MP4) | `render.mjs --video` writes it when `scene.js` calls `texts()`; `render.mjs --texts` writes `texts.json` | read time, safe area |
| `--holds=a-b,...` | intended still stretches from `SPEC.md` | skips dead-stretch and frozen-tail warnings there |
| `--silences=a-b,...` | planned stop-downs from `SPEC.md` | silences there pass; listed ones that are not silent warn |
| `--pops-ok=t,...` | intended flash frames | skips pop/jump findings within 1.5 frames of t |
| `--step=2` (or 3) | animation on twos/threes (stop-motion, drawn line) | samples one frame per pose, so designed pose changes stop reading as jumps, 0.08 s shots and look-alike cuts |
| `--genre=launch` | the brief | turns on the launch colour-share limit and sets the end-title rule (default: `VIDEO.genre` from texts.json) |

Declare on-screen text in `scene.js` so qc can check it:

```js
texts((t, L) => t >= T.claim && t < T.proof
  ? [{ text: 'Ships in one click', kind: 'caption', x, y, w, h }]   // box as drawn, in frame px
  : []);
```
`kind` is `title` (headline, CTA, end card), `caption` (a line to read), `label` (UI text, a flash word in kinetic
type, a small tag), `hook` (the word frame 0 shows; only if SPEC names one) or `note` (source line, footnote,
secondary UI: exempt from the size check). Return only text that is readable at t. Give a line that types on an `id` so it counts as one.

## Picture

| Check | Level | Rule (flag = default) | Fix |
|---|---|---|---|
| Duration | FAIL | within 1.5 frames of `--expect` | `VIDEO.duration`, `--range`, audio longer than the picture |
| Format | FAIL | yuv420p, even size, a video stream | render with render.mjs; re-encode `-pix_fmt yuv420p` |
| Frame 0 | FAIL | not one flat colour (sd < 2.5) | open mid-action: frame 0 is the thumbnail |
| Loop seam | FAIL | with `--loop`, last frame ~ first | make the last state equal the first |
| Flashes | FAIL | max 3 full-frame luminance jumps (> 20%) per second | fewer white flashes; dim them (photosensitivity) |
| Hook | WARN | > 1% of the frame changes in the first 0.6 s | start mid-move |
| Dead stretch | WARN | nothing moves for > 1.2 s, outside `--holds` | give a hold life (breathing scale, drifting light) or list it |
| Single-frame pop | FAIL | a frame differs from both neighbours (frame difference >= `--pop-ratio=3` x the median of the 3 frames either side and >= `--pop-min=1` level, both in and out) while its neighbours match | a stray draw, an off-by-one shot test (`t < T.x` vs `<=`), an image not decoded yet. `render.mjs --strip` around it; `--pops-ok` if it is a designed flash frame |
| One-frame jump | WARN | the same spike once, and the change stays (not a hard cut) | something appears or teleports in one frame. Fine on a beat by design; otherwise a spring, a mask or a morph |

Hard cuts are detected, not read from `shot()`: a cut is a one-frame change where at least half of the frame's
16 px cells (at 128 px wide) change by more than 3 levels, at least twice its neighbours, and it stays. A morph or
dissolve is not a hard cut, so a film built from continuous transitions reports few shots.

## Text (needs texts.json)

| Check | Level | Rule | Fix |
|---|---|---|---|
| Caption read time | FAIL | on screen >= max(`--caption-min=1.8`, letters / `--letters-per-s=15` + `--read-pad=1.5`) s; a 40-letter line needs 4.2 s | hold it longer, cut words, split it across two beats |
| Title hold | WARN | a title mid-film >= `--title-min=4` s | extend the hold; a flash word in kinetic type is a `label` |
| End title | FAIL / WARN | the title that arrives last and stays to the end: `--genre` (or `VIDEO.genre`) launch, ad, brand: missing or under 4 s = FAIL; other films: under 4 s (2.5 s if the film is <= 15 s) = WARN; music films and loops: not checked | reserve the end card's time in SPEC; don't steal it at the end |
| Hook word | FAIL | only when `texts()` declares kind `hook`: it is on screen at t = 0 and its box is >= `--hook-min=0.06` of the frame height. No hook declared = a note, not a failure | start the film with the word already set; or declare none and let the jury judge the thumbnail |
| Text size | FAIL / WARN | box height >= `--text-min=0.025` of the frame height (27 px at 1080): title, caption, hook FAIL; label WARN; `note` exempt | set it bigger or push the camera in; source lines, footnotes and secondary UI are kind `note` |
| Cut off | FAIL | a box crosses the frame edge while declared readable | lay out against `L`, check every format |
| Safe area | WARN | a box sticks out of `L.safe` by more than 2 px | platform UI covers the edges (9:16: top 12%, bottom 20%); move it inside `L.safe` |

Labels have no read time; they are still checked against the frame and the safe area.

## Pacing (from the detected cuts)

| Check | Level | Rule | Fix |
|---|---|---|---|
| Shot stats | note | mean, median and min shot length | compare with the bar's rhythm in `TECHNIQUES.md` |
| Short shot | WARN | an inner shot under `--min-shot=0.3` s | hold it, or make it part of a transition (a 1-2 frame in-between frame shows up here) |
| Look-alike cut | WARN | mid frames of adjacent shots differ by < `--alike=6` levels as 8 px thumbnails (same layout) | change scale by 1.5x or more, position or colour across the cut, or don't cut |
| Two stills in a row | WARN | adjacent shots over 0.5 s that both barely move | give one of them movement |
| Frozen tail | WARN | the last > `--frozen-max=0.5` s are one identical frame, outside `--holds` | the scene ended early or the audio runs long: keep something alive or trim |
| Ending speeds up | WARN | more cuts in the last 20% (min 2 s) than 1.5x the average rate, or a last shot under max(1 s, 0.8 x median), or the last second moving 1.5x the average; off with `--loop` | end on a hold that lands: end card or last line >= 1.5 s, motion settling |

## Colour

Colour share = fraction of pixels with HSV saturation >= 0.25 and value >= 0.15, sampled 5 times a second at 96 px
wide, reported per shot and overall. Launch films that ship well sit near 18%: one accent on a neutral ground.

| Check | Level | Rule | Fix |
|---|---|---|---|
| Launch share | WARN | with `--genre=launch`, overall > `--color-max=0.25` | neutral backgrounds, one accent, colour only where the eye should go |
| Shot jump | WARN | share changes by > `--color-jump=0.35` between adjacent shots | carry a colour across the cut unless the jump is the point |

Dark tinted backgrounds (navy, aubergine) count as saturated: if one dominates the share, it is the background.

## Sound

| Check | Level | Rule | Fix |
|---|---|---|---|
| No audio | WARN | an audio stream exists | `synth.mjs` or `VIDEO.audio` |
| Silent track | FAIL | something above `--silence-db=-45` dBFS | the mix is empty |
| Loudness | WARN | integrated -16..-12 LUFS | `synth.mjs` normalises to -14; supplied track: `loudnorm=I=-14:TP=-1.5` |
| True peak | WARN | <= `--tp-max=-1` dBTP | lower the hits, re-run loudnorm with TP=-1.5 |
| First sound | WARN | first 50 ms window above the floor by `--first-sound=0.5` s (pro median 0.13 s) | music or a hit on frame 0 |
| Silences | WARN | a stretch below `--silence-db=-45` for `--silence-min=0.15` s+ that is not in `--silences` | a dropout: fill it, or list it if it is a planned stop-down |
| Planned silence missing | WARN | a `--silences` range with no silence in it | mute the bed before the key sound (riser, 0.1-0.5 s silence, impact) |
| Loudness step at cuts | WARN | median momentary loudness (ebur128, 400 ms) in the second after a cut minus the second before, > `--lu-step=3` LU/s; skips cuts within 1 s of the ends or 1.2 s of a planned silence | ramp the bed across the transition; sudden level changes read as an edit mistake |
| Salient hits | WARN | spectral-flux onsets that stand out (>= mean + 0.75 sd of onset strength, >= 150 ms apart) per second, against `--hits=1.2-1.7`; warns under 0.67x the low end or over 1.5x the high end | too few: accents on the reveal, logo, key UI action, section changes. Too many: drop hits that only double a cut |

The onset numbers are estimates from the mix: use them to spot a film with no accents or a film that hits on
everything, then listen. All onsets per second (pro launch films: about 5.7) are printed as a note.

## Cue alignment (synth.mjs)

Each cue's sound is placed by its measured shape, pack samples and `file:` cues included: hits, clicks, pops and
other short sounds put their attack (first strong rise of a peak envelope) on the cue; whoosh, swoosh and swipe put
their loudest 30 ms on it; a riser ends on it. Everything sounds `--lead=0.008` s early (sound may lead the picture
by up to a frame, never lag). `align: 'onset'|'peak'|'end'|'start'` on a cue overrides; `--align-log` prints where
each one was anchored. If a sample has a long lead-in (an impact with a pre-whoosh), check its anchor in the log.

## render.mjs checks and tools

| Command | What it tells you |
|---|---|
| `--verify` | frames rendered twice, out of order, in two tabs, match (tolerates sub-visible GPU raster noise). Fails on state between frames, `Math.random()`, wall-clock time |
| `--probe=1.2,3.4 --expr="..."` / `--probe=2:2.5` | the value of a page expression at each time (`t` in scope), one JSON line each: check positions, speeds and sizes as numbers before looking at frames |
| `--texts` | writes `texts.json` from `texts()` |

### Adaptive motion blur

`VIDEO.motionBlur` unset or `'auto'` (or `--blur=auto`): a quarter-size pass renders every frame once and measures
how far things move between frames (block matching over a 3-level pyramid; a speed counts when at least two blocks
agree). Each frame then gets ceil(px per frame x shutter / `--blur-px=3`) sub-frames, 1 to `--blur-max=48`, so
neighbouring samples sit at most 3 px apart: still frames cost one screenshot, whips get up to 48. Sub-frames never
cross a `shot()` time, so a cut stays sharp. The sub-frames are summed exactly, averaged in floating point,
TPDF-dithered and quantised once: no stepped copies on fast edges and no contour rings in soft gradients. A number
(`motionBlur: 4`) still gives a fixed count per frame through the same averaging; `--blur=1` turns blur off for
drafts.

Known limits: shapes with repeated parts (letter stems, stripes) that scale or rotate can be over-measured on a few
frames, which only costs time. The render prints the sub-frame histogram; frames are cached as PNG under
`out/frames-<format>/` and resume after an interruption.
