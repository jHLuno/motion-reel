---
id: whatastory-infinity
kind: reference
title: Infinity SaaS demo (What a Story): pastel orbs, live-action desk shot, colour-coded view switcher, VO
genre: brand-launch
tags: [product-promo, studio, saas-demo, ui-animation, gradient-orbs, floating-app-icons, live-action-composite, view-switcher, cursor, voice-over, end-cta]
format: 16x9 1920x1080 30fps
length: 19.05
bpm:
shots: 4
mean_shot: 4.758
bar: {hook: 6, idea: 7, reference: 8, composition: 8, type: 7, motion: 7, rhythm: 7, transitions: 7, sound: 8, finish: 8}
source: https://www.youtube.com/watch?v=ZK-rNEhJIDs
---

# Infinity SaaS demo (What a Story studio)

Studio explainer-style product demo. Breakdown: `rhythm.md`, `timeline.md`, `sound.md`, `packaging.md` (rea-video +
Gemini 3.8 Flash). Contact sheet at 2 fps: `sheet.jpg`. Tool corrections: no BPM was measured and none can be read
off the picture (the view switches come every ~2-2.4 s); left blank. Shot 2 is real stock footage of a man at a desk
with the monitor composited and UI badges floating over it ("disputed" flag is right: it is live action). The
"handheld shake" in shot 3 is the window's slow drift.

## Numbers
4 shots, mean 4.76 s, 9.5 cuts/min, but five views switch inside shot 3, one every ~2-2.4 s.
Shot lengths `3.1 | 2.1 | 10.2 | 3.7`: problem hook, live-action turn, the product tour, end card.
Transitions: wipe 0.4 s, wipe 0.47 s (the window pulls out of the monitor), whip 0.43 s into the end card.
The lift is the switcher run (5.2-15.4 s): calendar -> columns -> Gantt -> list -> table, a click each.

## Techniques
| Technique | When | How to build it in this engine |
|---|---|---|
| Problem hook: the tools you juggle (Drive, Docs, Sheets, Calendar, Dropbox) float around the headline, joined by thin lines | 0-3.1 s | icons as images on slow orbits (`M.noise` drift, `playful` pop-in with `M.stagger` 0.08); hairline curves between neighbours; headline in two lines sliding up |
| Gradient orbs drifting behind everything (magenta -> violet -> blue) | whole film | 2-3 radial gradients drawn once to offscreen canvases, positions on `M.noise`, large blur baked in; they give a flat pastel bg depth and colour |
| Live-action composite: stock footage of a person at a desk, the product on the monitor, a "Productivity" label with a toggle switching on, avatar bubbles popping | 3.1-5.2 s | needs footage: preload a frame sequence (images) and draw the frame for `t`; corner-pin the UI onto the monitor with an affine fit; badges and toggle in canvas on `snappy` |
| Window pulls out of the monitor into the frame while the footage blurs away | ~5.2 s | the UI rect tracks from the monitor's quad to centre frame on `base`; footage drawn with `ctx.filter blur` rising 0 -> 20 px and alpha falling |
| Colour-coded view switcher: dock icons at the bottom, the cursor clicks one, the window header changes colour (blue calendar, yellow columns, purple Gantt, green list, red table) and the content swaps | 5.2-15.4 s | header fill on `M.mixColor` between the view colours; content out (alpha + 8 px y) before new content in; dock icon scale 1 -> 1.15 on the active one; neighbours of the window peek blurred at the sides like a carousel |
| Avatars landing on calendar items with a ring pulse | 5.5-7 s | avatar y on `playful`, ring radius spring with alpha fading, `M.stagger` 0.2 |
| Gantt bars growing in sequence | 9-11 s | each bar width a `base` spring with `M.stagger` 0.06; label fades in after the bar passes 60% |
| Whip into the end card; logo tracks out letter by letter, URL, CTA button the cursor clicks | 15.4-19 s | whip = 3-frame x offset with `motionBlur` 10; letters' letterSpacing from 0.4em to 0.08em on `heavy`; CTA press squash 0.95 |
| Voice-over leads, every click has a sound | whole film | VO on 3-15 s; click SFX at 3.8, 6.8, 8.8, 11.2, 12.1, 13.0, 13.6, 17.1 s, each on a cursor release |

## Look
Palette: lavender bg #e4eafc, orbs magenta #cd00d2 -> violet #8b5cf6 -> blue #3b82f6, CTA purple #5b3fd1, text navy
#1a1f3a; view colours (calendar blue, columns yellow, Gantt purple, list green, table red) from the product.
Type: a rounded geometric sans, bold for the headline, wide tracked caps in the logo. Surface: real UI screenshots,
soft blurred orbs, a stock photo of a person; light and friendly, a step below the other studio refs in polish.

## Sound
Human female VO (energetic corporate read) over a ducked acoustic-pop bed (guitar, claps), fades out; -21 dBFS.
11 SFX: a pop on the icons, clicks on every view switch, a ding on "Day", a pop on the whip cut.

## Don't copy
Its orb palette, floating Google-app icons, the stock desk shot and the "Forget switching between multiple tools!"
line. Take a switcher that gives each view its own colour, the window pulled out of a real-world screen, and a click
sound on every cursor release. Treat this card as the floor for studio polish, not the ceiling.
