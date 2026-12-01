# Style guide: studio3d (product hero, Blender lane)

## Palette
| Token | Hex | Use |
|---|---|---|
| void | #050506 | ground, letterbox, anything not lit |
| floor | #0D0E11 | the floor's lit falloff (from the render; never painted) |
| steel | #D9DDE2 | type, leader lines |
| mute | #6B717A | secondary type, unlit letters of the name |
| el | #5FE3CF | the one accent: backlight, callout rings, swatch ring. Nothing else is coloured |
Gold and black appear only as the product's own material (swatch dots).

## Type
- Name: Grotesk Mince (thin), uppercase, tracking 0.42 -> 0.30 em while it settles; 15-18 u high.
- Spec callouts: Disket Mono Regular, uppercase, 2.6 u; sub line Grotesk Regular 2.2 u at 60 %.
- Never more than two text blocks on screen; type sits on the dark floor, never on the product.

## Texture
- Real reflections from Blender (EEVEE, AgX Medium High Contrast); grain 0.03 at encode; vignette 0.5-0.6.
- One cool light leak from the rim side at <= 0.12.

## Motion
- Camera: arcs <= 2.5 deg/s, pushes 2-9 %/s, constant, entered moving; cut before the move ends.
- Product events (explode, snap, swap) on downbeats; the snap is the only spring with bounce (0.15).
- Callouts draw on (snappy 0.3 s), labels wipe 60 ms behind; retract before the cut.

## Never
Orange, cream, aurora, carousel, glass lens; shockwave rings, particle bursts, RGB split, camera shake, lens flares,
neon glows, grid floors, bouncy type, crossfades between shots, blur-ins, glossy spheres, AI gradients, centred text
on a gradient, everything fading in. Also: a visible horizon, a white sweep background, more than one accent,
spinning the product faster than 25 deg/s, a light sweep twice in one shot.
