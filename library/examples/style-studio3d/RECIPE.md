# Recipe: studio3d (photoreal 3D product hero, Blender lane)

**studio3d** [blender] (a physical product that must read as photographed: watches, headphones, devices, bottles;
12-20 s launch or teaser; also the hero shots inside a longer brand film)
- Ground is the unlit studio: frame edges <= #0D0E11 after the grade (vignette 0.55-0.6); a floor that reflects
  the product but shows no horizon (floor spec <= 0.1, roughness >= 0.5, colour <= #050506). A white or grey sweep
  background is banned.
- Light: 3-4 area lights (warm tall key front-left, cool rim behind, small overhead, near-zero fill), AgX Medium High
  Contrast. Edges and highlights describe the form; >= 50 % of the frame stays below 10 % luminance.
- One material story (here brushed steel) and one accent colour that comes from the product itself (here the EL
  backlight teal #5FE3CF). The accent appears only as light: the glow, callout rings, the swatch ring.
- Grammar, one shot each, 2.1-3.4 s (2-6 beats at 100-120 BPM): dark open (rim only) -> light-sweep reveal with the
  strip centred on the drop -> macro at f/2 with one rack focus -> state change or explode snapping on a downbeat ->
  colourway swap on beats -> name lockup lit by a last sweep.
- Camera: arc <= 2.5 deg/s, push 2-9 %/s, constant and already at speed on frame 0; cut before a move lands.
  Explode axis at 30-60 deg to the view (seen from straight above, a lift reads as nothing).
- Type: thin grotesk name (15-18 u, tracking 0.42 -> 0.30 em over 3 s, lit letter by letter by the sweep band),
  mono spec callouts 2.6-2.8 u pinned to projected 3D points with a leader that draws in 0.3 s. Max two text blocks;
  type sits on the dark floor, never across the product.
- Sound: dark mid-energy track at 100-120 BPM with the drop on the reveal; a tuned double pip (the product's own
  voice) at the state change and at the name; pops on colourway swaps; 1.2-1.7 salient hits/s at most.
- 30 fps by default in this lane (EEVEE at 1080x1920, 16 samples: ~2-2.7 s/frame; 60 fps doubles a 15-20 min bake).
- Banned here: spinning the product > 25 deg/s, a second sweep in one shot, crossfades, flares, bloom on anything
  but the product's own light, floating text on the product, any accent not emitted by the product.

## Helpers

`$SKILL/scripts/blender/studio_shots.py` (Blender side; one JSON spec for the whole film, see its header)
- spec `split` / `rename`: split a material into its own part (the crystal) and give parts short names.
- spec `crystal`: replace a model's glass with clear glass (transparent + fresnel glossy).
- spec `colourways` + shot `colourway`: luminance x tint on metal areas (metallic mask), switched at beat times.
- spec `glow` + shot `glow`: an emissive UV patch (backlight / LED) with stepped levels ramping over 2 frames.
- shot `cam`: arc / rise / push / truck / roll / lens shift, constant, with optional `land` ease into a hold.
- shot `focus`: rack focus between named points (smootherstep over `rack` s).
- shot `sweep`: an area-light strip moving through the scene with a sin envelope (the light-sweep reveal).
- shot `light_gain` / `light_keys`: per-shot and animated multipliers on the studio lights (dark open = key 0.08).
- shot `explode`: parts drift out (critically damped) and snap home (underdamped) at `back`.
- shot `points`: named 3D points (optionally riding a part) exported per frame to points.json and points.js.
- `--still t --scale 0.4` look-dev; `--frames a:b` partial re-render (points stay whole); `--probe` part bounds.

`$SKILL/engine/lib/styles/studio3d.js` (`STYLES.studio3d`, canvas side)
- `add(name, {dir, fps})`: register a baked shot (count from its points.js).
- `view(L, {zoom, zoomRate})`: the cover transform shared by the draw and every point of the shot.
- `draw(ctx, name, tl, L, view)`: the shot's frame at shot time tl.
- `point(name, key, tl, view)`: a projected 3D point in canvas px (interpolated between baked frames).
- `callout(c, t, {...})`: ring + elbow leader + wiping label pinned to a point; retracts at t1.
- `bloom(c, p, {...})`: screen-blended glow at a point (the backlight).
- `sweepBand(t, t0, dur)`: where the light band is across a word, to light type with the same sweep as the 3D.
- `lockup(c, t, {...})`: the name, tracking closing slowly, letters lit under the band.
- `swatches(c, t, {...})`: colourway dots with an accent ring sliding on a spring and a swapping label.
- `grade(c, L, {...})`, `leak(c, L, t, {...})`: vignette + shadow tint; a slow cool edge light <= 0.12.

## Pitfalls

| Symptom | Cause | Fix |
|---|---|---|
| Crystal renders as a grey, scratched, opaque plate | Poly Haven glTF with JPG textures: the glass's alpha map is not in the glTF, so alpha = 1 | spec `crystal` replaces the glass with transparent + fresnel glossy |
| Background is a light grey sweep, not a dark studio | floor specular reflects the big area lights (worst at low camera angles) | floor spec 0.05, roughness 0.6, colour #030304; lights with `spread` 40-70 deg; vignette in the grade |
| Whole frame blown out | light powers scaled to the bracelet length (R^2) | set lights per film in the spec, in W, for the product's real size (here 60-240 W at 2 m) |
| The explode does nothing on screen | parts lift along the view axis (top-down) | camera pitch 55-60 deg for the explode shot |
| Overhead light washes the dial | the crystal mirrors the top soft box when the camera looks straight down | `light_gain: {top: 0.15}` in face shots |
| 60 fps bake too slow | EEVEE 1080x1920 at 16 samples is ~2-2.7 s/frame on this machine with other renders running | 30 fps film (motionBlur 1), or 60 fps at scale 0.75 |
