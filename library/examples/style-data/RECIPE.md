# Recipe: data story (light) — style id `data`

**data story, light** (metrics, results, public data with one clear story; social 1:1 or 4:5, 10-15 s)
Use when the number is the news: growth, a record, a before/after. Not for brand mood or product UI tours.

- Ground a cool light grey (#E9EBEE, L* ~93, chroma < 3), never cream. Ink #111317, gridlines #C6CAD1 at
  0.11 u (1.5 px at 1440), labels #6A707A. **One accent = the data** (#2B39F0): the line, its head, its 10 % area,
  the hero number, the "now" units. Saturated pixels <= 5 % of the frame until the comparison (qc: 2 %).
- One grotesk with fixed-cell figures (Geist 400/600/700/900 from the pack). Hero number 11-13 u Black, tracking
  -3 %; headline 3.4 u Bold; axis labels 1.9 u Regular; small print 1.55 u. Every number goes through
  `FX.drawTabular` (no digit ever shifts its neighbours).
- Draw order is meaning: gridlines and baseline draw on first (0.7 s spring, 35 ms stagger, bottom first), then
  the data, then the value, then the annotation. An annotation arrives >= 0.4 s after the value it explains.
- One chart type per film. Line: draws along its length at a speed set by monotone keys (`D.along`), so it never
  overshoots a real point; the head is a solid dot (0.78 u) with a 0.32 u ground ring, pulsing 20 % on beats. No glow.
  Bars (alternative): grow on springs (0.5 s, bounce 0.08), 40-60 ms apart.
- The live label shows the last real data point passed (year + value), never an interpolation. Counting between
  points is allowed only on the hero number, which has no year attached.
- Signature: the scale gives up. Gridlines sit at fixed values; the y max springs in log space (0.55 s), so the old
  max slides to the floor and is marked in ink ("the old top: 250 GW") for ~2 s. Then, on the music's lift, the
  head's label lifts off (heavy spring, 2.4 u -> 13 u) and becomes the hero number; it scrambles its digits and
  locks on the next downbeat (step 0.07 s) with a 3 % hit pulse.
- Camera = the chart's box, an `M.track` of rects (never a canvas scale): open 1.6x tight on the first point and
  pull out over 1.7 s; push 14 % into the slow part; back out 0.35 s before the lift; reframe up (base) to make
  room for the comparison.
- Comparison unit closes the film: 1 square = a round real quantity; empty slots draw first (6 ms stagger), then
  the squares pop (snappy, 15-18 ms) past vs now in ink vs data colour, with a `<`/`>` glyph on the last square.
- Small print on the whole film: source, year of the dataset, unit, scope.
- Sound: forward, building track at 100-125 BPM (`--energy=mid`, `--lift` at the vertical moment); a dry tick per
  data year crossed (louder in the fast part), a thud on the rescale, a hit on the lock, a chime when the units land.
- Banned: glow on the line head, 3D charts, pie charts, dual axes, smoothed curves that overshoot points, a second
  accent, gradients/shadows, invented or interpolated values presented as data, crossfades between shots.

## Helpers (`engine/lib/styles/data.js`, `window.STYLES.data`)
- `fmt(v, {dec, sep})`: thousands separators, fixed decimals, real minus sign.
- `along(t, keys)`: monotone-cubic progress through `[[t, v]]` (continuous speed, no overshoot); the data index the line has reached.
- `crossings(keys, {from, to, step})`: times along() passes each whole value (one sound cue per data year).
- `domain(t, keys)`: axis max that rescales on springs in log space.
- `frame(t, keys)`: the chart box as an `M.track` of rects: the camera.
- `scales(box, {x0, x1, ymax})`: data -> px.
- `levelOf(v, steps)`: the largest 1-2-5 step dividing v (decides which gridlines stay at a given density).
- `axes(c, t, {...})`: fixed-value gridlines that slide on rescale, density by spacing, draw-on, labels, ink "old top" mark, year ticks.
- `line(c, pts, {upto, area, base})`: polyline drawn along its length to a fractional index, with area; returns the head.
- `head(c, {...})`: solid dot with a ground ring.
- `liveLabel(c, {...})`: value + year chip riding the head, clamped into bounds; `measure: true` returns its rect only.
- `countLock(t, {value, text, lock, step})`: count with the live value, then scramble-lock so the last digit lands on `lock`.
- `bigNumber(c, str, x, y, {...})`: hero number in fixed cells with a smaller unit and a hit pulse.
- `callout(c, t, {...})`: anchor dot, leader anchor -> elbow -> end, label wipes in after; retracts at t1.
- `wipeText(c, str, x, y, {p, ...})`: one line revealed by a left-to-right mask with a small rise (p back to 0 wipes it out).
- `bars(c, t, {...})`: the bar mode, springs with 40-60 ms stagger.
- `units(c, t, {...})`: comparison squares filling in reading order over empty slots.
- `source(c, {...})`: the footnote line.

## Pitfalls
| Symptom | Cause | Fix |
|---|---|---|
| Every gridline (50, 100, ... 2,500) visible after the rescale | `levelOf` counted steps larger than v (v/s near 0 passes the integer test) | require v/s >= 1 (fixed in data.js) |
| The live label stayed on screen after the lift as a frozen "1,424 GW" | measuring the label by drawing at alpha 0, but liveLabel sets its own globalAlpha | `liveLabel({measure: true})` returns the rect without drawing |
| `--verify` failed at 2/50 frames (max diff 190) | Geist weights not loaded until first use, so a worker's first frame used the fallback | `window.preload` awaits `document.fonts.load` for every weight |
| Frame 0 said "2010: 44 GW" | the label showed the interpolated value between 2010 and 2011 | label shows the last real point passed; only the hero number counts between points |
| Half-faded label levels (400, 600, 1,400...) flash during the rescale | label alpha followed line alpha | labels only for levels with alpha >= 0.55; lines keep the smooth fade |
| Top gridline ran through the headline during the push-in | the pushed box extends above the plot area | clip axes + line to below the headline; `axes({maxX})` keeps the mark label in frame |
| qc "dead stretch" on the slow part | a crawl is slow by design | camera push 14 %, head pulse on beats, a year tick per crossing; list it under `--holds` if still flagged |
| qc salient hits ~0.9/s under a full track | ticks sit under the music's own transients | accept for a data film (accents: rescale, lock, units); raise tick vol to ~0.6 if the track is sparse |
