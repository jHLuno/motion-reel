# Spec: Seven Pulls   15.0 s, 60 fps, 16x9 (1920x1080), 126 BPM (beat = 0.476 s, bar = 1.905 s)

| # | Start (beat) | Start (s) | Dur | On screen at the END of the shot | Move that gets there | Spring | Camera | Transition in | Cue |
|---|---|---|---|---|---|---|---|---|---|
| 1 | 0 | 0.00 | 1.90 | lamp black; huge halftone disc (bone dots) right of centre, sienna + ochre passes in register; "REGISTRATION" label | f0: three passes already misregistered and drifting; beat 1 and beat 2 each pass slams into place (snappy) with a 2-frame squash; dot size breathes on the beat | snappy / heavy | slow push 100->106% | (opens) | thud b1, thud b2, tick b3 |
| 2 | 4 | 1.90 | 1.67 | burnt sienna; GIVE / IT / WEIGHT stacked left, black ink with bone offset pass, WEIGHT squashed then settled | burn edge eats shot 1 (noise threshold sweeps, ochre rim); each line drops from above on a beat, squash 0.78/stretch 1.2 on landing, lines below dip under the impact | heavy + playful scale | locked, 1.5% shake on impacts | burn 0.40 s | hit, thud x3 |
| 3 | 7.5 | 3.57 | 2.14 | yellow ochre; black tower-crane jib across the top, chain of 9 links from the trolley, load block "03" swinging to rest; "follow-through" in Rockwell | squeegee (black bar) wipes in from left; trolley runs right along the jib and stops hard; chain links lag (each link a damped pendulum with growing delay), load overshoots and settles; angle readout ticks | trolley base, chain damped sines | slight pan with trolley | squeegee wipe 0.28 s | swipe, clunk (thud) at stop |
| 4 | 12 | 5.71 | 0.48 | caput mortuum; full-frame halftone dots forming a disc | dots grow from zero out of the ochre bleed (ink bleed) | snappy | locked | ink-bleed dots 0.2 s | pop |
| 5 | 13 | 6.19 | 0.24 | dots form a square | SDF morph disc->square | snappy | locked | morph | click |
| 6 | 13.5 | 6.43 | 0.71 | dots form a 4-arm cross, rotating 45deg | SDF morph square->cross, rotation | snappy | locked | morph | click |
| 7 | 15 | 7.14 | 0.24 | dots form a ring | SDF morph cross->ring | snappy | locked | morph | click |
| 8 | 15.5 | 7.38 | 2.14 | terre verte; topographic contour map of a glen, 14 levels, contours drawn in bone with an ochre misregistered pass, index contours thicker; "56.8N 5.1W" | the ring's dots expand and turn into the contour rings (zoom); contours burn in level by level from the valley floor; terrain drifts (noise offset) so lines flow | heavy | slow drift + rotate 2deg | dot-to-contour zoom 0.3 s | whoosh, ticks per level |
| 9 | 20 | 9.52 | 1.67 | lamp black; 3D pin-field terrain seen at 55deg, pins coloured by height band (verte, ochre, sienna, bone tips), camera orbiting | the contour map tilts back into 3D (match cut on the same heightfield), pins rise from flat on a stagger from front to back | heavy | crane: pitch 0->55deg, yaw orbit 25deg | tilt match cut | riser into, thud at full height |
| 10 | 23.5 | 11.19 | 0.48 | yellow ochre; PULL huge, black with sienna offset pass | squeegee pulls the word across, word stretches in the pull direction then snaps | snappy | locked | hard cut | swipe |
| 11 | 24.5 | 11.67 | 0.48 | sienna; PRESS slammed, squashed flat then rebound | word drops from 160% scale onto the frame, squash 0.7 | heavy + playful | shake | whip pan 0.15 s | thud |
| 12 | 25.5 | 12.14 | 0.48 | verte; LIFT, letters peeled up on stagger, stretched | letters leave the baseline upward on 40 ms stagger, stretch 1.3 | snappy | locked | cut with 2-frame ink flash | pop |
| 13 | 26.5 | 12.62 | 0.48 | black; BURN, edges burning away to ochre rims | word appears hard, the burn mask eats it from the bottom | heavy | push in 100->115% | zoom through 0.1 s | glitch/burn, riser |
| 14 | 27.5 | 13.10 | 1.90 | sienna; huge halftone disc (from shot 1) behind stacked CLAUDE (black, bone offset pass snapping in register), "motion design" Rockwell + "reel 2026 · seven pulls" mono; HUD swatches all filled | burn reveals the card; CLAUDE letters land on stagger; passes snap into register on b28.5; disc dots breathe on the beat to the end | heavy | slow push 100->103% | burn reveal | hit + end chord at 13.10 |

Hook (0-1.9 s): the disc's three ink passes slamming into register, already moving at f0.
Lift: beat 15.5 (7.38 s), the contour showpiece; main section of the score starts at the first cut (1.90 s).
End card: CLAUDE / motion design / reel 2026 · seven pulls, holds 1.9 s, dots breathing. No loop.

## Build rules
- One function per shot; every time in `T` from `G.at(beat)`; cues read from `T`.
- HUD drawn outside the camera on every frame, coloured by the chapter's contrast ink.
- All tone is halftone; all hero shapes printed in 2-3 passes with misregistration that resolves on contact.
- Transitions are functions of t across the cut (burn mask, squeegee, bleed, SDF morph, zoom, tilt, whip, flash), not crossfades.
- Pure function of t: chain pendulums and terrain are closed-form (damped sines, value noise), no simulation state.

## Gotchas
- Halftone over the full frame at 60 fps x 8 blur subframes: keep the dot grid <= ~5000 dots.
- Marching squares every frame: grid ~ 120x68, 14 levels: fine; keep stroke batching in one path per level.
- 3D pins: sort back-to-front once (grid order is already depth order when yaw is small); clamp points behind camera.
- DIN Condensed has only one weight; fake nothing, use size and the bone offset pass for hierarchy.
- 0.24 s shots must still read: each morph state must be a clear silhouette by its middle frame.
