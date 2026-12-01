---
id: style-blocks
kind: example
title: "LATE SET: a night jazz festival promo as eight colour-block posters"
genre: brand-mood
tags: [colour-block, poster, swiss, constructivist, bauhaus, modular-grid, block-wipe, palette-rotation, relay-shape, rotated-text-band, festival, event, music, jazz]
format: 16x9 1920x1080 60fps
length: 15.0
bpm: 117
shots: 8
mean_shot: 1.88
scores: {hook: 7, idea: 8, reference: 8, composition: 8, type: 8, motion: 8, rhythm: 8, transitions: 8, sound: 6, finish: 8}
made_against: seven-pulls
---

# LATE SET (made with this skill, style `blocks`)

Style recipe film for the colour-block poster look. Eight posters on one 12 x 8 grid (title, dates, headliner
lead, three acts, venue, end card); each enters as a block wipe whose plane is its own ground. One red circle is a
single `M.track` through all of them (disc, half, record, sun on water, end dot). Palette rotates roles on beats.
Helpers: `engine/lib/styles/blocks.js` (`STYLES.blocks`). Files: `scene.js`, `video.js`, `index.html`,
`style_guide.md`, `sheet.jpg`. Needs `beats.js` (beats.mjs on the track) and Alumni Sans 900/700 in `assets/`.
Music: Uptown Funk, The Cannonball Band sax cover (fetched), window 39-54 s, 116.8 BPM.

## Showpieces to borrow from scene.js (search for these)
| Craft | What it shows | How |
|---|---|---|
| Block wipe as ground | the next poster arrives inside the plane that covers the old one | `POSTERS` list + `BL.blockWipe` with `drawOut`/`drawIn`; modes grow, swing, wipe+edge, split |
| Relay across wipes | the circle is two colours while the wipe edge crosses it | `relayState` is one `M.track`; each poster draws it in its own colour inside its clip |
| Palette rotation | the whole poster swaps colour roles on two beats | `BL.rotate([cobalt, red, yellow], BL.swaps(t, T.swaps))`; swap times also marked `shot()` |
| Bar becomes the ground | P1's ink bar widens to the full frame for the dates | `mode: 'grow', fromRect: barRect(...)` |
| Fan halves | three nights as three half-circles opening | `BL.arc` with `span` springing 0 -> PI |
| Crossing bands | constructivist X of two rotated scrolling text bands | `BL.band` at -0.24 and +0.16 rad |
| Sun on water | circle sliced by ground-coloured stripes | `BL.stripes` over `BL.arc` in the ground colour |
| Record | ink disc with a spinning half-label | `relay(..., {record: true})` |

## Lessons from making it
- Motion blur averaged two palettes into one blended frame at each colour swap: mark swaps with `shot()`.
- A circle <-> half `span` tween passes through a pie; fans need `snappy` or a sliver lingers into the hold.
- Tight tracking only at display size; at 60-100 px it closes the counters.
