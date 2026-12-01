# Recipe: ink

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

## Helpers (`engine/lib/styles/ink.js`, `window.STYLES.ink`)
- `HZ`, `twos(t, hz)`: drawing rate (12) and time held on twos.
- `inkEase(p)`, `drawOn(t, t0, dur)`: pen-speed curve and a stroke's draw-on progress.
- `pts.line / circle / arc / wave`: hand control points (bowed line, overshooting circle, arc, travelling sine wave).
- `spline(ctrl, step)`: Catmull-Rom densify.
- `stroke(c, ctrl, {w, color, p, taper, min, pressure, key, t, boil})`: tapered pressure stroke, draw-on, boil; returns the pen head.
- `arrowHead(c, ctrl, {...})`: two strokes at the end of a finished line.
- `hatch(c, shape, {angle, gap, w, p, cross, range, key, t, boil, over})`: hatching cut to a shape with hand over/undershoot.
- `wash(c, shape, {key, color, alpha, p, from, seed, layers, gran, edge, t})`: watercolour wash, memoised, spreading from a point with a wet front.
- `word(c, text, {x, y, px, font, t, t0, dur, key, jitter, align, slant})`: hand-lettered word with per-letter mask; returns its box.
- `paperCanvas(W, H, {color, fibre, seed})`, `paper(c, opts)`: the paper texture.
- `layer(key, W, H, paint)`: off-screen page for `pageTurn`.
- `erase(c, p, {W, H, paper, color, alpha, passes, tool, fill})`: eraser rubs the frame back to paper.
- `pageTurn(c, p, A, B, {W, H, back, shade})`: page A peels from the bottom-right corner over B.
- `vn2(x, y, seed)`, `bbox(pts)`: 2D value noise and bounding box (used inside, exported for scenes).

## Pitfalls
| Symptom | Cause | Fix |
|---|---|---|
| A rectangular wash keeps straight edges, looks like a flag band | displacement scaled by edge length; a dense outline has tiny edges | warp the outline in a smooth 2D noise field scaled by the shape's size (7.5 %), layers warped again (2 %) |
| Washes look like woven fabric | tooth noise made from 1D noise along a diagonal (x*0.35 + y*0.11) | 2D value noise (`vn2`) for tooth and granulation |
| Light polka dots in a big wash | bloom spots (destination-out) at 22 % alpha with small radii | 5 large blooms at 6-10 % |
| A large wash spreads with a straight front | front noise sampled per angle, so on a 1500 px radius one lobe spans the frame | sample the noise per arc length (a lobe every ~140 px), cap the lobe depth at 120 px |
| Zoom-through pops in the last 3 drawings | ease-in on a x4 zoom, quantised to twos | symmetric curve (.62,0,.38,1) over ~1.1 s so it arrives slow and centred |
| Eraser leaves grey wedges at the frame edges | diagonal zigzag passes turn inside the frame | near-horizontal rubs joined 20 % outside the frame; smudge alpha falls to 0 as the rub ends |
| Zoomed lines balloon | the ctx scale multiplies stroke width | pass `w / zoom` and `boil / zoom` inside the zoom |
| qc warns one-frame jumps / 0.08 s shots everywhere | poses on twos change in one frame | `qc.mjs --step=2` |
| Fewer salient hits than 1.2/s | calm film, soft cues under a lo-fi track | raise cue volumes ~1.7x and add pen ticks on draw-ons; ~1/s fits the style |
