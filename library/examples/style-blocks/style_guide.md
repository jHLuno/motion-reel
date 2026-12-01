# Style guide: LATE SET (style `blocks`, colour-block poster)

## Palette (flat, no gradients, no transparency on shapes)
| Token | Hex | Role |
|---|---|---|
| red | #E2231A | the relay circle; hot accents |
| cobalt | #1D3FA8 | night ground, planes |
| yellow | #F5C11B | light, the stage, flashes of day |
| ink | #111111 | bars, type, rules |
| paper | #EEE7D7 | off-white ground and type |

- Every frame: at most 3 of red / cobalt / yellow plus ink and paper. Usually one ground + one shape colour + ink/paper.
- Palette rotation: on a swap beat the roles rotate (ground -> shape -> accent -> ground) as a hard cut of colour,
  never a blend. Max 2 swaps per bar.
- Saturated pixels can be 50-90 % of a frame (this is a poster style).

## Type
- Alumni Sans (Black 900 for display, Bold 700 for info, Medium 500 for small caps lines). Uppercase only.
- Display: 20-46 % of frame height, tracking -0.02 em, leading 0.82. Info: 3-4 % of frame height, tracking +0.04 em.
- Every text block's left edge and baseline sit on grid lines (12 x 8 modular grid from L.safe, gutter 1.2 u).
- Text bands: rotated 90 deg or -12..-18 deg, bar height 1 row, text scrolls along the band.

## Shapes
- Circle, half-circle, bar, triangle, rectangle plane. Sizes are whole grid spans. Hard edges (no stroke, no shadow).
- A thin ink rule (0.35 u) may draw along a grid line before content lands on it.

## Texture
- Flat. Encode grain 0.012 only (print paper, barely visible). No page grain, no vignette.

## Motion
- Planes slide/wipe in from a frame edge on `snappy`/`base` springs (0.25-0.45 s to cover), always hard-edged.
- Shapes: circles scale from 0 on `base` with a hair of overshoot; bars extend along their length; half-circles
  rotate 180 deg into place; triangles slide on the grid.
- Type: masked rise from its baseline (clip to the line box), 40 ms stagger per word/line, no overshoot.
- Holds: everything settled breathes on the beat (circle +-1.5 % on `G.pulse`), bands keep scrolling.
- Transition: the block wipe: one plane of the outgoing poster grows to full frame and is the next poster's ground.

## Never
shockwave rings, particle bursts, RGB split, camera shake, lens flares, neon glows, grid floors, bouncy easing,
crossfades between shots, blur-ins, glossy spheres, cinematic corridors, hyperspace tunnels, generic SaaS
illustration, cyberpunk, AI gradients as a background, centred text on a gradient, everything fading in.
Style-specific: gradients, drop shadows, glow, blur, opacity fades on shapes or type, rounded corners, outlines on
shapes, a 4th colour in one frame, orange, cream + orange, text that is not on the grid.
