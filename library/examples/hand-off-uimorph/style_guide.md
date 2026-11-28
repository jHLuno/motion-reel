# Style guide: Hand-off (UI morph loop)
Source: twoclipping.mp4 (rea-video breakdown in refs-movez/rea-or/twoclipping, frames sampled by me).
Take: stage colour, black/white components, soft two-layer shadows, camera zoom per state, blurred content swaps,
rolling digits, two-spring indicator edges, the acting cursor, 120 BPM density, the loop.
Don't take: its states, copy, album gradient, the line chart (ours is bars), the music player.

## Palette (sampled)
- stage `#EBECE7` (sampled at 20,20 of the reference frame 0.3 s), with a radial lift to `#F1F1EE` at the top centre
- ink `#0B0B0C`: black components, primary text on white
- paper `#FFFFFF`: white components
- mute `#8A8A86`: secondary text on white; `#7C7C80` secondary text on black
- line `#E6E6E2` (hairlines, inactive bars `#DCDCD7`, hover row `#F0F0ED`); on black: `#26262A`
- accent `#3A2BFF` ultramarine: ONLY for progress, selection, the live bar and the success dot. Never on chrome.

## Type
SF Pro Display 400/500/600/700 (Geist is not installed). Sentence case. Tracking -0.01em on labels,
-0.03em on big numbers. Sizes in world px (camera scales them): button label 30/600, card title 22/600,
card meta 17/500, big number 64/700, micro labels 14/500. Numbers roll per digit in fixed slots.

## Surface
Flat UI on a clean stage, no grain. Depth comes from shadows: ambient (blur 70, y 26, 14-22% black) + contact
(blur 10, y 4, 10%) on every component; white cards get a 1 px hairline `rgba(0,0,0,0.05)`.

## Motion character
Springs only. Geometry (w, h, r) on a "morph" spring 0.42 s / bounce 0.06 (a tiny overshoot at most);
camera on 0.7 s / bounce 0 (heavier than the shape, so it lags a hair); cursor 0.34 s / 0.04; scale pops may
overshoot (0.5 s / 0.3). Content swaps: exit 0.12 s with blur 0 -> 10 px, enter 0.28 s from blur 10 px,
offset 6 px, starting 60 ms after the exit begins.

## Techniques (what makes the reference look expensive -> how it is built here)
1. **One shape, never cut**: a single rounded rect whose w, h, r, colour are each one `track()`; content draws
   clipped inside it, laid out against the current box. Every state change is a morph of 0.2-0.4 s.
2. **Camera fills the frame**: zoom is its own track keyed per state (target: the state ~60% of the frame), on a
   heavier spring than the shape, so the scale change reads as a camera, not a resize.
3. **Soft real shadows**: two canvas shadow passes (ambient + contact), scaled with the camera.
4. **Content swap with blur**: `ctx.filter = blur()` + alpha + small y offset, exit before enter.
5. **Rolling numbers**: each digit is a vertical strip of 0-9 clipped to its slot, its position a spring; the
   renderer's 4 sub-frame blur smears the roll.
6. **Two-spring edges**: the tab indicator's leading edge rides a snappy spring, the trailing edge a slower one;
   the date range's right edge follows the cursor directly while held (direct manipulation) and springs to the
   cell on release.
7. **Cursor as actor**: arrives 2-3 frames before a click; press squashes the shape to 0.965 and the cursor to
   0.88; the change starts on release.
8. **Motion blur**: VIDEO.motionBlur 4, shutter 0.5.
9. **Loop**: every track also receives its own last 2.5 s shifted by -14 s, so frame 0 carries the same in-flight
   motion (cursor glide included) as frame 839.

## Pacing (from the reference)
Reference: 14 s, 10 detected shots, mean 1.4 s, 38.6 cuts/min, morphs 0.03-0.3 s, a change on nearly every beat.
Ours: 10 states over 28 beats, a state change every 2-4 beats and an action (click, drag, digit roll, arrival)
on every beat in between.

## Never
Bouncy easing on boxes or text, particles, glows, gradients on chrome, accent on anything but the 4 jobs above,
mismatched icon strokes (all icons 2.4 world px, round caps), crossfades between states, dead holds over 0.5 s,
centre-only layouts inside cards (cards are left-aligned on a 28 px inner margin).
