# Recipe: colour-block poster (`blocks`)

## styles.md entry

**colour-block poster** (`blocks`: Swiss / constructivist / Bauhaus graphic motion; festivals, events, culture
promos, music, brand moods with a list of facts; see example `style-blocks`)
- When: the film is a set of facts (name, dates, acts, place, CTA) that must read as posters; loud, flat, graphic.
  Not for product UI or anything that needs depth, light or photos.
- Palette: 3 flat colours + ink (#111) + off-white paper (#EEE7D7); example red #E2231A, cobalt #1D3FA8, yellow
  #F5C11B. At most 3 of the colours in one frame (usually ground + one shape colour + ink/paper). Saturated pixels
  45-80 % per poster is normal. Colours rotate roles on swap beats as hard cuts (`BL.rotate` + `BL.swaps`), max 2
  swaps a bar; never a blend.
- Grid: 12 x 8 modular grid from `L.safe`, gutter 1.2 u (`BL.grid`). Every left edge, baseline and shape size is a
  grid line or a whole span; shapes may bleed off the frame edge, type never.
- Type: one condensed grotesk family (Alumni Sans 900/700), uppercase. Display 20-45 % of frame height, tracking
  -0.02 em only above 200 px; small type +0.01..+0.04 em. Display lines rise out of a mask from their baseline in
  0.5 s (spring, no bounce), 40-60 ms apart.
- Shapes: circle, half-circle, bar, right triangle, stripes. One relay shape (here the circle) is a single
  `M.track` across all posters: it changes size, place, span (circle <-> half) and colour, never disappears.
- Motion: planes cover in 0.2-0.3 s (`cover` preset 0.42 s / bounce 0.1, clamped); shapes on `base`/`snappy`;
  type `{duration 0.5, bounce 0}`. Every settled poster keeps life with a 1.2 % circle pulse on the beat and
  scrolling text bands.
- Signature transition: the block wipe: a plane crosses the frame and is the next poster's ground; the next poster
  draws inside the plane's clip, so the relay shape is two colours while the edge crosses it. Variants: edge wipe
  with an ink leading bar, a quadrant swinging round a frame corner, a split from two sides, a bar of the last
  poster growing to the full frame. A different variant on each cut.
- Rhythm: one poster per 2-4 beats at 110-135 BPM, all cuts on measured beats; headliner/hero on the first lift.
- Sound: real brass/funk track; a hit on each wipe, ticks on colour swaps, pops on shapes, 1.2-1.7 accents/s.
- Banned here: gradients, shadows, glow, blur, opacity fades on shapes or type, rounded corners, outlines on
  shapes, a 4th colour in a frame, type off the grid, crossfades. Grain only at encode, <= 0.015.

## Helpers (`engine/lib/styles/blocks.js`, `window.STYLES.blocks`)
- `grid(L, {cols, rows, gutter, box})`: modular grid; `x/y` line positions, `xe/ye` span ends, `rect(c, r, cs, rs)`.
- `gridLines(c, g, {p, color, w, cols, rows, L})`: the grid as hairlines growing in (a "being set" reveal, <= 0.6 s).
- `cover(t, t0, preset)`: clamped spring progress for a covering plane.
- `plane(c, p, {rect, color, from, mode})`: a flat rect wiped or slid in from an edge.
- `blockWipe(c, t, {at, mode, from, corner, dir, fromRect, color, edge, drawOut, drawIn, L})`: the signature
  transition; modes `wipe`, `swing`, `split`, `grow`.
- `arc(c, {x, y, r, span, rot, color})`: circle / half / quarter; spring `span` to morph circle <-> half.
- `bar(c, {x, y, w, h, p, from, color})`: a bar extending from one end.
- `tri(c, {x, y, w, h, corner, p, color})`: right triangle growing from its right-angle corner.
- `stripes(c, {x, y, w, h, n, gap, color, p, from})`: alternating bars (sun-on-water slicing over a circle).
- `fitType(L, text, {family, weight, track, w, max})`: px size that fits a width with tracking.
- `text(c, str, {x, y, size, family, weight, color, track, p, align, mask, rise, capH})`: one masked line rising.
- `lines(c, t, rows, {at, stagger, preset, ...})`: several lines on staggered springs.
- `band(c, t, {x, y, len, h, angle, color, ink, text, size, speed, p, sep})`: rotated strip with scrolling text.
- `swaps(t, times)` / `rotate(list, k)`: hard palette rotation on the beat.
- `breathe(G, t, amt, tau)`: beat pulse multiplier for settled shapes.

## Pitfalls
| Symptom | Cause | Fix |
|---|---|---|
| A hairline crack in a circle at the end of a half -> circle morph | the span springs to just under 2PI and a 1 px wedge shows | `arc` draws a full circle once span > 2PI - 0.12 |
| Pac-man shape for 2-3 frames between posters | span tween circle <-> half passes through a pie | keep it (it reads as a fan opening) but give fans `snappy`, never `base`, or the last sliver lingers in the hold |
| Small type looks cramped | display tracking (-0.02 em) applied at 60-100 px | tight tracking only above 200 px |
| A swing wipe leaves a sliver of the old poster for ~0.15 s | the quadrant reaches the far corner last on the spring's slow tail | acceptable; for a faster finish use the `wipe` or `split` mode, or a shorter `cover` preset |
| qc "one-frame jump" on a hold | the beat pulse (`G.pulse`) steps the circle radius by 1.2 % on the beat | by design; keep amt <= 1.5 % |
| qc "title held under 4 s" on every name | 3 acts in 4 s at 117 BPM | repeat every name on the end card (held 3+ s) |
| qc salient hits ~0.7/s although every wipe has a hit | the dense brass track masks the samples in the estimator | judged by the spectrum (vertical lines on each wipe); raising SFX with `--track-vol=0.5` made the estimate worse and the true peak clip |
| A 1-frame blend of two palettes at a colour swap (qc: a 0.02 s shot) | motion-blur sub-frames straddle the swap, averaging both palettes | mark every swap time with `shot()`; sub-frames never cross a shot boundary |
| Hard edges look soft on the encoded wipe frames | motion blur (shutter), not a style blur | keep it: it is along the motion and only on moving frames; still frames stay razor-flat |
| No jazz in the pack | the pack is pop/rap heavy | `music.mjs get "upbeat jazz funk instrumental big band"` (a sax-band cover of a pop song, 117 BPM) |
