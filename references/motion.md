# Motion

Cheap motion eases from A to B on a fixed curve. Expensive motion has mass: it accelerates, overshoots a hair,
settles. All of it stays a pure function of time, so `seek(t)` can paint any frame directly.

## Springs (lib/motion.js)

```js
M.to(t, t0, from, to, 'snappy')          // one move starting at t0; numbers, [x, y] arrays or {x, y, s} objects
M.track(t, [[0, x0], [T.a, x1], [T.b, x2, 'heavy']], 'base')   // a value that changes target several times
M.loopTrack(t, keys, VIDEO.duration)    // track() for loops: springs from the end carry over the seam
M.spring(dt, { duration: 0.4, bounce: 0.1 })                   // raw progress, 0 -> 1 (may overshoot)
M.stagger(t, t0, i, 0.05)                // local time of the i-th item of a group
M.mixColor('#ff4d2e', '#101014', p)      // colour mix in OKLab: no grey mud halfway
M.rng('stars'), M.hash(i), M.noise(x)    // randomness seeded by a name, never by the frame
M.step(t, 8)                             // a value held for 1/8 s: boil, hand-held jitter, stop-motion feel
```

| Preset | duration / bounce | For |
|---|---|---|
| `snappy` | 0.32 s / 0.12 | buttons, toggles, cursor, leading edges, UI state changes |
| `base` | 0.55 s / 0.06 | cards, containers, panels, camera moves |
| `heavy` | 0.95 s / 0 | big type, 3D objects, logo lockups: mass, no overshoot |
| `playful` | 0.6 s / 0.38 | mascots, stickers, emoji: overshoot you can see |

Overshoot on scale reads as energy; overshoot on text position or a box's width reads as jitter. Tiny overshoot on
UI, none on type.

**Why `track`**: when a target changes (the cursor moves on before it arrived, a container resizes twice) a restarted
spring kinks. `track` adds one spring per change, each starting at its own time; the motion stays continuous and
frame 812 still needs no simulation of frames 0-811.

To convert a film that used easing curves: "Replace every easing curve with closed-form springs from lib/motion.js.
Tiny overshoot on UI, none on type. Any value with more than one target uses M.track." One pass over the file.

## Timing that reads (60 fps reels)

| Thing | Value |
|---|---|
| Shot length in a 15 s reel | 1.2-2.5 s; 6-8 shots; a new technique every shot |
| Hook | something moving in frame 0; the idea readable by 1.5 s |
| A pop / reveal | the change in 2-4 frames, then a hold. Ease the settle, not the change |
| Stagger in a group | 30-80 ms; the most important item first |
| Anticipation | 3-6 frames the opposite way before a big move |
| Hold on a read (a line of copy) | letters / 15 + 1.5 s after it lands; captions >= max(1.8 s, speech + 0.6 s); title cards >= 4 s; keep it alive (drift, breathing ±1.5%) |
| Siblings (no twinning) | never the same curve, phase and amount: offset seeds and phases, stagger, vary amplitude ±10-20 % |
| A landing | hold ~0.25 s before the next move; never cut on the impact frame |
| Cursor | arrives 2-3 frames before the click; click = squash 0.94-0.96 for 3 frames |
| End card | 1.2-2 s, everything settled, one element still breathing |

## Kinetic type

- Set type against the safe-area grid (`L.safe`), not the centre of the frame. Size with `L.fit()` per format.
- Words arrive by moving: a mask that wipes (draw text clipped to a rect whose width is a spring), a slide from
  behind a baseline, letters on staggered snappy springs, a scale-in from 1.15 with no overshoot.
- One idea per screen; 2-5 words at hero size. Long sentences go small, like subtitles.
- In 9:16, use the height: stack the layout vertically and scale the subject up. A layout designed wide and
  dropped into a tall frame leaves the bottom half empty. Keep text out of the bottom 20% (feed UI), not pictures.
- Hierarchy by size and weight, not by colour alone. Check the 1:1 thumbnail: if the hero word isn't readable at
  320 px wide, it's too long or too thin.
- Kerning and tracking: big condensed type wants tighter tracking (canvas: `ctx.letterSpacing = '-0.02em'`).

## Motion blur

Fast moves without blur strobe and look cheap; every reference film in the Opus 5.5 wave that looked expensive had
it. The renderer does it for you: each frame is `VIDEO.motionBlur` sub-frames spread over the shutter
(`VIDEO.shutter`, 0.5 = the film look), averaged. 4 suits UI films; 8-12 for whip pans, slams and fast type (if a
fast move shows stepped copies instead of a smear in a frame grab, raise it); 1 for drafts.
Sheets, strips and stills are sharp single moments, so judge blur on the encoded video. Because it is real
sub-frame sampling, it only works if `scene.js` is a pure function of time (it is, or `--verify` fails).
Don't fake blur with CSS filters on moving things: it smears in place instead of along the path.

## Camera

The camera is one transform on the scene layer (`ctx.translate/scale/rotate` around a pivot), set per shot: locked,
slow push (+3-8% over the shot, `heavy`), pan (keep zoom >= 104% so edges never show), whip (2-4 frames, with
motion blur: draw the frame 3-5 times at sub-frame offsets with low alpha). Keep overlays (captions, logo bug,
progress bar) outside the camera.

## Transitions: each one should mean something

| Transition | Meaning | How |
|---|---|---|
| Hard cut on the beat | "next" | change shot at `G.at(n)`; the default |
| Morph | "this becomes that" | the outgoing shape's geometry tracks into the incoming one |
| Match cut | "same thing, new context" | same shape/position across the cut |
| Mask wipe in the accent colour | "new chapter" | a rect/circle whose size is a spring covers, cut under full cover, uncovers |
| Zoom through | "inside this" | scale the camera into an element until it fills the frame, cut to its contents |
| Whip | "meanwhile" | 3-frame blurred pan |

Crossfades are for light and time passing, not for changing shots.

## Texture and finish

A flat fill is unfinished unless the style guide says flat. Film grain goes on at encode: `VIDEO.grain` 0.02-0.05
(0.035 default; seeded, temporal, strongest in midtones). Never also draw grain in the page: page grain makes every
frame incompressible and slows the motion-blur average. `FX.grain` is for a local texture or a dither only. Also a
vignette, a subtle gradient in the bg colour's own hue, real screenshots with a 1-2 px inner shadow.
Make expensive textures once in `window.preload` (offscreen canvases), then draw them per frame.

## Holds need life

Nothing should be perfectly still for more than ~1 s unless stillness is the point (qc.mjs flags dead stretches):
breathing scale (±1-2%), light drifting across, grain, a blink, the cursor idling, background parallax.
