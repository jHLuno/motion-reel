# Style guide: paper / cut-out collage (style-paper)

## Palette (5 real materials, flat, no gradients)
| Token | Hex | Material | Use |
|---|---|---|---|
| kraft | #BE9563 | brown kraft paper | ground of starter and end card; basket, peel, board |
| news | #ECE4D0 | newsprint | dough, caption strips, chips, torn rims (rim #F6F1E4 = the paper core) |
| ink | #2A2521 | black card | jar, oven, letters, night ground, halftone ink |
| cobalt | #2D4E9E | blue coloured card | fold ground, lid, rubber band, counter band |
| crust | #7B4A27 | dark brown card | baked crust, oven ground |
Shadow: rgba(28,18,10,a) only. Never a colour mix between tokens on screen (except the flat 12% darker underside of a folded flap).

## Type
- Display: Futura Extra Black (assets/FuturaXB.ttf), uppercase, each letter a separate cut piece: own seeded rotation
  ±4°, baseline jitter ±1.5% of size, lands from a lift with its own shadow, 83 ms (2 frames on twos) stagger.
- Labels: American Typewriter (macOS), lower case, on torn newsprint strips, 3.6-4.2 u.
- Hour numerals: Futura XB on torn chips, 17-19 u.

## Texture
- Every fill is a paper pattern (fibres + speckle) built once per colour, anchored to the piece (it travels with it).
- Torn edges: jagged outline (two-octave noise + per-point jag), with a lighter paper-core rim 0.4-0.9 u peeking out.
- Cut edges (scissors): straight, no rim. Letters and the jar are cut; dough, chips and strips are torn.
- Encode grain 0.03; exposure flicker ±1.6% per pose.

## Motion
- Stop-motion on twos: every animated value sampled at 12 poses/s (`onTwos`); file 24 fps, motion blur off.
- Boil: every piece re-placed per pose, ±0.5° and ±0.12 u. Never two pieces with the same seed.
- Lift: a moving piece rises (shadow offset 0.3 -> 2.6 u, blur 0.3 -> 3.5 u); it lands to lift 0 on a `base` spring.
- Transitions: paper tear (the frame rips along a jagged line, halves yanked apart, 0.5 s) or a hard cut on the beat.

## Never
- Default ban list: shockwave rings, particle bursts, RGB split, camera shake, lens flares, neon glows, grid floors,
  bouncy easing, crossfades between shots, blur-ins, glossy spheres, cinematic corridors, hyperspace tunnels, generic
  SaaS illustration, cyberpunk, AI gradients as a background, centred text on a gradient, everything fading in.
- This style: gradients of any kind, glow, smooth 60 fps tweening, motion blur, opacity fades (paper is opaque:
  things arrive by being placed, torn or flipped), vector-perfect outlines on torn pieces, a 6th colour, orange.
