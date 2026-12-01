---
id: style-data
kind: example
title: "Ten slow years, then vertical: world solar capacity 2010-2025 as one line chart"
genre: data-story
tags: [data-story, chart, line-chart, real-data, count-up, tabular-numbers, axis-rescale, callout, comparison-units, light-neutral, grotesk, solar, energy]
format: 1x1 1440x1440 60fps
length: 14.0
bpm: 120
shots: 7
mean_shot: 2.0
scores: {hook: 7, idea: 8, reference: 8, composition: 8, type: 8, motion: 8, rhythm: 7, transitions: 8, sound: 6, finish: 8}
made_against: makermap-oneshape
---

# Ten slow years, then vertical (made with this skill, style `data`)

Style recipe film for the data-story look, light-neutral variant. One line chart of IRENA (2026) world solar
capacity via Our World in Data. The 250 GW scale gives up at 3.5 s (the old top slides to the floor, marked in ink);
the curve goes vertical on the music's lift (8.0 s); the head's live label lifts off, grows into the hero number and
locks "2,397 GW" on the next downbeat; a callout ("+514 GW in 2025 alone") arrives after it; the chart reframes up and
two blocks of 10 GW squares compare all solar on Earth at the end of 2018 (488 GW, ink) with 2025's additions
(514 GW, blue).
Helpers: `engine/lib/styles/data.js` (`STYLES.data`). Files: `scene.js`, `video.js`, `index.html`, `style_guide.md`,
`sheet.jpg`. Needs `beats.js` (beats.mjs on the track) and Geist 400/600/700/900 (pack) in `assets/`.
Music: Colorful Cat, "Nakabeni" (pack, 100% БЕЗ АП/Background), window 77.00-91.00 s, 120 BPM, lift at 7.99 s.

## Showpieces to borrow from scene.js (search for these)
| Craft | What it shows | How |
|---|---|---|
| The scale gives up | old max slides to the floor, density re-settles | `D.domain` (log-space springs) + `D.axes` with fixed `values` and `mark` |
| Label becomes the hero | the live value chip lifts off on the lift and locks big | `heroState()`: `M.track` from `labelAtLift()` rect to the hero spot, `D.countLock` |
| Honest live label | year + last real value passed, never an interpolation | `labelRect()` uses `GW[floor(i)]` |
| Draw speed from data | the line crawls, then accelerates, lands on 2025 | `IDX` keys through `D.along` (monotone cubic) |
| Camera on the box | pull-out from 2010, push into the crawl, reframe for the comparison | `D.frame` keys in `layout()` |
| Year ticks with sound | each data year crossed leaves a baseline tick and a tick cue | `D.crossings(IDX)` -> `cue()` and the year-mark loop |
| Comparison units | 1 square = 10 GW, past (ink) vs now (blue), `<` on the last square | `D.units` with `slots`, `T.verdict` |

## Lessons from making it
- Load every font weight in `window.preload`; otherwise `--verify` fails on the first frames of each worker.
- Gridlines at fixed values with density from spacing make any rescale read correctly with no extra code.
- Keep labels off the mid-fade levels during a rescale; lines can fade, labels should not flicker.
