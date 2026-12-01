---
id: style-screencast
kind: example
title: "The motion-reel live player filmed as a living screencast: scrub, 16x9 -> 9x16, render, the finished frame"
genre: ui-film
tags: [living-screencast, screen-recording, product-ui, cursor, auto-zoom-camera, press-states, spotlight, typing, terminal, native-controls, light-ui, put-away, real-product]
format: 16x9 1920x1080 60fps
length: 14.0
bpm: 110.59
shots: 6
mean_shot: 2.33
scores: {hook: 6, idea: 8, reference: 8, composition: 7, type: 6, motion: 7, rhythm: 7, transitions: 7, sound: 6, finish: 7}
made_against: twoclipping-uimorph
---

# style-screencast (made with this skill; style recipe, below the 8+ bar)

The skill's own live player (engine.js `player()`) rebuilt from its code and a headless-Chrome screenshot, inside a
light Chrome window on a mist desktop; then Terminal running `render.mjs`. Helpers: `engine/lib/styles/screencast.js`
(`window.STYLES.screencast`). Needs `beats.js` (Colorful Cat - Tokiha-iro @ 19.62 s) and `assets/Geist-*.otf` from the
film folder to run.

## Showpieces to borrow from scene.js (search for these)
| Craft | What it shows | How |
|---|---|---|
| Auto-zoom camera | follows the cursor 0.16 s late, 5 % push on every click, region moves | `camAt()` -> `SC.camera` with `CAM_KEYS`, `FOLLOW`, wider `bounds` |
| Drag scrub | range thumb moves 1:1 with the cursor, the page's timecode follows | `scrubV()`, `innerT()` |
| Native select + popup | checked item over the select, hover follows the cursor, real reload blank | `SC.native.select/menu`, `T.reload` |
| Recompose | same inner scene laid out by `Layout(W, H)` in 16x9 and 9x16 | `inner()` |
| Terminal typing | seeded per-key timing, block caret, real render.mjs output lines | `terminal()`, `SC.typing`, `SC.caret` |
| Output becomes the frame | the output path's rect springs into the finished 9:16 frame; windows put away | result block in `scene()` |
