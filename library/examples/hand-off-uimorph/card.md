---
id: hand-off-uimorph
kind: example
title: Hand-off: one shape carries a file through its day (UI morph loop)
genre: ui-film
tags: [ui-morph, one-shape, loop, cursor, product-ui, black-white, accent, soft-shadow, camera-zoom, rolling-numbers, date-picker, drag, motion-blur]
format: 1x1 1440x1440 60fps
length: 14.0
bpm: 120
shots: 10
mean_shot: 1.4
scores: {hook: 8, idea: 8, reference: 9, composition: 8, type: 8, motion: 8, rhythm: 8, transitions: 8, sound: 7, finish: 8}
made_against: twoclipping-uimorph
---

# Hand-off (made with this skill)

Brief: `twoclipping-uimorph`'s prompt template with new states. Upload -> progress ring -> check -> notification
stack -> date picker (drag 7-11 Dec) -> stepper -> tabs -> bar chart -> Cmd-K -> toast -> Upload. One accent,
ultramarine #3A2BFF. Files: `BRIEF.md`, `style_guide.md`, `SPEC.md`, `scene.js` (499 lines), `video.js`,
`index.html` (SF Pro Display via local() fonts), `sheet.jpg`.

## Code to borrow from scene.js
| Piece | How |
|---|---|
| The shape | one rounded rect; geometry and colour each a track keyed per state; content clipped to it |
| Camera | zoom track per state on a heavier spring, shape ~60% of frame |
| Shadows | ambient + contact passes, blur multiplied by the camera zoom |
| Rolling digits | per-digit 0-9 strip clipped to its slot, spring position (the first version broke digits: clip per slot) |
| Date range drag | right edge = cursor while held, springs to the cell on release |
| Two-spring tab indicator | leading edge snappy, trailing slower |
| Loop | the film predates `M.loopTrack`: it copies each track's last 2.5 s to before 0 by hand; new films use `M.loopTrack` |

## Lessons from making it
- synth.mjs faded the end and broke the audio loop (now `--loop`).
- Canvas shadowBlur/filter ignore the camera scale; fonts must be declared and awaited.
- White-to-white morphs don't count as cuts for rea-video; compare key-frame counts instead.
