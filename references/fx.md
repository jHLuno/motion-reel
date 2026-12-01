# Effects (lib/fx.js, lib/footage.js)

`window.FX` and `window.Footage`, loaded by `engine/index.html` after `engine.js`. Canvas 2D and SVG filters only.
Every effect is a pure function of its arguments: textures are built once and cached by key (`FX.memo`), work
buffers (`FX.scratch`) are cleared and rewritten on every call. Frames still render out of order and `--verify` holds.

Worked example of every effect, one labelled shot each: `library/examples/fx-demo/` (`scene.js`, `sheet.jpg`).

Effects that read the scene behind them (`liquidGlass`, `glitch`, `freezeLook`, `freezeFrame`) read the canvas they are given:
paint the background, then the effect, then whatever sits on top.

**Use an effect when it means something.** Each one below says when not to. The style guide's banned list wins:
if it bans glitch or glow, these helpers don't make them allowed.

| Effect | One-line use | Strong in the demo |
|---|---|---|
| `floodContract` | a transition that replaces the crossfade: "this becomes the next scene" | yes |
| `iris` | close onto a point, open on the next shot | yes |
| `goo` | blobs that merge and split with liquid necks | yes |
| `liquidGlass` | refracting glass panel over the live scene | yes |
| `aurora` | real aurora curtains, a breathing form, or the old soft fields, with light leaks | yes |
| `morph` / `resample` | one outline becoming another | yes |
| `textToParticles` | a word assembled from (or dissolved into) dust | yes |
| `lightLayer` | glow that reads as light; black shapes occlude it | yes |
| `lightReveal` | a glint sweep that leaves the subject lit | ok |
| `glitch` | broken-signal hit, held 2-4 frames | yes |
| `boil` | hand-drawn jitter, reseeded 12 times a second per element | ok |
| `cursor` / `drag` | a believable pointer: arrive, press, drag, release | yes |
| `hitPulse` | the visual side of a sound cue | yes |
| `scrambleNumber` | a statistic that resolves digit by digit | yes |
| `toast` | captions as a UI notification | ok |
| `carousel` / `project` | 2.5D ring of cards with floor reflection (real 3D: `GL.carousel`) | ok |
| `snapGrid` | loose tiles snap into a grid on the beat | yes |
| `freeze` / `freezeFrame` | stop time on the turn: held frame, viewfinder HUD, hard release | yes |
| `Footage.draw` | owned video clips, frame-exact | yes |

## Transitions

### floodContract(c, t, {at, x, y, r, color, grow=0.3, hold=0.12, to, preset})
A shape at (x, y) grows past the frame corners (1.15 x the diagonal, `in` curve, 0.3 s), holds full cover, then
contracts on a spring (size in log space, so the shrink is visible the whole way) into `to = {x, y, w, h, r}`:
the shape of something in the next scene. Returns `{phase, swap}`: paint the outgoing scene while `!swap`, the
incoming one after, and call this on top (or inside the incoming scene's backdrop, so glass and light treat it as
scene).
- Use: changing chapters when an element of the next scene can receive the flood (a button, a disc, a card).
- Not: when nothing in the next scene matches; then a hard cut is better than a flood that lands on nothing.
- Numbers: grow 0.25-0.35 s; hold 0.08-0.15 s (one beat at most); the flood colour is the accent.
```js
const f = FX.floodContract(c, t, { at: T.flood, x: btn.x, y: btn.y, r: btn.r, color: STYLE.accent, to: { x, y, w, h, r } });
```

### iris(c, {x, y, amount, rot, color, edge, blades=6})
Six blades around a hexagon aperture, each made of two aperture vertices and their edge extensions, so they
pinwheel as `amount` goes 0 (open, draws nothing) to 1 (closed). Rotation defaults to `amount * 1.1` rad.
- Use: closing onto a subject (a dot, a face, a logo) and opening the next shot from the same point.
- Not: as a generic wipe; it is a camera gesture and reads as "film".
- Numbers: close 0.35-0.4 s on `FX.ease.in`, open 0.4-0.5 s on `FX.ease.out`; blade colour 1-2 steps off black.
```js
FX.iris(c, { x, y, amount: FX.ease.in(M.clamp((t - (T.cut - 0.38)) / 0.38)) });
```

## Material and light

### goo(c, draw, {blur=16, color, sharp=true})
`draw(g)` paints opaque blobs. They are blurred, alpha-thresholded through an SVG `feColorMatrix` (`18 -7`), so
nearby blobs join with liquid necks, then the sharp source is drawn on top to keep crisp edges.
- Use: a shape splitting off or absorbing others; morph endpoints with a liquid personality.
- Not: on text (the threshold eats counters) or on gradients (use `color` to recolour after the threshold).
- Numbers: blur 12-20 px at 1080p; keep blobs at least 2x the blur radius or they vanish.

### liquidGlass(c, {x, y, w, h, r, strength, bevel=0.55, zoom=0.06, chroma=0.06, frost=1.5, tint, rim=0.32, specular=0.5, shade=0.18, shadow=0.3, key})
A rounded-rect lens over whatever is on `c`. The scene behind is copied (frosted), then remapped through a cached
displacement map from the rounded-rect distance field: strong refraction in the bevel band, slight magnification
inside, each colour channel displaced by 1, 1.03 and 1.06 x (chromatic edge). Then tint, inner shade, rim light
and a specular streak. No `backdrop-filter` (Chromium misreads displacement maps there).
- Use: a panel or control moving over busy content: type, lines, a strong colour shape. Refraction only shows
  over detail; over a flat colour it looks like grey plastic.
- Not: over a dark empty background, or more than 2-3 panes (CPU per pixel; keep each under ~600k px).
- Numbers: strength defaults to 22% of the short side; chroma 0.04-0.08; rim 0.25-0.35; tint 5-10% white.
  Give two panes different `key`s.
```js
glassBackdrop(c, L, t);                                  // type, grid, a disc: things to bend
FX.liquidGlass(c, { x, y, w: L.W * 0.4, h: L.H * 0.3, r: L.H * 0.15 });
```

### aurora(c, t, {mode='curtain', colors, base, period=30, amp=1, gain=1, res=6, leak=0, grain=0.04 (0.012 dither when VIDEO.grain is set), ...})
Per-pixel fields of t at 1/`res` size, upscaled, then light leaks and grain. Three modes:
- `curtain` (default): folded curtains with a lit lower hem, vertical rays rising and fading, colour shifting with
  height (`colors[0]` at the hem, later colours above). Night-sky lift at the top. The real thing, not blobs.
- `breath` (`cx, cy, radius=0.3, breath=6.5`): one form with a domain-warped edge that breathes in and out every
  `breath` s, slow inner currents, a faint rim and halo. `colors` run centre -> edge (`['#fff3e0', '#ff8a4c',
  '#7a2cff', '#1b0f3a']`). A presence for an assistant, a calm brand, an end card.
- `fields`: the old soft blobs (`blur`, `alpha`). The stock AI gradient: only when a style asks for exactly that.
`leak` 0..1 adds two warm leaks drifting in from the frame edges (`FX.lightLeak(c, t, {amount, color})` alone).
- Use: an opener or end card behind type; curtain with type above the hem, breath with type in the form.
- Not: as the whole film's look. Keep type contrast: `gain` 0.6-0.9 under small type.
- Numbers: `period` 20-40 s (slow), `amp` 0.6-1.2, `res` 6 (4 for a hero close-up); film grain comes from VIDEO.grain. Cost ~25 ms
  a frame at 1080p. Pass `t + offset` to pick a good-looking phase.

### lightLayer(c, draw, {bloom=[4,16], strength=[0.9,0.75], radius=[3,4], core=1})
`draw(g)` paints light into a transparent layer; it is added with `lighter`, then 1/4 and 1/16 downscaled,
blurred copies are added on top. Black drawn into the layer occludes light (a word in front of rays).
- Use: rays, neon strokes, underlines that glow, a light behind a silhouette.
- Not: on large bright areas (everything washes out); not as a drop shadow.
- Numbers: light colours mid-bright (the bloom adds the rest); strength 0.7-1.0.

### lightReveal(c, t, {t0, dur=1.1, x, y, w, h, draw, angle=18, band=0.18, glint=0.85, dim=0.1})
The subject (`draw(g)`) waits at `dim`; a slanted band crosses its box on the camera curve, leaving it lit and
adding a glint.
- Use: a title or logo that should feel lit, once.
- Not: twice in a film, or on small text. Keep `dur` <= 1.3 s and `band` <= 0.2.

## Shape and type

### morph(A, B, p, N=240), resample(pts, N), shape.{circle, ngon, star, roundRect, heart}
Outlines are resampled to N points by arc length; B's start index and winding are chosen to minimise travel (shapes
centred first), then mixed point to point. For a chain of shapes, align each to the previous once
(`a1 = FX.morph(a0, S1, 1)`) and sum one spring per change, like `M.track`, so changes can overlap without kinks.
- Use: "this becomes that": icon to icon, button to card, logo from the film's shapes.
- Not: between shapes with holes (letters); use particles or a mask instead.
- Numbers: N 240; springs 0.45-0.55 s with bounce 0.1-0.15; 0.4-0.5 s between changes.

### textToParticles(c, t, {text, font, px, x, y, t0, t1, n=5000, colors, dot, spread=0.55, from='scatter', swirl=1, preset})
The text is drawn offscreen and sampled into `n` points (cached). Each particle flies from `from` ('scatter' or
`{x, y, r}`) on its own delayed spring (delay mostly left to right), swirled by curl noise that fades as it lands.
`t1` sends them out again.
- Use: a word assembled from dust; a logo formed from a burst.
- Not: for body copy, or held longer than ~1.5 s (it reads as noise once formed).
- Numbers: n 5-8k at 1080p; spread 0.4-0.6 s; preset ~0.75-1 s; repeat the ink colour in `colors` to weight it.

### scrambleNumber(t, {t0, text, step=0.07, hz=30, lead=0.25, order, noise, before}) and drawTabular(c, str, x, y, {align, locked})
Glyph noise that locks into `text` a character at a time (a 16th note at 120 BPM = 0.125 s; 0.06-0.08 feels
faster). `drawTabular` draws digits in fixed cells so the line never jitters; `locked(i)` returns alpha per char.
- Use: one proof number per film. Put a `hitPulse` on the last lock.
- Real data: pass `noise: '–'` (placeholders) so no frame shows a plausible but false value; random digits ("$7.4T")
  are fine only for a showreel or an invented stat. Or count up between two real values instead.
- Not: for every number on screen.

## Time and texture

### hitPulse(t, cue | [cues], {attack=2/60, tau=5/60})
0 before the cue, peaks 2 frames after, decays with tau. Drive scale (+3-4%), glow, a border colour with it.

### glitch(c, t, {amount, t0, seed, split=8, slices=5, shift=0.06})
Channel split plus seeded horizontal slice shifts on whatever is on `c`. Each glitch state is held 2-4 frames
(lengths seeded from `t0`), so it reads as signal loss, not static. Drive `amount` with `hitPulse(t, cues, {tau: 0.1})`.
- Use: on a hit, 1-3 times in a film, in a style that allows it.
- Not: as a constant texture. Hooklab's banned list names RGB split: check the style guide.

### boil(key, t, hz=12), boilPts(pts, key, t, amp, hz), onTwos(t, fps=24)
A random stream reseeded `hz` times a second, one per element key, so moving one element never re-rolls the rest.
- Use: hand-drawn underlines, doodles, a letter that should feel drawn. amp 0.3-0.8% of the short side.
- Not: on UI or product type; it reads as unfinished.

### freeze(t, at, dur, {shift}), freezeFrame(c, t, {at, dur, fps, ...}), freezeLook(c, amount, {sat, spot})
`freeze` returns the time to paint with: held at `at` during the freeze; `shift: true` resumes where it stopped.
`freezeFrame` is the whole treatment, drawn over the held picture. Everything is hard, nothing fades:
- in, on the frame: a 3-frame decaying flash, colour drains to `sat` (0.45) with a contrast lift, brightness stays (a dimmed
  freeze reads as a render error); a thin viewfinder frame draws in from the corners in 0.12 s; HUD chips: SMPTE
  timecode of the held frame (left) and a running `HOLD 0.42` counter with one steady accent dot (right).
- hold: the held frame creeps in 1.5 % (`creep`): time stopped, camera not.
- out at `at + dur`: HUD gone, colour back, the picture kicks in by `punch` (3 %) and settles in 0.18 s, plus a
  second 3-frame flash.
```js
const fz = FX.freeze(t, T.turn, 0.7, { shift: true });
paintShot(c, L, fz.t);                                        // the scene at the held time
FX.freezeFrame(c, t, { at: T.turn, dur: 0.7, fps: VIDEO.fps, accent: STYLE.accent });
```
Sound: cut music and effects to digital silence for the hold; the release lands on a hit (`cue(T.turn + 0.7, 'hit')`).
`freezeLook` alone is the colour part (`spot: {x, y, r}` keeps one circle in colour, hard-edged).
- Use: the turn of a dark-keynote film, "look at this one" in a busy shot; 0.4-0.9 s.
- Not: twice in one film; not on a static frame (nothing to stop).

## UI

### cursor(c, t, {path, clicks, holds, size, color}), cursorState(t, ...), drag(t, {t0, t1, follow, rest, to, preset})
`path` is `[[time, x, y], ...]` targets on track springs (no kinks when it retargets). Put each move ~0.35-0.4 s
before its click: it arrives 2-3 frames early, then the press squashes it (6%) for 3 frames with a ring.
`drag`: between grab and release the value moves 1:1 with `follow(t)` (pass the cursor position), with no jump at
the grab; after release it springs back to `rest` (or to `to`). Tilt the dragged thing by its offset for weight.
- Numbers: cursor `size` = 0.16 u (about 26 px tall at 1080p); release spring 0.55-0.6 s, bounce 0.25-0.3.

### toast(c, t, {t0, t1, text, x, y, px, font, bg, ink, accent, icon})
A caption as a UI notification: rises with one small overshoot (back 1.3), sits, leaves by moving down and
shrinking. Use for one short line per beat; read time words/3 + 0.6 s.

### snapGrid(c, t, {t0, cols, rows, x, y, w, h, gap, draw, stagger=0.03, scatter=1, preset})
Tiles drift loose, then snap into the grid from the centre out on snappy springs; grid lines draw on as they land.
`draw(g, i, w, h, p)` paints tile i centred on the origin.

## Fake 3D

### project([x, y, z], {cx, cy, f}), camScale(zoom, z), carousel(c, t, {...})
`project` is a perspective divide (`s = f / (f + z)`). `camScale` is the 2.5D camera: the scale of a layer at depth
`z` for a camera `zoom`, `1 / (1/zoom - z)`. `carousel` draws a ring of `n` cards (faces cached by key; set
`animated: true` to redraw every frame) as true trapezoids (40 vertical strips each), far cards fogged into the
background, each with a floor reflection (flipped copy at 20-30% fading over 45% of its height). Rotate it with an
`M.track` of angle steps on the beat.
- Not: for more than ~10 cards, or cards with fine text (strip resampling softens it). For a hero carousel with
  real content use `GL.carousel` (references/3d.md): true 3D, studio light, sharp type, DOF, real reflections.

## Footage (lib/footage.js)

Owned clips, frame-exact at any t. `scene()` may be async; the renderer awaits each frame.
```bash
# JPEG sequence (preferred: every frame is its own file)
ffmpeg -i clip.mov -vf "fps=30,scale=960:-2" -q:v 3 footage/clip/%04d.jpg
ls footage/clip | wc -l            # -> count
# all-intra video (every frame a keyframe, so a seek lands exactly)
ffmpeg -i clip.mov -vf "fps=30,scale=960:-2" -c:v libx264 -g 1 -bf 0 -crf 16 -pix_fmt yuv420p -an footage/clip.mp4
```
```js
Footage.add('clip', { dir: 'footage/clip', fps: 30, count: 90 });         // or Footage.addVideo('clip', { src: 'footage/clip.mp4', fps: 30 })
scene(async (t, L) => {
  await Footage.draw(L.ctx, 'clip', t - T.hero, { x, y, w, h, fit: 'cover', r: L.u * 1.4 });
  const k = Footage.index('clip', t - T.hero);                             // the frame number, for a timecode
});
```
`Footage.frame(name, t)` returns the decoded image; clips loop by default (`loop: false` holds the last frame).
Decoded frames are kept in an LRU of 96. The video route seeks to mid-frame and awaits `seeked` (plus a video
frame callback) every time, so it is slower than the sequence; use it when the file count matters.
Only owned or licensed footage: the media pack's clips are for tests.
