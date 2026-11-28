---
id: seven-pulls
kind: example
title: Seven Pulls: a showreel staged as a seven-pass screen print
genre: showreel
tags: [showreel, screen-print, halftone, registration, squash-stretch, follow-through, sdf-morph, contour-map, marching-squares, 3d-pin-terrain, kinetic-type, burn-transition, motion-blur]
format: 16x9 1920x1080 60fps
length: 15.0
bpm: 126
shots: 14
mean_shot: 1.07
scores: {hook: 8, idea: 8, reference: 8, composition: 8, type: 8, motion: 8, rhythm: 8, transitions: 8, sound: 8, finish: 8}
made_against: stephanlivera-showreel
---

# Seven Pulls (made with this skill)

Brief: the same one-line showreel prompt as `stephanlivera-showreel`. Each pull lays down one earth ink and one
craft; the last pull snaps every ink into register as the name. Files: `BRIEF.md`, `style_guide.md` (with its
Techniques table), `SPEC.md`, `scene.js` (652 lines), `video.js`, `index.html`, `sheet.jpg` (master, 2 fps).
Fonts: DIN Condensed Bold, Rockwell, PT Mono (macOS system fonts).

## Showpieces to borrow from scene.js (search for these)
| Craft | What it shows | How |
|---|---|---|
| Registration slam | hook: a halftone disc in three misregistered inks snaps into register on the beat | three offset copies, offsets on a heavy spring to 0 |
| Squash & stretch type | GIVE / IT / WEIGHT drop and squash | scaleY/scaleX pair from one spring, baseline-anchored |
| Follow-through | a crane's chained weight swings and settles | pendulum angle as a damped spring of the hook's motion |
| Halftone SDF morph | disc -> square -> cross -> ring in a dot field, 0.24-0.71 s each | dot radius = f(signed distance), SDFs lerped by spring |
| Contour map | topographic lines flowing | marching squares over value noise, threshold bands animated |
| 3D pin terrain | a field of pins rising as terrain under a moving camera | perspective divide, painter's order, height-banded inks |
| Burn transition | a cut that burns the previous shot away | noise threshold sweeping, ochre rim on the edge |
| Kinetic verbs | PRESS, BURN, one per beat | slam with motionBlur 12 |

## Lessons from making it
- Motion blur 8 left visible steps on fast drops; 12 fixed them.
- rea-video without a VLM merged four quick morphs into one shot; count cuts from SPEC, not from it.
- A long opening whoosh masked the hook's first slam: keep the 0.3 s before a hit clear.
