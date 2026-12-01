# Inserts for a talking-head reel

A graphic that sits inside someone else's edit: the `talking-head-reels` skill cuts the reel and asks for a 1.5-4 s
graphic (a chart, a process, a comparison, a product's UI, an explanation) on a spoken phrase. The reel sets the
size, fps, colours, fonts and timing; this skill only draws. The film gates shrink to: read the insert -> one still
-> motion -> render. No brief, no reference hunt, no music, no critique loop of its own (the reel is judged as a whole).

## What arrives

`talking-head-reels/scripts/graphic_insert.py` writes `PROJECT/graphics/<id>/`:
- `insert.json` / `insert.js` (`window.INSERT`): `width`, `height` (1080x1920 full, 1080x960 split), `fps` (the
  reel's, often 25), `duration`, `what` (one line: what to show), `colors` {accent, text, ui_bg, black, white},
  `fonts` {display, accent, accent_thin, text: {file, family}}, `words` [{w, s, e}] in seconds from the insert's
  start, `keep_clear_y` (y bands the reel's own text uses), `look`, `broll_color`.
- `assets/fonts/<role>.ttf`: the reel's fonts as files.

## Setup in that folder

```bash
cd PROJECT/graphics/<id> && cp -Rn "$SKILL/engine/." .
```
Load `insert.js` before `video.js` in `index.html`, and write `video.js` from it:
```js
const I = window.INSERT;
window.VIDEO = { name: I.id, width: I.width, height: I.height, fps: I.fps, duration: I.duration, bpm: 120,
  audio: '', loop: false, formats: [], motionBlur: 'auto', grain: 0, background: I.colors.ui_bg };
```
Fonts, in `scene.js` (canvas does not load a font until asked, and a missing one breaks `--verify`):
```js
window.preload = async () => { for (const [role, f] of Object.entries(INSERT.fonts)) {
  const ff = new FontFace(f.family, `url(${f.file})`); await ff.load(); document.fonts.add(ff); } };
const STYLE = { bg: INSERT.colors.ui_bg, ink: INSERT.colors.text, accent: INSERT.colors.accent,
  display: '"reel-display"', text: '"reel-text"', accentFont: '"reel-accent"' };
```

## Rules that make it belong to the reel

- **Timed to the words.** `T` comes from `INSERT.words`: each element lands on the word that names it (its `s`
  minus 1-2 frames); the key value locks on the loaded word. Nothing happens in the gaps between words except settling.
- **Frame 0 is already busy, the last 0.15 s is settled.** The reel cuts in with a whip or zoom: frame 0 shows the
  graphic mid-move (not an empty ground), and the end holds still so the reel's cut out is clean.
- **Colours and fonts only from `INSERT`.** Ground `ui_bg` (or `black`), one accent used for the thing that matters,
  text colour for the rest. No new colour, no other font. If `broll_color` is false the reel is mostly black and
  white: keep the graphic near-monochrome with the accent as its only colour.
- **Keep the reel's text zones calm.** In a full insert the reel lays its subtitle at y ~1020-1140 and may lay a big
  word at y ~700-1200: put the graphic's own type above or below these bands, and nothing important in the bottom
  fifth (`keep_clear_y`). In a split insert the seam (bottom 140 px) carries the reel's text.
- **Big and few.** It is on screen 1.5-4 s on a phone: one idea, at most 3 labels, type at least 4 % of the insert's
  height, numbers through `FX.drawTabular`.
- **No grain, halftone or vignette of its own.** The reel lays its texture over everything (`look`), which ties the
  graphic to the footage. `VIDEO.grain = 0`.
- **Silent render.** Export cues (`render.mjs --cues`), add the insert's `t0` to every `t`, and append them to the
  reel's `PROJECT/cues.json`, which its SFX pass mixes under the voice.
- **Style from the router.** Pick the look by what the words describe (`brief.md`, styles.md): a trend -> data story,
  a product -> living-screencast, a concept -> ink or paper cut-out, a list of facts -> colour-block poster; then
  re-colour it with the reel's palette. The `lib/styles/*.js` helpers work at any size.

## Render and hand back

```bash
node "$SKILL/scripts/render.mjs" --sheet=auto        # one look, then strips of the moves
node "$SKILL/scripts/render.mjs" --verify && node "$SKILL/scripts/render.mjs" --video   # -> out/<id>-<W>x<H>.mp4
```
The EDL block that `graphic_insert.py` printed points at that file with `"raw": true, "zoom": [1, 1]` (no colour
treatment, no push). Check it in the reel with `render_reel.py --stills` at the insert's middle and last frame.
