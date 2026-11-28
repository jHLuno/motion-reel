---
id: zelios-langease
kind: reference
title: LangEase SaaS launch ad (Zelios): white-and-blue glass UI, a chain of morphs from folder to logo
genre: brand-launch
tags: [product-promo, studio, saas-ad, ui-animation, morph-chain, kinetic-type, glass-cards, phone-tunnel, progress-bar, confetti, cursor, sparkle-to-logo, light-theme]
format: 16x9 1920x1080 30fps
length: 33.05
bpm: 118
shots: 19
mean_shot: 1.739
bar: {hook: 7, idea: 8, reference: 9, composition: 9, type: 8, motion: 9, rhythm: 8, transitions: 9, sound: 8, finish: 9}
source: https://www.youtube.com/watch?v=SgmuplXU2iY
---

# LangEase launch ad (Zelios studio)

Studio SaaS ad for a book/audio/video translation tool. Breakdown: `rhythm.md`, `timeline.md`, `sound.md`,
`packaging.md` (rea-video + Gemini 3.8 Flash). Contact sheet at 2 fps: `sheet.jpg`. Tool corrections: the phone
shots (5-6) are tagged 3D render, which fits the sheet (real perspective, books' pages wrapping the camera). The
"sung TTS voice" is the vocal chops of the stock track, not narration. The packaging OCR splits words ("ook").

## Numbers
19 shots, mean 1.74 s, 33 cuts/min, but 14 of 18 joins are morphs or zooms, so it reads as one continuous move.
Shot lengths `3.2 1.9 0.8 0.6 | 3.6 | 0.9 2.2 1.4 1.2 | 1.8 0.6 0.4 1.6 | 1.8 0.8 1.0 0.7 | 4.1 4.3`: a word-by-word
opener, the phone tunnel, then the dense morph chain (10-24.6 s: beam -> progress -> Done -> cards -> dashboard ->
button -> star) with sub-second shots, released into two 4 s brand holds.
Transitions: morph 0.2-0.5 s (x8), zoom 0.2-0.4 s (x5), dissolve 0.17 s, a spin 0.43 s, effect cuts.

## Techniques
| Technique | When | How to build it in this engine |
|---|---|---|
| Word-by-word opener mixing a light blue word with a black word ("Turn Books", "Audio", "Any language ... Instantly"), each word focus-pulling in | 0-3.2 s | each word on its `T`; blur 14 -> 0 px (static `ctx.filter` on the word only), scale 1.2 -> 1 and alpha on `heavy`; the previous word blurs out as the next arrives |
| A glassy blue 3D folder icon slots between the words, the cursor taps it, it opens into stacked glass cards | 2.1-5.8 s | a pre-rendered icon image (or gradient rects with a highlight) between the two text runs; cursor arrives 3 frames early, squash 0.95; the folder's rect morphs into the first card (one shape, `M.track` on x/y/w/h/r) |
| Soft frosted white cards with a blue glow instead of grey shadows | throughout | card fill #ffffff, 1 px #dbe6ff border, `shadowColor` rgba(59,130,246,0.18), blur 40, y offset 12 |
| Phone tunnel: phones and book pages flying around the camera while copy sits still in the centre ("Just drop and go", "Books. Audio. Video", "All In One Platform") | 6.4-10 s | the hardest shot for this engine: billboards (phone screenshots) placed on a ring in 3D, projected with a perspective divide and sorted by depth; each drawn with an affine approximation of its tilt; heavy motion blur (8) sells the speed; copy stays outside the camera |
| Morph: phone screen -> blue fluid beam -> progress bar with a counter 63 -> 90 -> 98 -> 100/100 | 10-13.2 s | the beam is a filled Bézier ribbon whose ends track into the bar's rect; gradient #3f3efb -> #55aaff; bar width and the counter share one spring so they agree; "/100" in a lighter blue |
| "Done" with a check that draws itself and confetti | 13.2-14.5 s | check stroke dash on `snappy`; confetti from `M.rng`: each piece x = x0 + vx t, y = y0 + vy t + 900 t², rotation from t; colours from the palette only |
| Card carousel of real video thumbnails, cursor picks one, zoom into it, cards flip and scatter around "Multiple Languages" | 14.5-20.2 s | strip x on `M.track`; picked card scales up on `base`; the flip is scaleX through 0 (cos of an angle spring) with a content swap at 0; scattered cards on `playful` with small rotations |
| Dashboard in perspective, select-all, zoom to one row, the row isolates into a "Distribute To Youtube" button that turns blue on click | 20.2-24.6 s | dashboard under an affine tilt; camera zoom toward the row on `base`; the row's rect morphs into the button; button fill `M.mixColor('#111111', '#3b82f6', p)` on release |
| The button bursts into a four-point sparkle that flies on a curve and becomes the star in the logo | 24.1-29 s | star path = 4 quadratic curves; position on a Bézier with a short trail (draw 4 past positions at falling alpha); it parks after "Distribute" and then becomes the logo's accent; logo letters on `M.stagger` 0.03 |

## Look
Palette: background #f6f6fc, primary blue #3b82f6, deep logo blue #0c5bfe, indigo-to-sky gradient #3f3efb -> #55aaff,
text #111111 and light blue #5b97e0 for the second word. Type: one neutral grotesk (SF/Inter-like), regular weight,
blue + black alternation instead of weight changes. Surface: white glass, blue glow shadows, real video thumbnails;
a faint "zelios" watermark top-left.

## Sound
Stock commercial pop/electronic with vocal chops at 118 BPM (F major), sections at 24 and 28.5 s, -16.9 dBFS. 8 SFX:
whoosh (1.0 s), pop on the folder (3.2 s), ding on the copy (5.8 s), pops on the Done and dashboard (13.0, 21.3 s),
clicks on the cursor taps (17.2, 23.2, 23.7 s). Only 17% of cuts land on a beat: the morphs carry the rhythm.

## Don't copy
The folder, the phone tunnel, the beam-to-progress bar, the confetti Done, the sparkle-to-logo, the blue/white palette
and the copy. Take the rule that every join is a morph of something already on screen, glow shadows tinted with the
brand colour, and a dense middle released into long brand holds.
