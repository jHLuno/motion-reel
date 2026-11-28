---
id: twoclipping-uimorph
kind: reference
title: One-shape UI morph loop
genre: ui-film
tags: [ui-morph, one-shape, loop, cursor, product-ui, black-white, soft-shadow, camera-zoom, rolling-numbers, motion-blur, springs]
format: 1x1 1440x1440 60fps
length: 14.0
bpm: 120
shots: 10
mean_shot: 1.4
bar: {hook: 8, idea: 8, reference: 10, composition: 9, type: 9, motion: 9, rhythm: 9, transitions: 9, sound: 8, finish: 9}
source: https://x.com/twoclipping/status/2103273003555402193
views: 1.2M
---

# UI morph loop (@twoclipping)

The author's open prompt template is `prompt.md` (inputs / direction / structure / build / gotchas): use it as the
brief skeleton for any UI film. Breakdown: `rhythm.md`, `timeline.md`, `sound.md` (rea-video + Gemini 3.8 Flash).
Contact sheet: `sheet.jpg`.

## Numbers
14 s loop, 120 BPM, one shape never cut; 10 detected "shots" are morph states. Transitions are morphs of 0.03-0.3 s
and one 1.0 s slide; an action on every beat.
Path: button -> loader -> check -> island -> music player -> scrub -> volume slider (stretch past max) -> toggle ->
tabs -> chart with tooltip -> Cmd-K -> type to filter -> toast -> button.

## Techniques
| Technique | How to build it in this engine |
|---|---|
| One shape, never cut | one rounded rect; x, y, w, h, r, colour each a `M.loopTrack` keyed per state; content clipped inside and laid out against the current box |
| Camera fills the frame with each state | zoom is its own track on a heavier spring than the shape |
| Soft real shadows | two canvas shadow passes (ambient + contact); multiply shadowBlur by the camera zoom |
| Content swap with a short blur | exit (blur + alpha + y) before enter, inside the morph's spring |
| Rolling numbers | each digit a 0-9 strip clipped to its slot, position a spring; motion blur smears the roll |
| Two-spring edges | indicator leading edge on `snappy`, trailing edge slower: it stretches |
| Direct manipulation drags | while held, value = f(cursor); on release spring back from where it was |
| Cursor as actor | arrives 2-3 frames before a click; press squash 0.96 for 3 frames; change starts on release |
| Loop | last frame = first frame including cursor speed; `M.loopTrack`, `synth.mjs --loop`, `qc.mjs --loop` |
| Motion blur | 4 sub-frames, shutter 0.5 |

## Look
Warm light-gray canvas, black and white components, one UI font (Geist), the only colour a gradient album cover.
Banned by the author: bouncy easing, particles, glows, gradients on UI chrome, mismatched icon strokes, dead time.

## Don't copy
Its state list, its copy ("Generate", "motion study 02", "Every frame is code"), its album cover.
