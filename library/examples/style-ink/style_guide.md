# Style guide: ink (hand-drawn line explainer)

Named style: **ink** (a variant of "hand-drawn boil" in styles.md, built as reusable helpers in lib/styles/ink.js).

## Palette
| Token | Hex | Use |
|---|---|---|
| paper | #f2f0ea | ground, always; neutral off-white with fibres and tooth (not cream) |
| ink | #1b2030 | every line and letter (blue-black) |
| blue | #2f62b0 | wash colour 1 and the short wave |
| red | #b8343f | wash colour 2 and the long wave (madder, not orange) |
| back | #e4e0d6 | the back of a turned page only |

Saturated pixels come only from the two washes and the two coloured waves. No gradients except inside washes.

## Type
Caveat Bold (pack: assets/veti/fonts/Caveat-Bold.ttf), lower case, 13-22 u, letters revealed by a slanted pen mask,
per-letter angle +-2.5 deg, baseline +-3 % px, boil on twos. One word per page; never a sentence.

## Texture
Paper texture drawn once (mottling, ~2600 fibres, tooth noise); encode grain 0.015. Ink lines are filled
variable-width outlines (tapered ends), never constant-width canvas strokes. Washes: multiply, 26 deformed layers,
dark dried edge, granulation.

## Motion
Everything on twos (12 Hz): animation time = twos(t). Line boil 0.25-0.45 u per control point. Strokes draw on with
the ink-speed curve, 0.25-0.9 s each, staggered 0.05-0.1 s. No springs with overshoot; camera only for the zoom
through (ease-in, 0.8 s) and a 4 % push. No motion blur (twos are the look).

## Transitions
Zoom through a molecule (inside this), eraser back to paper (new topic), page turn (time passes: noon to sunset).

## Never
Shockwave rings, particle bursts, RGB split, camera shake, lens flares, neon glows, grid floors, bouncy easing,
crossfades between shots, blur-ins, glossy spheres, cinematic corridors, hyperspace tunnels, generic SaaS
illustration, cyberpunk, AI gradients as a background, centred text on a gradient, everything fading in.
Also banned here: pure black, constant-width vector strokes, perfect circles, more than 2 washes in a shot, any
smooth 60 fps motion, drop shadows on lines, orange.
