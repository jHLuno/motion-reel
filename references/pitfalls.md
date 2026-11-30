# Pitfalls: symptom -> cause -> fix

Grows after every film: when something costs a render, add a row.

| Symptom | Cause | Fix |
|---|---|---|
| `--verify` fails on a few pixels | GPU raster noise on text/shadows | the check tolerates it; real failures move shapes: look for state between frames, Math.random, Date, an image drawn before decode |
| Stepped copies instead of a smear on fast moves | too few motion-blur sub-frames | `motionBlur: 'auto'` (or 8-12 on whips) |
| Banding in gradients after blur | 8-bit averaging | the float averaging path; add grain/dither |
| Text blurry inside a scaled camera | `will-change` on a scaled element | remove it; scale the canvas layer, not the DOM text |
| Canvas shadow or blur too small when zoomed | shadowBlur and filter ignore the transform | multiply by the camera zoom |
| A CSS 3D element flattens when fading | opacity/filter on a `preserve-3d` element | fade its wrapper |
| Font looks wrong in the render | canvas does not load fonts by itself | `@font-face` + `document.fonts.load` in `window.preload` |
| Russian text renders in a fallback font | the font has no Cyrillic | pick a face with Cyrillic (`assets.mjs find fonts --cyrillic`) |
| A transition flashes too often | invert flash + overlay transition on the same cut | one bright event per cut; `qc.mjs` flash check |
| Late-feeling hits | sample placed by file start, not by its attack/peak | `synth.mjs` peak alignment; sound may lead by 1 frame, never lag 2 |
| Loop stutters | last frame differs or springs restart at 0 | `M.loopTrack`, `synth.mjs --loop`, `qc.mjs --loop` |
| Empty bottom half in 9:16 | layout designed wide | stack vertically, scale the subject up |
| Everything moves at once ("twinning") | same curve and phase for siblings | per-element seeds and phase offsets, stagger |
| Words in a talking-head cut lost | Whisper hides false starts | transcribe wordless segments separately before planning |
