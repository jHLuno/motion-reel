---
id: style-studio3d
kind: example
title: "RISTO A-23: a scuffed digital watch lit like a flagship (photoreal Blender product hero)"
genre: product-launch
tags: [3d, blender, eevee, product-hero, watch, light-sweep, macro, rack-focus, explode, backlight, colourway, callouts, projected-points, dark-studio]
format: 9x16 1080x1920 30fps
length: 14.0
bpm: 112.8
shots: 5
mean_shot: 2.8
scores: {hook: 7, idea: 7, reference: 8, composition: 7, type: 7, motion: 7, rhythm: 7, transitions: 6, sound: 6, finish: 7}
made_against: raycast-new
---

# style-studio3d (made with this skill; style recipe, below the 8+ bar)

A CC0 Poly Haven digital watch (digital_wrist_watch, Adrian C) baked in Blender 5.3 EEVEE by
`scripts/blender/studio_shots.py` from `shots.json` (5 shots, 427 frames, 17.9 min at 1080x1920, 16 samples), then
composited with `engine/lib/styles/studio3d.js` (`STYLES.studio3d`). To run: the film folder needs `assets/model/`,
`blender/<shot>/` (frames + points.js), `beats.js` and the Grotesk / Disket fonts in `assets/`.

## Showpieces to borrow
| Craft | What it shows | How |
|---|---|---|
| Dark open + sweep on the drop | reveal by light, not by fade | shot `reveal`: `light_gain` key 0.08, `sweep` 1.0-3.0 s centred on beat 4 |
| Callout pinned to a 3D point | spec line glued to a moving link | `points` in the shot -> points.js -> `S3.point` + `S3.callout` |
| Backlight snap | state change on a downbeat | `explode.back` and `glow` step on the same time; `S3.bloom` at the LCD point |
| Colourway swap | one model, three metals | spec `colourways` (luminance x tint on the metallic mask), shot `colourway` keys on beats; `S3.swatches` |
| Name lit by the sweep | type lit by the same light as the product | `S3.sweepBand` -> `S3.lockup({band})` |
