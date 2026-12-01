---
id: style-ink
kind: example
title: Why the sky is blue: a hand-drawn ink explainer on paper (style recipe "ink")
genre: explainer
tags: [explainer, hand-drawn, ink, line-boil, on-twos, draw-on, hatching, watercolour-wash, hand-lettering, paper, page-turn, eraser, zoom-through, science]
format: 16x9 1920x1080 24fps
length: 14.0
bpm: 139.66
shots: 7
mean_shot: 2.0
scores: {hook: 8, idea: 8, reference: 8, composition: 8, type: 8, motion: 8, rhythm: 7, transitions: 8, sound: 7, finish: 8}
made_against: seven-pulls
---

# Why the sky is blue (made with this skill; style recipe `ink`)

Brief: explain Rayleigh scattering in 14 s with drawings that move and four hand-lettered words (sunlight, scatter,
blue, red). A pen draws on paper; sunlight carries a long red and a short blue wave; at one molecule the blue bursts
into arrows over a blooming blue wash while red walks through; noon page fills with blue; a page turn to sunset where
the long path leaves only red. All on twos (12 drawings/s, 24 fps), no motion blur.
Files: `scene.js` (uses `lib/styles/ink.js`, ~250 lines), `video.js`, `index.html` (Caveat Bold from the pack as
assets/Caveat-Bold.ttf, beats.js from the track), `style_guide.md`, `sheet.jpg`.
Music: Domitori Taranofu - Favorite Books (pack, Background), 55.73 s, 139.7 BPM measured, felt 70.

## Showpieces to borrow
| Craft | What it shows | How |
|---|---|---|
| Tapered pressure strokes | every line looks inked | `STYLES.ink.stroke`: filled outline, taper + pressure noise, round head while drawing |
| Line boil on twos | lines alive on holds | `boil` per `key` via FX.boilPts at 12 Hz; time = `twos(t)` |
| Watercolour wash spread | colour blooms from its cause | `wash` with `p` and `from`: memoised layered texture revealed by a ragged wet front |
| Hatching to a shape | shadow sides of sun and molecule, ground | `hatch` with `range` [0.5, 1] |
| Zoom-through match cut | into one molecule of the air | camera x4 on curve (.62,0,.38,1), widths / zoom, molecule seeds shared with the next page |
| Eraser | new topic on clean paper | `erase` with the drawn eraser tool |
| Page turn | noon to sunset | `pageTurn` with both pages rendered by `layer` |
| Hand-lettered word | one word per page | `word` with Caveat Bold, per-letter slanted mask |
