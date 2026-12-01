# Spec: style-ink   14 s, 24 fps (on twos, 12 drawings/s), 16x9, 139.7 BPM measured (felt 70; beat = 0.43 s, bar = 1.72 s)

Treatment (picked from three: a lecture blackboard, a single continuous zoom, pages of a sketchbook): pages of a
sketchbook. A pen explains on paper; each idea is a new page made by the paper itself (zoom, eraser, page turn).
Signature shot: 5.1 s, the blue wave bursting into eight arrows over a blooming blue wash while red walks through.

| # | Beat | Start (s) | Dur | Read | On screen at the END | Move | Camera | Cue |
|---|---|---|---|---|---|---|---|---|
| 1 | 0 | 0.00 | 2.66 | light comes from the sun | sun (hatched), red+blue waves running to the air, "sunlight", 9 molecules | sun circle already 70 % drawn at f0; rays stagger 0.05 s; waves draw on 1.8 s | locked | tick, pop on word |
| 2 | 6.25 | 2.66 | 0.77 | inside the air | one molecule fills the centre | zoom through, ease-in, x4 | zoom to molecule | whoosh into the cut |
| 3 | 8 | 3.43 | 2.97 | blue scatters, red passes | molecule hatched, blue wave ends at it, 8 blue arrows out, blue wash, red wave to the right edge, "scatter" | waves draw on; scatter arrows stagger 0.055 s from the hit (4.26) | push 100->104 % | chime on hit, pop on word |
| 4 | 15 | 6.43 | 0.86 | new page | bare paper | eraser rubs 4 bands bottom to top | locked | swipe |
| 5 | 17 | 7.29 | 2.56 | at noon the sky is blue | hills, figure pointing up, sun overhead, short ray, sky wash, blue squiggles, "blue" | strokes draw on 0.25-0.7 s; wash spreads from the sun 2 s | locked | tick, pop |
| 6 | 23 | 9.85 | 0.75 | time passes | the sunset page | page peels from bottom-right | locked | swipe |
| 7 | 24 | 10.29 | 2.57 | at sunset red is left | sun on the horizon, long red ray to the figure, blue flicked up, red wash, "red" | red ray 1.5 s; flicks follow its head | locked | tick, chime, pop |
| 8 | 30 | 12.86 | 1.14 | end | everything settled, sun sinks 2 u, lines boil | heavy ease | locked | tick |

## Transitions
| Cut at | A | Mechanism | B | Carries over |
|---|---|---|---|---|
| 3.43 | small molecule in the air | zoom through (x4, ease-in) | the same molecule, centred, 6 u atoms | the molecule's shape and seed (match cut) |
| 6.43-7.29 | scatter page | eraser back to paper | blank page | the paper |
| 9.85-10.60 | noon page | page turn | sunset page (already sketched) | hills and figure, redrawn |

## Build rules
- Animation time is twos(t); no springs with overshoot; every line is K.stroke (no canvas lineWidth strokes).
- 1-2 washes per shot: shot 3 one, shot 5 one, shot 7 two.

## Gotchas
- Line widths inside the zoom are divided by the zoom so the molecule matches its size on the next page.
- Washes are memoised per key: change the key when the shape changes.
