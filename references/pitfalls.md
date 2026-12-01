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
| Huge MP4, slow blur pass, grain doubled | grain drawn in the page (FX.grain on the whole frame, GL grain) and VIDEO.grain | grain only at encode: VIDEO.grain; GL turns its own off when VIDEO.grain is set |
| A thin band at the frame edge differs between renders (verify fails, max ~17) | a blurred full-frame layer (aurora) leaves its border partly transparent and the GL canvas underneath shows through | lay the base colour under any blurred full-frame layer; FX.aurora does it now |
| Goo blobs stay soft and never merge | `ctx.filter = 'url(#svg-filter)'` is ignored in headless Chrome | threshold the alpha on pixels (FX.goo does it on a half-size buffer, ~3 ms) |
| QC fails "full-frame flashes" on a fast scrub or montage | alternating light and dark chapters 4+ times a second | scrub only same-ground chapters, or slow to under 3 light/dark changes a second |
| A freeze reads as a stall or an error | the picture dims everything, or the accent dims with it | keep one thing (the relay object) in full colour, dim the rest, creep the camera 2-4 %/s |
| A grey blended frame on a hard palette swap; qc reports a 0.02 s shot | motion-blur sub-frames average both palettes; sub-frames only stop at `shot()` boundaries | call `shot(t, name)` at every hard colour swap or cut that is not already a shot |
| ~100 jump / short-shot / look-alike warnings on a stop-motion or drawn-line film | each pose change on twos is a one-frame change by design | `qc.mjs --step=2`; judge motion with `--strip --fps=12` |
| A designed breath in the music never counts as a silence | a dip of the track stays above -45 dBFS | `synth.mjs --duck=a-b:-60` for a real silence, `:-12` for a breath |
| A film folder lacks a newer helper ("scene.js never called scene") | the engine was copied before the helper was added to the skill | copy the file from `$SKILL/engine/lib/styles/` into the film's `lib/styles/` |
