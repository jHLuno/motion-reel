# Style guide: living screencast (style-screencast)

Style: **living-screencast** (styles.md). The product is the star; the film is its camera.

## Palette
| Token | Hex | Use |
|---|---|---|
| mist | #D6DEE0 -> #C5D0D3 | desktop backdrop, vertical gradient in one hue + 14 % white light pool behind the windows |
| chrome | #E3E4E6 tabs / #F7F7F8 toolbar / #FFFFFF terminal | window chrome (light macOS), hairline rgba(0,0,0,.22) |
| ink | #1D1F21 / #8A8F94 | terminal text / dim output; end label |
| product | #000 page, #1B1B1B bar, #DDD text, #0075FF range, #FF8800 ticks | the player exactly as engine.js draws it |
| inner | #F1F3EE ground, #15201A ink, #2E7D67 teal, #CFC8F3 lilac | the raw scene inside the player |
| dim | #0D1417 at 30 % | spotlight veil (ink, not black) |
The only saturated pixels are the product's own (range blue, traffic lights, teal card). No accent of the film's own.

## Type
- Product type is the product's: 13 css px `ui-monospace, Menlo` (timecode, terminal, captions), 13.33 px Arial
  (native button, select), system-ui (window chrome, popup menu).
- Inner scene display: Geist Bold 700, tracking -3 %, lower case.
- Captions: chips in the player bar's own style (#1B1B1B, #DDD mono, 26 px at 1080p, radius 0.28 em), top-left of the
  frame, outside the camera.

## Texture
Flat UI, real shadows only: windows get a 2-layer shadow (60 px blur 22 %, 6 px blur 18 %), grain 0.02 at encode.

## Motion
- Camera: one transform over the desktop; region framings on M.track (0.75-0.9 s, no bounce); follows the cursor 0.16 s
  late on a 0.7 s spring; every click pushes in 5 % and settles in ~0.6 s; zoom 1.0-2.0; creep 1.2 %/s on holds.
- Cursor: FX.cursorState path, arrives 2-3 frames early, squashes 6 % on press. No click rings.
- Presses: the control itself depresses (scale 0.96, +0.6 css px down, darker fill) for 2.5 frames + 0.09 s hold.
- Typing: 23 keys/s with ±55 % seeded variation, +50 ms after spaces and punctuation; block caret solid while typing,
  blinking 0.53/0.53 s when idle.
- Windows arrive by moving (spring 0.6 s, 4 % bounce) and leave by moving (put-away, 0.75 s, terminal first, 60 ms).

## Never
Shockwave rings, click ripples, particle bursts, RGB split, camera shake, lens flares, neon glows, grid floors, bouncy
easing, crossfades between shots, blur-ins, glossy spheres, AI gradients, centred text on a gradient, everything
fading in; UI the product does not have (no fake render button, no fake progress bar, no animated recompose: the
real page reloads); orange as an accent (the product's 2 px ticks are the only orange); dark keynote ground.
