---
id: linear-releases
kind: reference
title: Introducing Linear Releases: issue strands converging into a release, lit dark slabs, typewriter close
genre: brand-launch
tags: [product-promo, studio, feature-launch, saas, data-landscape, bezier-strands, depth-of-field, lit-slabs, slow-camera, monochrome, mono-type, typewriter]
format: 2x1 3840x1920 60fps
length: 30.03
bpm: 110
shots: 7
mean_shot: 4.286
bar: {hook: 8, idea: 9, reference: 10, composition: 10, type: 9, motion: 9, rhythm: 7, transitions: 8, sound: 7, finish: 10}
source: https://www.youtube.com/watch?v=6dIwFoQ0eVg
---

# Introducing Linear Releases (Linear)

Studio feature launch. Breakdown: `rhythm.md`, `timeline.md`, `sound.md`, `packaging.md` (rea-video + Gemini 3.8
Flash). Contact sheet at 2 fps: `sheet.jpg`. Tool corrections: the frame is 2:1 (3840x1920), not 16:9. Shots 1, 2
and 5 are flagged "still image + pan/zoom" but are rendered scenes with a moving camera and depth of field. The
packaging OCR invents labels ("M12%", "PROOUCTION"); the real labels are issue IDs like ENG-9833, MOB-9124, API-3587.

## Numbers
7 shots, mean 4.29 s, 12 cuts/min: a slow film on purpose.
Shot lengths `4.7 4.4 | 2.2 | 4.3 6.2 | 4.6 3.6`: macro on the strands, pull-back to the board, title card, three
boards in perspective, macro again, typewriter, logo.
Transitions: hard cut on the camera move, fade through black 1.35 s into the stacked boards, blur 0.45 s into the
typewriter, fade 0.3 s into the logo.
The lift is the stacked boards (11.3-15.6 s), when one release becomes three; the change curve is almost flat:
the camera moves, nothing cuts.

## Techniques
| Technique | When | How to build it in this engine |
|---|---|---|
| The feature as a landscape: hundreds of thin strands from scattered issue nodes flowing into one trunk | 0-9 s, 15.6-21.7 s | N cubic Béziers from seeded node positions (`M.rng`) to a shared convergence point, control points pulled toward the trunk; stroke 1-1.5 px, alpha 0.25-0.8 by depth; a highlight travels along each strand (`setLineDash` offset from `t`) |
| Issue labels as tiny mono chips at the nodes (white square + "ENG-9833") | throughout | 2-3% height mono, grey #8a8a8a with the ID's prefix in white; labels ride the same transform as their node |
| Shallow depth of field: foreground labels and strands soft, a mid plane sharp | 0-4.7 s, 15.6-21.7 s | split the scene into 3 depth layers, render each into its own offscreen canvas in preload with the blur baked in (`filter blur(0 / 3 / 10px)`), then move layers with parallax (near layer x 1.6, far 0.6) |
| Slow camera, always moving: macro drift, then pull-back to reveal the whole board and "LAUNCH v1.3" | 0-9 s | one long camera `M.track` (scale 2.6 -> 1) over 4 s on `heavy` or a slower custom `{duration: 2.5, bounce: 0}`; keep 3-5% drift during every hold |
| Boards as physical slabs in perspective, three of them rising in staggered with header tags ("MOBILE APP · SCHEDULED RELEASE", "SDK", "PRODUCTION · CONTINUOUS RELEASE") | 11.3-15.6 s | each slab a rect under one affine tilt (`ctx.setTransform(1, -0.25, 0.55, 0.6, ..)`); y on `heavy` with `M.stagger` 0.3 s; a 1 px lighter top edge; drawn back to front |
| Lighting instead of flat fills: a soft pool of light on the board, edges falling to black | every shot | radial gradient (white 6% at the focus, 0 at the edge) drawn over the scene in 'soft-light' or plain alpha; vignette on top; grain tile at 0.03 |
| Monochrome with colour only as status: a green dot for scheduled, a blue dot for continuous | boards | everything greys; one 6 px dot per board header in #4cb782 / #5e6ad2 |
| Mono chapter card: "PLAN AND TRACK RELEASES" tracked caps, small, centred, fades in and out | 9.1-11.3 s | 2.5% height mono, letterSpacing 0.12em, alpha on `base`; nothing else on screen |
| Terminal typewriter close: "RELEASES" typed with a block cursor, deleted, "AVAILABLE NOW" typed | 21.7-26.4 s | chars from `M.step(t, 12)`, backspace at double speed; block cursor solid while typing, blinking on `M.step(t, 2)` while idle; a typing SFX per character group |
| Logo held small and still on black | 26.4-30 s | mark + wordmark at ~6% width, fade 0.3 s, no motion; the restraint is the finish |

## Look
Palette: black #060606, strand greys #3a3a3a-#9a9a9a, white #f4f4f4 for focused labels, status green #4cb782,
status indigo #5e6ad2. Type: a mono in caps for every label and title, the brand sans only in the logo.
Surface: 4K, lit like a physical scale model (pool of light, falloff, depth of field), no UI chrome at all: the data
is the picture.

## Sound
Dark ambient drone with sub-bass at about 110 BPM (A minor), sections at 9.5, 18 and 25.5 s, fades out; mastered very
quiet (-28 dBFS). Only 4 SFX: a whoosh on the first label, typing on both typed words, a whoosh into the logo.

## Don't copy
Linear's branching-strand visual, its issue IDs, the board tilt and the typewriter "AVAILABLE NOW" ending. Take the
idea of drawing the feature as a data landscape instead of a screenshot, lighting and depth of field on code-drawn
graphics, a camera that never stops, and a film that is allowed to be slow when every frame is that finished.
