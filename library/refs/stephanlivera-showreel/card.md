---
id: stephanlivera-showreel
kind: reference
title: Opus 5.5 motion designer showreel (Max effort)
genre: showreel
tags: [showreel, kinetic-type, hud, colour-blocks, shape-morph, truchet, point-cloud, 3d-fake, easing-diagram, motion-blur, fast-cuts]
format: 16x9 1920x1080 60fps
length: 15.0
bpm: 129
shots: 14
mean_shot: 1.07
bar: {hook: 8, idea: 8, reference: 9, composition: 9, type: 9, motion: 9, rhythm: 9, transitions: 9, sound: 7, finish: 9}
source: https://x.com/stephanlivera/status/2103315922098470926
views: 2.3M
---

# Showreel: "what an incredible motion designer you are" (@stephanlivera)

Prompt (one line, Opus 5.5 Max): `prompt.md`. Breakdown: `rhythm.md`, `timeline.md`, `sound.md`, `packaging.md`
(rea-video + Gemini 3.8 Flash). Contact sheet at 2 fps: `sheet.jpg`. Tool corrections: the point cloud and the
Truchet field are code, not AI video.

## Numbers
14 shots, mean 1.07 s, 52 cuts/min, 129 BPM, cuts on the beat.
Shot lengths `1.9 1.6 2.1 | 0.6 0.3 0.7 0.3 | 2.1 1.6 | 0.5 0.5 0.5 0.5 | 1.9`: long openers, a burst of four
sub-0.7 s morphs, two showpieces, an accelerating one-beat type run, a held end card.
Transitions, almost all different: fade 0.47, wipe 0.27, blur 0.35, morph x3, blur, wipe 0.15, cut, cut, flash 0.2,
whip 0.35, zoom.

## Techniques
| Technique | When | How to build it in this engine |
|---|---|---|
| Persistent HUD (corner brackets, mono timecode, chapter "01 / IDENTITY", BPM, progress bar) | every frame | draw after the camera transform; labels from `T`; progress = t / duration |
| Colour-block chapters (near-black, orange-red, cream, ultramarine, acid yellow) | per chapter | one bg per shot, hard switch on the cut |
| Type pairing: ultra-extended black grotesk + italic serif + mono labels | titles | `L.fit()` per format; serif only for the one subtitle |
| Logo built from radiating strokes | 0-1.9 s | N strokes, each length a staggered spring; ring of tiny labels rotating |
| Easing diagram: six balls racing on six labelled curves | 3.5-5.6 s | the film explaining its own craft; one `M.to` per ball with different presets |
| Shape morph circle -> triangle -> star -> squircle with an orbiting ring | 5.6-7.5 s | polygon points resampled to equal count, lerped by spring; orbit of small shapes on `G.pulse` |
| Truchet tile field rotating in waves, changing colour | 7.5-9.7 s | grid of quarter-arc tiles, each rotation a spring started by distance from a wavefront |
| 3D point cloud sphere -> torus with perspective | 9.7-11.2 s | parametric points, rotate, perspective divide, painter's order, dot size by depth |
| Kinetic words with stretch, whip pans, heavy blur ("EASE", "NEVER", "LINEAR.") | 11.2-13.1 s | one word per beat; scaleX spring + whip camera; motionBlur 8-12 |
| End lockup: mark + wordmark + serif subtitle + particles | 13.1-15 s | the mark from the opener returns; particles from `M.rng` |

## Sound
129 BPM bed, 4-5 SFX on text pops and cuts. Cuts on the beat.

## Don't copy
Its chapters, words, palette, extended grotesk + italic serif pairing, bracket HUD and layouts. Take the density,
the rhythm shape, a HUD idea of your own, chapter-per-craft structure and transition variety.
