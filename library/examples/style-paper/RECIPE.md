# Recipe: paper (cut-out collage, stop-motion)

## styles.md entry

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

## Helpers (`engine/lib/styles/paper.js`, `window.STYLES.paper`)
- `onTwos(t, fps=12)`: time held per pose; feed every spring and boil with it.
- `boil(t, id, {fps, rot, pos})`: per-pose re-placement {dx, dy, dr}, seeded by piece id.
- `rect / roundRect / ellipse / blob`: closed outlines in local px.
- `torn(pts, {seed, amp, step, jag, offset, edges})`: torn outline; `offset` makes the rim, `edges` keeps some edges cut.
- `cut(pts, {seed})`: scissor edge with a sub-pixel wobble.
- `texture(color, opts)` / `pattern(c, color, opts)`: cached paper tile and its pattern.
- `shadow(lift, u)`: cast-shadow offset, blur and alpha for a lift.
- `piece(c, {pts, x, y, rot, sx, sy, color, u, lift, rim, rimPts, shade, inside})`: one cut-out with shadow, rim,
  texture, flat underside shade and clipped contents.
- `tape(c, {...})`: translucent masking tape with zig-zag ends.
- `pin(c, {...})`: push pin from above with its shadow.
- `strip(c, {..., text, font, ink, chars})`: torn label strip with typewriter text typed to `chars`.
- `cutType(c, {text, x, y, size, font, color, t, t0, stagger, rotAmp, backing})`: hand-set letters dropping in.
- `photocopy(src, {key, mode, cell, angle, ink, paper, contrast})`: halftone or toner-copy print of any image.
- `tearWipe(c, t, {at, dur, L, out, in, seed, y, slant})`: paper-tear transition.
- `flicker(c, t, L, {amount})`: per-pose exposure flicker.

## Pitfalls
| Symptom | Cause | Fix |
|---|---|---|
| `--verify` fails only in the oven shot | outline memoised by id while its size changed with time (first-rendered frame wins) | memo only shapes whose size is constant; build time-varying outlines per frame (`P.torn` is cheap) |
| A tear cut off halfway | shot dispatch switched at the beat while the tear runs 0.25 s past it | dispatch on the tear's end (`at + dur`), `tearWipe` draws the outgoing scene before `at` itself |
| A landed photo vanished in the hold | `1 - spring` goes negative on overshoot and was used as a visibility test | gate visibility on time, clamp lift at 0 |
| qc FAIL on caption read time | captions typed slowly and only counted once fully typed | type at 40 chars/s, put the strip on the incoming sheet before the tear so it is there when uncovered; 7-16 letters |
| qc warns one-frame jumps / 0.08 s shots everywhere | poses on twos change in one frame | `qc.mjs --step=2` |
| Few salient hits measured (0.8/s) even with 30 cues | soft-attack paper samples under a bright bed | duck the bed (`--track-vol=0.5`); add slaps on landings; still under the 1.2 target |
| Texture slides under a moving piece | pattern filled in canvas coordinates | translate/rotate to the piece first, fill in local coordinates (`piece` does it) |
