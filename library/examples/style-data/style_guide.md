# Style guide: data (data story: the numbers are the hero)

Named style: **data story** (styles.md), light-neutral variant.

## Palette
| Token | Hex | Use |
|---|---|---|
| ground | #E9EBEE | the whole frame; a cool light grey, never cream |
| ink | #111317 | type, axis baseline, the comparison's "past" squares |
| grid | #C6CAD1 | gridlines (1.5 px at 1440), tick marks |
| mute | #6A707A | axis labels, small print, secondary type |
| data | #2B39F0 | THE DATA: the line, its head, its area (10 %), the hero number, the "now" squares. Nothing else |
| card | #F7F8FA | the live label's chip behind the value |

Rule: only data is accent-coloured. If a word or a decoration is blue, it is wrong.

## Type
- Geist (pack): Black for the hero number, Bold for headings and the live label, Regular for axes and small print.
- Numbers always in fixed cells (FX.drawTabular): counting digits never move the line.
- Hero number: 13-15 u, tracking -3 %. Headline: 3.4 u Bold, tracking -1 %. Axis labels: 2.0 u Regular, mute.
  Small print: 1.6 u Regular, mute. Sentence case everywhere; uppercase only in the eyebrow (1.6 u, +8 % tracking).

## Texture
Flat surfaces, no shadows, no gradients. Grain at encode 0.02. A 1 px ink baseline; gridlines lighter than labels.

## Motion
- Draw order is meaning: gridlines and axis first (they draw on left to right, 30 ms stagger), then data, then the
  value, then the annotation. An annotation never arrives with its value: >= 0.4 s later.
- The line draws along its length at a speed that follows the data (monotone keyframed index, no springs on the
  path itself, so it never overshoots a data point). The head is a solid dot with a 1 px ground ring.
- Axis rescale: the y max springs in log space (`base` 0.55 s); gridlines are fixed values that slide, so the old
  max visibly squeezes to the floor. Labels too dense fade out by spacing.
- Count-up: the number follows the head; the last 0.5 s scrambles and locks digit by digit on a downbeat (step 0.07).
- Camera reframe: the chart box is an `M.track` of rects (`base`), never a canvas scale (type stays crisp).
- Comparison squares pop on snappy springs, 18 ms apart (49-51 of them; 40-60 ms is for bars and words).

## Never
shockwave rings, particle bursts, RGB split, camera shake, lens flares, neon glows, glow on the line head, grid
floors, bouncy easing on type or lines, crossfades between shots, blur-ins, glossy spheres, cinematic corridors,
hyperspace tunnels, generic SaaS illustration, cyberpunk, AI gradients, centred text on a gradient, everything
fading in, 3D charts, pie charts, a second accent colour, dual axes, smoothed lines that overshoot real points,
invented numbers.
