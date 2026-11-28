# Spec: Hand-off   14.0 s, 60 fps, 1440x1440, 120 BPM (beat = 0.5 s, bar = 2.0 s, 28 beats, 7 bars), loop

World units: px at camera zoom 1 (frame = 1440). w/h/r of the one shape; cam = camera zoom.

| # | State | Beat | Start (s) | On screen at the END of the state | Move that gets there | Shape w x h / r, fill | cam | Cue |
|---|---|---|---|---|---|---|---|---|
| 1 | Upload button | 0 | 0.00 | black pill "Upload" + up-arrow, cursor pressing it | (loop) cursor already gliding in at f0; press b1 squashes 0.965 | 300x92 / 46, ink | 2.0 | click b1 |
| 2 | Progress ring | 1.2 | 0.60 | black circle, white track, ultramarine arc at 100%, "100" rolling digits | pill collapses to circle; arc fills in chunks 31% b2, 58% b2.75, 83% b3.25, 100% b3.75 | 140x140 / 70, ink | 2.9 | tick b2, b2.75, b3.25, b3.75 |
| 3 | Check | 4 | 2.00 | ultramarine circle, white check drawn, scale pop | fill ink -> accent, check strokes on, scale 1 -> 1.1 -> 1 | 140x140 / 70, accent | 2.9 | pop b4 |
| 4 | Notification stack (new) | 5 | 2.50 | white card "Review due / pick a window" in front, 2 cards peeking behind; then fanned out into 3 cards | circle stretches to card (b5); new notifications push in on top at b6 and b7 (old content drops behind as stack card); click b8 fans out the stack | 520x116 / 30, paper | 1.75 -> 1.45 fanned | swoosh b5, bloop b6, b7, click b8, swipe b8.1 |
| 5 | Date picker (new) | 9.25 | 4.62 | December 2026 calendar, 7-11 Dec selected in ultramarine, footer "7 - 11 Dec · 5 days" + black "Set" | cards tuck behind (b9.1); front card grows into calendar; click 7 (b10.5); drag to 11 (b11-b12.25), range right edge follows cursor, springs to cell on release; click Set b13 | 520x560 / 38, paper | 1.5 | click b9, b10.5, tick per cell while dragging, click b12.25, b13 |
| 6 | Stepper (new) | 13.25 | 6.62 | black pill "Reviewers  − 5 +" | calendar collapses into pill; + clicked b14, b14.5, b15; digit rolls up each time | 430x104 / 52, ink | 1.95 | click b14, b14.5, b15 |
| 7 | Segmented tabs | 16 | 8.00 | white pill Draft / Review / Live, black indicator on Live | stepper -> tabs (ink -> paper); click Review b16.5, Live b17.25; indicator leading edge snappy, trailing edge slow (stretch) | 480x92 / 46, paper | 1.85 | swipe b16, click b16.5, b17.25 |
| 8 | Bar chart | 18 | 9.00 | card: tabs at top, "12,480 views today", 14 bars, last bar ultramarine, tooltip over hovered bar | tabs open into card; number rolls 0 -> 12,480; bars grow staggered 35 ms; cursor scrubs bars b20-b21.75 (tooltip x on spring, number follows hovered bar) | 640x480 / 40, paper | 1.42 | whoosh b18, tick per bar hovered |
| 9 | ⌘K palette | 22.5 | 11.25 | palette with "share" typed, 2 results, first row black (selected) | card folds to palette; type s-h-a-r-e b23-b23.9; non-matching rows collapse; enter b24.5 turns row ink | 620x330 / 30, paper | 1.5 | swoosh b22.5, type x5, click b24.5 |
| 10 | Toast -> Upload | 25 | 12.50 | black pill "Link copied" with ultramarine dot + check; then closes back into "Upload" at b26.75 | palette collapses to pill; at b26.75 pill morphs to the Upload button; cursor glides out and back on its loop path (b27.3) | 380x92 / 46 -> 300x92 / 46, ink | 2.0 | pop b25, swoosh b26.75 |

Hook (0-1 s): frame 0 is the black Upload pill with the cursor mid-glide toward it; the click lands at 0.5 s.
Lift: b18 (9.0 s), the chart opening, the widest shape and the busiest moment; the synth main section is full there.
End card: none; the last frame is the first frame (loop).

## Build rules
- One shape, never cut: geometry and colour each one loop-aware `track()` keyed at every row above.
- Content layers: each state's content has its own enter/exit times (exit 60 ms before enter), blur 10 px at 0.
- Times only from `T`, built on `G.at(beat)`; cues read `T`.
- Cursor in world coordinates (it stays on its target while the camera zooms), drawn at a fixed screen size.
- Loop: every track gets its tail (last 2.5 s) shifted by -14 s; discrete content at 14 s == at 0 s.
- Drags are computed from the cursor position while held; on release they spring from wherever they were.

## Gotchas
- Text in a shrinking shape overflows: all content clipped to the current rounded rect.
- Colour through grey: fills mixed in OKLab (`M.mixColor`).
- Canvas shadows and filters ignore the transform: multiply their px by the camera zoom.
- Fonts: canvas does not trigger font loads; preload every weight in `window.preload`.
