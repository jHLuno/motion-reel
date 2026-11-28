# Style guide: Seven Pulls
Source: stephanlivera.mp4 (rhythm, HUD idea, chapter blocks, density, blur) + antialgorithm seed (screen print,
earth colours only, one big shape per frame, stacked words, "burn", crane cab, Highlands).
Take: pacing, the persistent frame, one colour block per chapter, a display/secondary/mono type trio, a different
transition per cut, heavy motion blur. Don't take: its palette, fonts, chapters, words, corner brackets, layouts.

## Palette (earth pigments; each ink has one job)
| token | hex | pigment | job |
|---|---|---|---|
| black | #16110d | lamp black / peat | ground of pulls 01, 06; ink on light grounds |
| sienna | #b5441d | burnt sienna | pull 02 ground, the signature ink, end card ground |
| ochre | #d9a02b | yellow ochre | pull 03 ground, rims of the burn, highlights on dark |
| verte | #46604a | terre verte | pull 05 ground |
| mortuum | #4e2330 | caput mortuum | pull 04 ground |
| bone | #efe4cb | unbleached chalk | the light ink (type and halftone on dark); never a full-frame ground |

Mixes only in OKLab (`M.mixColor`). No gradients except halftone dot size ramps.

## Type
- Display: **DIN Condensed Bold**, caps, tracking -0.01em, stacked lines with leading 0.86. Hero 30-46u, stack 3 lines max.
- Secondary: **Rockwell** regular/bold, lower case, 4-6u: the slab of a wood-type print shop. Used for the human line ("follow-through", "motion design").
- Labels: **PT Mono**, caps, 1.25u, tracking +0.08em, ink at 70-85% opacity.
Text sits on the safe grid, left-aligned, except the end card lockup.

## Surface (screen print)
- Every hero element is printed in 2-3 ink passes; passes are offset (misregistered) by 0.3-1.2u and snap into register on contact beats.
- Halftone: tone is made of dots on a 45-degree grid, never a smooth gradient.
- Ink grain: a pre-made noise tile, multiply ~6%, offset per frame (M.hash). Flat grounds get a faint low-frequency mottle.
- Overprint: second passes drawn with `multiply` where inks cross, so overlaps go darker, like real ink.

## Motion character
Heavy and printed: things land with weight (heavy spring for type, snappy for HUD), squash on impact, follow-through
on hanging things. Overshoot only on scale and pendulums, never on type position. Motion blur on everything fast
(VIDEO.motionBlur 8, shutter 0.5).

## HUD (persistent frame, outside the camera)
Print-shop sheet furniture: registration targets (circle + cross) mid-left and mid-right edges, crop marks at the four
corners, a colour bar of ink swatches along the bottom (inks used so far filled, unused as outlines), top-left
"CLAUDE / MOTION REEL 2026", top-right "PULL 0n/07 · INK NAME", bottom-left timecode + frame, bottom-right "126 BPM"
with a beat pip, a thin pass-progress rule under the swatches. Colour of the HUD = the chapter's contrast ink.

## Pacing (from the reference, put on 126 BPM: beat 0.476 s, bar 1.905 s)
14 shots, mean 1.07 s. Lengths in beats: 4 · 3.5 · 4.5 | 1 · 0.5 · 1.5 · 0.5 | 4.5 · 3.5 | 1 · 1 · 1 · 1 | 4.
Hook in frame 0; burst of morphs at 5.7-7.4 s; showpieces 7.4-11.2 s; accelerating type 11.2-13.1 s; end card holds 1.9 s.

## Techniques (what makes the reference look expensive, and how this film does its own version)
| Technique in the reference | When | Ours, and how it is built |
|---|---|---|
| Persistent HUD that says "designer's reel" | every shot | print-sheet furniture (above); drawn after the camera transform, chapter-coloured |
| Colour-block chapters | each chapter | one earth ink ground per pull; hard switch on the cut |
| Type pairing (extended black + italic serif + mono) | titles | condensed DIN stack + Rockwell slab + PT Mono |
| A showpiece per chapter, each a different craft | 7 chapters | registration slam, squash/stretch stack, crane pendulum chain, halftone SDF morphs, marching-squares contour map, 3D pin-field terrain (perspective divide), 4 kinetic verbs |
| Burst of very short morphs | 5.6-7.5 s | halftone field driven by an SDF that morphs disc->square->cross->ring, 0.24-0.71 s each |
| A different transition per cut | every cut | burn edge (noise threshold + ochre rim), squeegee wipe, ink-bleed dot growth, SDF morph x3, dot-to-contour zoom, tilt match cut, hard cut, whip, flash-of-ink cut, burn-in to end card |
| Heavy motion blur | fast moves | renderer sub-frames (8); moves made fast enough to show it (whip, slam, chain) |
| 3D faked in 2D | depth chapter | grid of pins, perspective divide, painter's order back-to-front, height-banded inks |
| SFX on pops over a beat bed | cuts/impacts | cue() from T: thud on slams, swipe on squeegee, swoosh on whips, click on morphs, riser into end card |
| End card built from the film | last 1.9 s | the disc from the hook returns behind CLAUDE; the inks of every pull snap into register |

## Never
Centred text on a flat gradient; fades between shots; cream/beige full-frame ground; glow blobs; a smooth gradient
anywhere; all elements moving at once; corner brackets copied from the reference; italic serif.
