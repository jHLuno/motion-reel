# Hand-off (UI morph loop)

**The film in one line:** one black pill uploads a file, and the same shape carries that file through its whole day
(queued notifications, a review window on a calendar, reviewers, going live, views, a share link) and lands back
as the Upload button, so the loop never shows a seam.
**The turn:** every state is the next step of the same job; the shape is the file's journey, not a UI catalogue.
**For / where:** designers and builders on X / Threads (autoplay, muted first, sound on second watch), 1:1
1440x1440, 60 fps, 14.0 s, seamless loop.
**The one thing the viewer must remember:** "this is one element, never cut, and every frame is code".

## References
- `refs-movez/twoclipping.mp4` (+ its rea-video breakdown `rea-or/twoclipping/`, contact sheet `look/two-sheet.jpg`):
  take the warm-gray stage, black/white components, the camera that zooms so each state fills the frame, soft real
  shadows, blurred content swaps, rolling numbers, two-spring indicator edges, a cursor that acts, 120 BPM with a
  change on every beat, the loop. Don't take its state list (player, volume, toggle, line chart), its copy
  ("Generate", "motion study 02", "Every frame is code") or its gradient album cover.
- `refs-movez/twoclipping-post.md`: the author's prompt template; followed as the brief (inputs / direction /
  structure / build / gotchas).

## Tools and assets
- Engine: motion-reel canvas engine, render via headless Chrome, 4 sub-frame motion blur.
- Font: SF Pro Display (installed locally in ~/Library/Fonts; Geist and Inter are not installed). Loaded by
  absolute file URL, not copied into the project.
- APIs: none.
- Music: synthesised with `synth.mjs`, 120 BPM, UI cues from `cue()` in scene.js.

## Beats (timed version in SPEC.md)
1. Hook (0-1 s): the cursor is already gliding onto a black "Upload" pill at frame 0; it clicks on beat 1.
2. Upload ring fills in chunks with a rolling percentage; snaps to a check.
3. The check becomes a notification; two more arrive in a queue and stack behind it; a click fans the stack out.
4. "Review due" opens into a December calendar; the cursor drags a 7-11 Dec range.
5. The calendar collapses into a reviewers stepper: 2 -> 3 -> 4 -> 5.
6. The stepper becomes a Draft / Review / Live segmented control with a liquid indicator.
7. Live opens into a bar chart: views roll up, bars grow, the cursor scrubs a tooltip across them.
8. The card folds into a command palette: type "share", the list filters, enter.
9. "Link copied" toast, which closes back into the Upload pill (= frame 0).

## Text on screen
Upload · 0-100% · brief.fig uploaded / 2.4 MB · just now · Mara left 2 comments / on frame 3 · Review due /
pick a window · December 2026 · M T W T F S S · 1-31 · 7 - 11 Dec · 5 days · Set · Reviewers · 2 3 4 5 ·
Draft Review Live · 12,480 / views today · bar tooltip values · Type a command... · ⌘K · Share link · Share to
team · Schedule review · Export PDF · Link copied

## Deliverables
`out/uimorph-1440x1440.mp4` (60 fps, motion blur 4, with audio), master contact sheet, poster still, README.md.

## Assumed (the user is away; answers given by the coordinator)
- 10 states chosen by me; 4 are not in the reference (upload progress ring, notification stack, date picker,
  stepper).
- Palette: black, white, warm gray stage, one accent: ultramarine #3A2BFF (chosen as the only cold thing on a warm
  stage; readable on both black and white components).
- No song supplied: synthesised score at 120 BPM.
- Only the square format (the template is square; a vertical cut was not asked for).
