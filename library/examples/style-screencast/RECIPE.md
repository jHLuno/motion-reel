# Recipe: living-screencast (style-screencast)

## styles.md entry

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

## Helpers (`$SKILL/engine/lib/styles/screencast.js`, `window.STYLES.screencast`)
- `backdrop(c, W, H, {top, bottom, glow, bleed})`: tinted desktop ground; `bleed` paints past the edges for wide camera bounds.
- `camera(t, {keys, cursor, lag, follow, clicks, push, W, H, bounds})`: region framings + lagged cursor follow + click push-in -> `{x, y, z}`.
- `applyCamera(c, cam, W, H)`, `toScreen(cam, x, y, W, H)`, `rectToScreen(cam, r, W, H)`: world <-> screen.
- `windowFrame(c, {x, y, w, h, kind: 'browser'|'terminal'|'plain', title, url, r, u, active, shadow})`: light macOS window, returns the content rect.
- `CHROME`: the chrome palette and UI font stack.
- `cursor(c, t, {path, clicks, size})`: FX.cursor without the ring; clicks may be `[down, up]` holds (drags).
- `press(t, at, {hold, release})`, `pressRect(r, p, {depth, dy})`: how far a control is pushed, and its pushed rect.
- `spotlight(c, {rect, amount, r, W, H, color, dim})`: ink veil with a rounded hole.
- `typing(t, {t0, text, cps, seed, jitter, pause})`: typed prefix + per-key times (cue sounds from `times`).
- `caret(c, t, {x, y, w, h, color, lastKey, shape})`: solid while typing, blinks when idle.
- `states(t, list)`, `progress(t, t0, t1, {steps, seed})`: named product states; uneven job progress.
- `toast(c, t, {t0, t1, text, x, y, px, font, bg, ink, align})`: caption chip in the product's style.
- `native.button / range / select / menu`: Chrome-on-macOS light controls in css px times k (press states built in; the menu puts the checked item over the select).
- `memo`, `rr`: cache and rounded-rect path.

## Pitfalls
| Symptom | Cause | Fix |
|---|---|---|
| `--verify` failed on 2 frames (text shapes differ) | canvas used Geist before the @font-face file loaded in that tab | `window.preload` awaits `document.fonts.load('700 40px Geist')` for every weight |
| A control near the window's bottom edge never reached mid-frame | camera centre clamped to the frame (world edge) | `camera({bounds})` wider than the frame + `backdrop({bleed})` so the wider view still has ground |
| The finished frame appeared twice for 4 frames | it grew over the browser that showed the same scene at the same size | put the browser away first, then grow the frame, then put the terminal away |
| Window edge and the first column cut while typing | camera panned along the typed line | frame the whole window when it fits; move the camera between regions, not along text |
| qc FAIL on caption read time | sentence captions in a 14 s film (needs letters/15 + 1.5 s) | 1-4 word chips ("scrub any frame", "16x9 → 9x16"); filenames go in `texts()` as `label` |
| qc WARN one-frame jumps during a scrub | scrubbing through a shot start makes the scene jump by design | expected: the product does that; keep it to the scrub |
| Player's real page is dark (#000 / #1b1b1b) though the brief wanted light UI | the product's own CSS | keep it honest; make the film light with the windows, the backdrop and the loaded scene |
