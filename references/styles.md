# Styles: named looks with checkable numbers

Pick one at gate 2 and write its name into `style_guide.md`. A named style beats a described one: every entry below
has numbers you can check in a frame or a strip. The style sets the craft rules; the palette and type still come from
the brand or the reference. Effects marked **[fx]** are in `lib/fx.js` (`fx.md`), **[gl]** need the WebGL lane
(`3d.md`), **[blender]** the Blender lane.

Every style inherits the default ban list in `brief.md`. "Signature" = the one move the film is remembered by.

## Software and product

**dark-keynote** (launches of software, AI, dev tools; 25-45 s demo-led or the demo part of a story film)
- Near-black ground (#08-#14 L*), one accent; "if two things are accent-coloured, one is wrong". A problem colour
  that never returns after the turn. Saturated pixels <= 20 %.
- One sans, tight tracking (-1 to -3 %); captions as small UI toasts; numbers set huge.
- Motion: fast-out, one small overshoot (back, s ~1.3); things leave by design, nothing just fades; UI expand and
  collapse start one frame before the beat so the beat frame is ~80 % open.
- Moves: generated accumulation (rows pile up), snap grid, freeze (picture and sound to zero), light reveal <= 1.3 s
  with glint <= 20 % [fx lightReveal], number from glyph noise [fx scrambleNumber], type streams, put-away.
- Sound: two families (problem: detuned, scattered; product: one key, tuned). 2 real silences.
- Signature: the turn (freeze or black) followed by the reveal sound.

**living-screencast** (UI tours and demos of a real product; the product is the star, the film is its camera)
- The product's own UI, rebuilt from its code (read the HTML/CSS/JS, screenshot it in headless Chrome at 2x and match
  colours, sizes and spacing in css px; one scale factor css -> world, here 1.125). Nothing the product does not do:
  no fake buttons, no invented animations. A page that reloads shows its 0.1 s blank page; an action that has no
  button (a CLI step) is typed in a real terminal with the tool's real output format.
- Ground: a calm tinted desktop (one hue, vertical gradient, L* 80-88, chroma < 0.03, + 14 % white light pool),
  light macOS window chrome, two-layer window shadow (60 px / 22 % and 6 px / 18 % at 1080p). The only saturated
  pixels are the product's own; the film adds no accent colour.
- Diegetic title: the browser tab or terminal title bar names the film (here `style-screencast`, `project — node
  render.mjs`); captions are chips in the product's own style (its bar colour, its mono), 30 px at 1080p, top-left,
  outside the camera, 1-4 words, held >= letters/15 + 1.5 s.
- Camera: one transform over the desktop. Region framings 1.0-2.0x on 0.75-0.9 s springs with no bounce (the "zoom
  into a region" move); follows the cursor 0.16 s late on a 0.7 s spring (blend 0.25-0.55 while the cursor works);
  every click pushes in 5 % (4-8) and settles in ~0.6 s; 1.2 %/s creep on a held end frame. Frame whole windows
  when they fit (a terminal at 1.86x); never pan a window's edge out of frame.
- Cursor: arrow at 1.35x world size, drawn under the camera so it zooms with the UI; arrives 2-3 frames before its
  press, squashes 6 %. No click rings, no ripples: the control itself depresses (scale 0.96, +0.6 css px down, fill
  one step darker) in 2.5 frames, holds 0.09 s, springs back.
- State changes carry the film: empty -> working -> result (raw scene -> scrubbed -> recomposed -> typed -> 7
  progress lines -> `wrote …mp4` -> the finished frame). One beat (~0.55 s at 110 BPM) per state change minimum.
- Focus: a spotlight veil of ink #0D1417 at 22-30 % over everything but the key element (stage, then the active
  terminal), arriving and leaving on `base` springs; the active window's traffic lights are coloured, the inactive
  one's grey.
- Typing: 23 keys/s with ±55 % seeded variation, +50 ms after spaces and punctuation, an occasional 1.4-key hesitation;
  block caret solid while typing, blinking 0.53/0.53 s idle; one quiet key sample per key (vol 0.16, pitch ±15 %).
- Transitions: the camera is the transition (region moves, pull-backs). The one "becomes" move: the output path in
  the terminal grows into the finished frame (0.75 s spring) while the windows are put away downwards (0.75 s,
  browser first, terminal 0.44 s later). Hard cuts and crossfades: none.
- Sound: light, precise, mid energy, 95-120 BPM, no drop (here Colorful Cat - Tokiha-iro, 110.6 BPM). Pack clicks
  ~10-15 dB under the music, one per press; a soft chime when the result is written; nothing on drags or drifts.
- Banned here: click rings/ripples, glows, camera shake, dark-keynote ground, an orange accent, crossfades, UI the
  product does not have, animating a change the product makes instantly.
- Helpers: `engine/lib/styles/screencast.js` (`window.STYLES.screencast`; load after engine.js and fx.js). Full helper
  list and pitfalls: `library/examples/style-screencast/RECIPE.md`; working film: `style-screencast`.

**one-shape morph** (UI loops, feature reels; see `spec.md`)
- One element never cut; geometry and colour on `M.loopTrack`; content swaps with a short blur inside the morph.
- An action on every beat (120 BPM); two-spring edges; camera keeps the state at ~60 % of frame.
- Loop: last frame equals first, cursor speed included.

**liquid-glass continuous** (premium launches; "nothing fades, blurs or cuts")
- Every scene is made out of the previous one: flood-and-contract [fx floodContract], iris [fx iris], morph.
- Glass panels: refraction of the scene behind, 1 px rim at 30 %, top specular, 5-10 % fill [fx liquidGlass].
- Banned in this style: crossfades, blur-ins, 3D flips, particles, glows, holds over 1 s.
- Footage, if any, all-intra and awaited per frame (`footage.js`).

**data story, light** (metrics, results, public data with one clear story; social 1:1 or 4:5, 10-15 s)
Use when the number is the news: growth, a record, a before/after. Not for brand mood or product UI tours.

- Ground a cool light grey (#E9EBEE, L* ~93, chroma < 3), never cream. Ink #111317, gridlines #C6CAD1 at
  0.11 u (1.5 px at 1440), labels #6A707A. **One accent = the data** (#2B39F0): the line, its head, its 10 % area,
  the hero number, the "now" units. Saturated pixels <= 5 % of the frame until the comparison (qc: 2 %).
- One grotesk with fixed-cell figures (Geist 400/600/700/900 from the pack). Hero number 11-13 u Black, tracking
  -3 %; headline 3.4 u Bold; axis labels 1.9 u Regular; small print 1.55 u. Every number goes through
  `FX.drawTabular` (no digit ever shifts its neighbours).
- Draw order is meaning: gridlines and baseline draw on first (0.7 s spring, 35 ms stagger, bottom first), then
  the data, then the value, then the annotation. An annotation arrives >= 0.4 s after the value it explains.
- One chart type per film. Line: draws along its length at a speed set by monotone keys (`D.along`), so it never
  overshoots a real point; the head is a solid dot (0.78 u) with a 0.32 u ground ring, pulsing 20 % on beats. No glow.
  Bars (alternative): grow on springs (0.5 s, bounce 0.08), 40-60 ms apart.
- The live label shows the last real data point passed (year + value), never an interpolation. Counting between
  points is allowed only on the hero number, which has no year attached.
- Signature: the scale gives up. Gridlines sit at fixed values; the y max springs in log space (0.55 s), so the old
  max slides to the floor and is marked in ink ("the old top: 250 GW") for ~2 s. Then, on the music's lift, the
  head's label lifts off (heavy spring, 2.4 u -> 13 u) and becomes the hero number; it scrambles its digits and
  locks on the next downbeat (step 0.07 s) with a 3 % hit pulse.
- Camera = the chart's box, an `M.track` of rects (never a canvas scale): open 1.6x tight on the first point and
  pull out over 1.7 s; push 14 % into the slow part; back out 0.35 s before the lift; reframe up (base) to make
  room for the comparison.
- Comparison unit closes the film: 1 square = a round real quantity; empty slots draw first (6 ms stagger), then
  the squares pop (snappy, 15-18 ms) past vs now in ink vs data colour, with a `<`/`>` glyph on the last square.
- Small print on the whole film: source, year of the dataset, unit, scope.
- Sound: forward, building track at 100-125 BPM (`--energy=mid`, `--lift` at the vertical moment); a dry tick per
  data year crossed (louder in the fast part), a thud on the rescale, a hit on the lock, a chime when the units land.
- Banned: glow on the line head, 3D charts, pie charts, dual axes, smoothed curves that overshoot points, a second
  accent, gradients/shadows, invented or interpolated values presented as data, crossfades between shots.
- Dark variant (finance, AI, a launch's numbers): ground graphite #0B0C0E
  (never pure black), chips and empty slots #16181C, gridlines #262A31, labels #858B95, ink #ECEEF1 for past data,
  one bright data colour for the present (lime #C8F04A there; pick one with L* >= 85 so it reads on graphite).
  Saturated pixels <= 5 % except the hero block; no glow on the head dot, no ticker clichés (candles, scrolling tape).
  Numbers in a grotesk, words in a light serif (the contrast does the premium look).
- Vertical 9:16: the chart box fills >= 55 % of the frame height; the lower third carries the comparison units, the
  live number or the annotation, never empty ground. A slow crawl still needs something moving every 1.5 s (a tick
  per data point, the label updating, a callout) or qc reads it as a dead stretch.
- Counting numbers: `countLock` shows placeholders (`–`) while digits resolve, never random digits that read as
  real values; or count up between two real values.
- Helpers: `engine/lib/styles/data.js` (`window.STYLES.data`; add `<script src="lib/styles/data.js"></script>` after
  engine.js and fx.js). Full helper list and pitfalls: `library/examples/style-data/RECIPE.md`; working film: `style-data`.

## Showreels and type

**motion notebook** (showreels that teach their own craft)
- Alternating off-white (#F3F2EF) and charcoal (#1D1E21) sections; accent electric blue (#246BEE), rare coral.
- Heavy tall condensed uppercase; handwritten notes; tiny timecode, keyframe diamonds, easing graphs kept small.
- Each beat names its physics: bouncing dot with onion skin, words performing their verb (STRETCH overshoots, SPIN
  turns edge-on, SNAP "no ease, on purpose"); stagger 45 ms; never the same entrance twice.
- Signature: an easing graph and a moving square that show the same timing.

**kinetic type poster** (manifestos, hooks, lyric cuts)
- 1-3 words per beat at 60-90 % of frame width; one face, two weights; tracking tight; leading 0.85-0.95.
- Words enter by moving: mask wipe, baseline slide, per-letter springs (snappy, 30-45 ms stagger); exits designed.
- Cut on every beat or every 2 beats at 120-130 BPM; one hold on the key word for 2-4 beats.
- Motion blur 8-12 sub-frames on slams.

**editorial grid** (Swiss: brand films, magazines, culture)
- 12-column grid from `L.safe`; flush-left type; one photo or footage block per beat; 2 colours + black.
- Moves are slides along grid lines only; rules (1-2 px lines) draw before the content arrives.

**halftone print** (retro, culture, music; see example `seven-pulls`)
- Earth inks on paper grain; misregistration (2-6 px) snapping into register; dot fields driven by SDFs.
- Burn and ink-bleed transitions; grain at encode.

## Graphic and hand-made

**colour-block poster** (`blocks`: Swiss / constructivist / Bauhaus graphic motion; festivals, events, culture
promos, music, brand moods with a list of facts; see example `style-blocks`)
- When: the film is a set of facts (name, dates, acts, place, CTA) that must read as posters; loud, flat, graphic.
  Not for product UI or anything that needs depth, light or photos.
- Palette: 3 flat colours + ink (#111) + off-white paper (#EEE7D7); example red #E2231A, cobalt #1D3FA8, yellow
  #F5C11B. At most 3 of the colours in one frame (usually ground + one shape colour + ink/paper). Saturated pixels
  45-80 % per poster is normal. Colours rotate roles on swap beats as hard cuts (`BL.rotate` + `BL.swaps`), max 2
  swaps a bar; never a blend.
- Grid: 12 x 8 modular grid from `L.safe`, gutter 1.2 u (`BL.grid`). Every left edge, baseline and shape size is a
  grid line or a whole span; shapes may bleed off the frame edge, type never.
- Type: one condensed grotesk family (Alumni Sans 900/700), uppercase. Display 20-45 % of frame height, tracking
  -0.02 em only above 200 px; small type +0.01..+0.04 em. Display lines rise out of a mask from their baseline in
  0.5 s (spring, no bounce), 40-60 ms apart.
- Shapes: circle, half-circle, bar, right triangle, stripes. One relay shape (here the circle) is a single
  `M.track` across all posters: it changes size, place, span (circle <-> half) and colour, never disappears.
- Motion: planes cover in 0.2-0.3 s (`cover` preset 0.42 s / bounce 0.1, clamped); shapes on `base`/`snappy`;
  type `{duration 0.5, bounce 0}`. Every settled poster keeps life with a 1.2 % circle pulse on the beat and
  scrolling text bands.
- Signature transition: the block wipe: a plane crosses the frame and is the next poster's ground; the next poster
  draws inside the plane's clip, so the relay shape is two colours while the edge crosses it. Variants: edge wipe
  with an ink leading bar, a quadrant swinging round a frame corner, a split from two sides, a bar of the last
  poster growing to the full frame. A different variant on each cut.
- Rhythm: one poster per 2-4 beats at 110-135 BPM, all cuts on measured beats; headliner/hero on the first lift.
- Sound: real brass/funk track; a hit on each wipe, ticks on colour swaps, pops on shapes, 1.2-1.7 accents/s.
- Banned here: gradients, shadows, glow, blur, opacity fades on shapes or type, rounded corners, outlines on
  shapes, a 4th colour in a frame, type off the grid, crossfades. Grain only at encode, <= 0.015.
- Helpers: `engine/lib/styles/blocks.js` (`window.STYLES.blocks`; add `<script src="lib/styles/blocks.js"></script>` after
  engine.js). Full helper list and pitfalls: `library/examples/style-blocks/RECIPE.md`; working film: `style-blocks`.

**paper cut-out** (small makers, food, crafts, kids, local shops, process stories, anything hand-made; 10-20 s reels)
- Palette: 3-5 real paper materials as flat fills, e.g. kraft #BE9563, newsprint #ECE4D0, black card #2A2521, one
  coloured card (cobalt #2D4E9E), one subject colour (crust #7B4A27). No gradients, no glow, no opacity fades: in a
  frame every pixel is a token colour, its fibre texture, or a shadow.
- Every fill is textured paper (fibres + speckle, tile built once) anchored to the piece, so the grain travels with it.
- Two edge kinds, chosen per piece: torn (jag 0.35-0.6 u, with a paper-core rim #F6F1E4 peeking out 0.3-0.5 u) for
  organic things, labels, chips; cut (straight, no rim) for letters, jars, ovens, boards.
- Depth is only cast shadow, light from top-left: lying flat = 0.3 u offset, 0.3 u blur; a lifted piece grows to
  2.6 u offset, 3.5 u blur, lighter. Anything moving is lifted; it lands on a `base` spring to lift 0.
- Stop-motion timing: poses on twos (12 per second) in a 24 fps file, motion blur off; every piece re-placed per
  pose by ±0.12 u and ±0.5°; exposure flicker ±1.6 % per pose; grain 0.03 at encode. Hard rule: springs are
  evaluated on the stepped time, never on t.
- Change by replacement: a growing or baking thing is swapped for a new cut piece (6 steps for a 2.3 s rise, 3
  colours for a bake), not scaled smoothly.
- Type: a heavy geometric face (Futura Extra Black) hand-set letter by letter, each letter its own piece with seeded
  rotation ±4° and baseline jitter ±1.5 % of size, dropping in 2 frames apart; labels in a typewriter face (American
  Typewriter) on torn newsprint strips, typed at 40 chars/s, pinned or taped.
- Transitions: paper tear (frame rips along a jagged line in the first 22 % of 0.5 s, halves yanked apart with growing
  shadows; the next scene lies beneath) for chapter changes; hard cut on the beat for the lift. No crossfades.
- Signature: a relay object pasted over itself (here the hour chips 00 -> 12 -> 24 -> 47 -> 48 stack up, each with
  its own tape, and survive every tear).
- Photos: never raw; through `photocopy` as a halftone (cell 7-9 px, 45°) or a toner copy in ink-on-newsprint, on a
  cut card with a 1.6 u border, pinned.
- Sound: warm acoustic bed 80-100 BPM (ukulele, guitar); real paper samples for rips and slaps; a crumple for a
  crackle; letter taps. Banned: synth whooshes, risers, glitches.
- Banned in this style: gradients, glows, motion blur, 60 fps smooth tweening, opacity fades, vector-perfect torn
  edges, a 6th colour, drop shadows that don't change with lift, camera moves (the camera of a rostrum is locked).
- Helpers: `engine/lib/styles/paper.js` (`window.STYLES.paper`; add `<script src="lib/styles/paper.js"></script>` after
  engine.js). Full helper list and pitfalls: `library/examples/style-paper/RECIPE.md`; working film: `style-paper`.

**ink** (explainers of a concept, science, "how it works", process stories; 10-60 s; also inserts for a talking head)
- Ground: off-white paper #f2f0ea with fibres and tooth, drawn once (`paper`); never pure white, never cream. Lines in
  blue-black #1b2030, never #000. Saturated pixels only from the 1-2 wash colours (here cobalt #2f62b0, madder
  #b8343f); qc colour share 0-35 % per shot, up to 60 % on a full-sky wash.
- Every line is a filled variable-width stroke (`stroke`): width 0.35-0.6 u, tapering to 12 % over the first 5-12 %
  and last 25-30 % of its length, pressure noise +-22 %. No constant-width `lineWidth` strokes anywhere.
- Everything on twos: animation time = `twos(t)` (12 drawings/s); render at 24 fps so each drawing holds exactly 2
  frames; motion blur off. Line boil 0.2-0.35 u per control point, one seed per element (`key`).
- Things arrive by being drawn: draw-on with the ink-speed curve (`drawOn`), 0.25-0.9 s per stroke, stagger
  0.05-0.1 s, the most important line first. Nothing fades in. Frame 0 shows the pen mid-drawing.
- Shading is hatching (`hatch`): gap 0.9-1.6 u, 0.17-0.22 u lines, on the shadow side only (range 0.5-1); cross-hatch
  for the darkest areas only.
- Colour is watercolour (`wash`), multiplied over the paper, 1-2 washes per shot, alpha 0.3-0.55, spreading from the
  thing that causes it (the sun, the hit) over 1.6-2.2 s. Lines sit on top of washes.
- Type: one hand-lettered word per page (`word`, Caveat Bold 16-24 u, lower case), revealed letter by letter in
  0.1 s per letter + 0.25 s; 2-4 words per film. No sentences, no UI type.
- Transitions belong to paper: zoom through a drawn object (x4, curve .62,0,.38,1, 0.9-1.1 s, line widths divided by
  the zoom so the object matches the next page), eraser back to paper (`erase`, 4 rubs, 0.8 s), page turn (`pageTurn`,
  0.75 s). One of each at most per 15 s.
- Signature: one idea demonstrated by drawn waves or arrows (here: the blue wave bursting into eight arrows over a
  blooming blue wash while the red wave walks through).
- Sound: calm instrumental 70-95 BPM felt (piano or lo-fi), energy low, no drop; soft pen ticks on draw-ons, a pop
  under each word, a swipe on the eraser and the page turn, one chime family for the key idea. ~1 hit/s is enough.
- Banned in this style: pure black, smooth 60 fps motion, motion blur, glows and shadows on lines (only the page
  turn casts one), gradients outside washes, more than 2 washes per shot, perfect circles, orange, centred type.
- Helpers: `engine/lib/styles/ink.js` (`window.STYLES.ink`; add `<script src="lib/styles/ink.js"></script>` after
  engine.js). Full helper list and pitfalls: `library/examples/style-ink/RECIPE.md`; working film: `style-ink`.


## Atmosphere

**aurora soft** (wellness, AI assistants, calm brands)
- 3-5 adjacent-hue blobs blurred 80-150 px on 20-40 s loops, 3-5 % noise dither [fx aurora mode 'fields', or 'breath' for one calmer form]; glass cards with
  20-40 px blur, 5-10 % white, 1 px rim at 30 %. Easing soft (base preset), no overshoot on type.
- Danger: it is the default "AI gradient"; use only when the brand is soft, and never as the whole film.

**HUD instrument** (tech, sport, music; see the NERV reference in the research)
- Each plate has one instrument that is a real visualiser of the music (beat, onset, level).
- Linear light with bloom and a tone shoulder [gl], or the 2D light layer [fx lightLayer]; mono type; grain on top.

**archival documentary** (voice-over stories; see `for-future` glass reel)
- Footage or stills in floating glass frames, push-in 100->107 %; a moving perspective grid behind spoken lists;
  keywords flip to the accent on the spoken word; typewriter and giant-word pages; negative flicks on 3-6 cuts.
- The voice is the clock: every cut one frame before a word (`voice.md`).

## 3D

**product hero** [gl] or [blender] (devices, app icons, physical products)
- Studio light, soft reflections, one material story (glass, metal, matte).
- Camera: arcs <= 2.5 deg/s, pushes 2-9 %/s, constant speed, enter moving and leave before the move ends.
- Grammar: dark open -> light-sweep reveal -> macro detail -> states -> exploded view snapping on a downbeat ->
  material close-up -> lineup -> name lockup. "No magic product animation."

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
- Helpers: Blender side `scripts/blender/studio_shots.py` (one shots.json drives cameras, sweeps, colourways, explode,
  3D points; run `blender -b --factory-startup -noaudio -P studio_shots.py -- --spec shots.json`); canvas side
  `engine/lib/styles/studio3d.js`. Pitfalls and helper list: `library/examples/style-studio3d/RECIPE.md`.

**shader world** [gl] (backgrounds and interludes: water, galaxies, metaballs, light)
- A fragment shader driven by `uniforms(t)`; HDR, bloom, tone shoulder; one shader per film, used as a world the
  type lives in, never as a screensaver.
