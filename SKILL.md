---
name: motion-reel
description: Use when the user wants a video made from code - motion design, a showreel, a product launch or promo video, an ad, a reel/short/TikTok (9:16), kinetic typography, a UI morph loop, an animated explainer, a lyric or music video - or asks to turn a brand, product URL, app or idea into an MP4. Also for "motion graphics", "promo video", "launch film", "animate my product", "промо-ролик", "рилс", "анимированное видео", "моушн". A talking-head recording goes to talking-head-reels (this skill makes its graphic inserts). Not for animating UI inside an app (use animate).
---

# motion-reel

A video here is a program: `scene.js` paints the exact frame for any time `t`, headless Chrome screenshots every
frame, ffmpeg encodes. The prompt is 10% of the result; the other 90% is this harness: a brief, a reference, a
state list, springs, sound on the beat grid, and a loop where you look at your own frames and fix them.

Without the harness every film comes out the same: centred text on a gradient, everything fading in, a logo at the
end. Each gate below exists to stop one cause of that.

**The library is the bar.** `$SKILL/library/` holds broken-down reference films (someone else's work that went
viral, with their rhythm, sound and techniques) and example films made with this skill (with their `scene.js`).
Every film starts by pulling the closest entries, is judged against them every critique round, and goes back into
the library when it scores 8+. `node "$SKILL/scripts/library.mjs" list` shows what is there.

`$SKILL` below is this skill's folder. Scripts run with `node "$SKILL/scripts/<name>.mjs"` from the film's folder.

## The pipeline

Work through the gates in order. Each one writes a file; the next one reads it. Skipping a gate is how the
default look gets in.

| # | Gate | Writes | Read first |
|---|---|---|---|
| 1 | **Brief**: what the film is for, in one line | `BRIEF.md` | `references/brief.md` |
| 2 | **Reference**: the bar from the library + any new reference, broken down | `TECHNIQUES.md`, `style_guide.md` | `references/reference.md` |
| 3 | **Spec**: beats with timestamps and the state at each beat | `SPEC.md` | `references/spec.md` |
| 4 | **Stills**: key frames only, no motion yet | `scene.js`, sheets | `references/motion.md` |
| 5 | **Motion**: springs, overlap, camera, strips of every fast move | `scene.js`, strips | `references/motion.md` |
| 6 | **Sound**: score and cues on the picture's timeline | `audio/mix.wav` | `references/sound.md` |
| 7 | **Render + QC + critique** against the bar, until every score is 8+ | `out/*.mp4`, `CRITIQUE.md` | `references/critique.md` |
| 8 | **Ship**: formats, poster, contact sheet, README; back into the library | `out/`, `library/examples/` | below |

### Setup (once per film)

```bash
node -v                      # 22+ (the renderer uses Node's built-in WebSocket)
ffmpeg -version | head -1    # on PATH
mkdir -p <film> && cp -R "$SKILL/engine/." <film>/ && cd <film>
node "$SKILL/scripts/render.mjs" --sheet=auto     # proves Chrome + engine work; read the sheet image
```
Chrome is found automatically (Google Chrome, Chromium, Playwright's builds); otherwise `--chrome=<path>` or
`CHROME_PATH`. Nothing to `npm install`. The engine folder holds `index.html`, `video.js` (size, fps, length, BPM,
audio), `lib/` (motion, beat, layout, engine) and a starter `scene.js` you replace. Open `index.html` in a browser
for a live player with a scrubber (space, arrow keys, format switch).

One film per folder; one session per brand: the second film for the same brand reuses its assets and style guide.

## Gate rules

**1. Brief.** Route the request first (`brief.md`, "the router"): the kind of film picks the candidate styles,
the music profile and the lane, and the last films in the library rule out repeating a look. Ask before you build: a film is long and costly to redo. Ask only what changes the film (who it is
for, where it plays, length, format, the product or subject, music or voice, a reference) in one message, then
write `BRIEF.md`: the film in one line (logline + the turn or joke), so every later choice can be checked against
it. If the user wants it now and can't answer, write your best guess into the brief, say what you assumed, and go.
A bare "make a showreel" is a test of the engine, not a film: say so and offer the brief.

**2. Reference: the bar.** No design work before `TECHNIQUES.md` exists. Every step below is required:
1. **Pull from the library.** `node "$SKILL/scripts/library.mjs" find <genre and key words from the brief>`. Read the
   1-3 best cards and look at their `sheet.jpg`; for an example, skim its `scene.js` for showpieces you can adapt.
   The best-matching reference is **the bar** for this film: copy its `bar` scores into `TECHNIQUES.md`. The bar
   must be the same genre as the film (a product launch is judged against product films, not a designer's
   showreel); if `find` returns no reference of this genre, step 2 is required.
2. **Add what's missing.** The user gave a reference video, or `find` has nothing close for this genre: get one. A
   user file goes straight in; otherwise search for 2-3 candidates (the `research-sources` skill: X and YouTube
   search, reading posts and replies for the prompt behind a film), show them to the user, and download only what
   they approve. Then `library.mjs add <file or URL> --id=<slug> --genre=<genre> --tags=...` (add `--vlm` when the user
   is fine with a few cents of model cost; see `references/reference.md`), fill the card's TODOs from its sheet and
   breakdown, score its `bar`, and `library.mjs index`. The library grows with every film.
3. **Write `TECHNIQUES.md`** from the cards, in the template in `references/reference.md`: the bar and its scores,
   the rhythm to match (shot count, mean shot, the shot-length pattern), a table of every technique that makes the
   bar look expensive with how this film will do its own version, and what not to copy.
4. **Write `style_guide.md`**: palette (hex, 3-6 colours), type (families, weights, case, tracking), texture, how
   things move, and **what not to take**. Its look is this film's own; only the craft level comes from the bar. If
   the `antialgorithm` skill is installed, use it here when choosing the look. A product with real UI, colours and
   copy supplies the look itself (gather them with the browser or the URL). No product yet (a concept, a fictional
   app): design its UI first as a still from the audience and platform, and list the choice in `BRIEF.md` under
   "Assumed".

**3. Spec.** Set `VIDEO.genre` (the router's kind), the hook word (or "none: a picture hook"), the end card's
reserved time and what is small print (template in `spec.md`; qc enforces only what the spec declares). Write the state list, not the vibe: every beat has a start time on the grid, a duration, what is on
screen at its end (a state you could point at), the move that gets there, and its sound cue. A hook lands in the
first 2 s; something new happens every 1.5-3 s in a short reel (3-5 s in a long film). For UI films use the
one-shape morph spec in `references/spec.md`.

**4-5. Build stills first, then motion.** Both passes edit `scene.js`; the gate is what you judge, not which file.
Paste the style guide's tokens at the top and name every time in a `T` object built on the grid (`G.at(n)`), so a
cut and its sound move together. Stills pass: place every shot's end state (springs may already be there) and judge
only composition on `--sheet=auto`, in every format, until it holds up as a set of posters. Motion pass: then judge
only movement, with `--strip` around every fast move, contact, morph and cut.

**6. Sound.** A silent reel loses. Real music by default: the user's track, else `music.mjs pick` from the pack
(tempo, energy, tone and where the drop lands), else `music.mjs get <link or search>`; a different track every film.
Measure the window with `beats.mjs` and cut on its beats; cue samples from the picture (`render.mjs --cues`) go
over it with `synth.mjs --sfx-only --track --pack`. Synthesise the score only when nothing fits (`sound.md`).

**7. Look at your own frames, next to the bar.** A render that exits 0 proves nothing. Every round: `--verify`,
render, `qc.mjs`, then `library.mjs side <your master sheet> <bar id>` and read that image. Score your film with the
rubric in `references/critique.md` next to the bar's scores, and ask of the side-by-side: would this stand next to
it? Write the scores and the 3 worst problems to `CRITIQUE.md`, fix those, re-render, re-score. Keep going until
every line is 8+ **and** no line is more than 1 below the bar. After every round run
`node "$SKILL/scripts/critique-check.mjs"`: the film is finished only when it prints **DONE**. Five rounds is the
minimum effort before giving up, not a budget: you stop early only on DONE. After round 5 it prints **STOP** with
the open lines; paste them into your report.

| Thought | Reality |
|---|---|
| "Stop after round 3 to deliver within this session" | Rendering is fast; the rounds are the method. Keep going until DONE or STOP |
| "The scores are close enough" | The script decides; 7 is not 8 |
| "The bar is a different genre, so its scores don't apply" | Then you picked the wrong bar at gate 2: go back and pick or add one of this genre |
| "Sound can't be judged without ears" | Judge what you can (cues on contacts, spectrum, loudness), score it honestly, and tell the user to listen |

**8. Ship.** Render the formats the brief names, all from the same timeline (`--video --formats` renders
`VIDEO.formats`; set it to the brief's list). The scenes are laid out against `L`, so when the brief wants several,
9:16, 1:1 and 16:9 recompose instead of cropping; when it names one, don't build layouts for the others. Deliver: the MP4s, a poster frame (`--stills` at the hero
moment), the master contact sheet, and a short `README.md` (how to re-render, where the brief and spec are).
If every score reached 8+, add the film to the library: `library/examples/<id>/` with `card.md` (front matter like
the other examples: genre, tags, format, numbers, `scores`, `made_against`), `scene.js`, `video.js`, `index.html`,
`style_guide.md`, `SPEC.md`, `BRIEF.md` and the master sheet as `sheet.jpg`; then `library.mjs index`. Write its
card's "Showpieces" table so the next film can find and borrow them.

## Inserts for a talking-head reel

When `talking-head-reels` hands over `graphics/<id>/insert.json`, follow `references/inserts.md`: the reel sets
size, fps, colours, fonts and word timing; the graphic renders silent, untextured, and timed to the spoken words.

## Media pack

If `node "$SKILL/scripts/assets.mjs" where` prints a folder, this machine has real sound effects, transitions,
backgrounds, music and fonts: read `references/assets.md` at gate 2 and use them (`synth.mjs --pack`,
`transitions.mjs`). Without a pack nothing changes.

## Hard rules for scene.js

1. **Pure function of `t`.** Frames render in parallel and out of order. No state between frames, no
   `Math.random()` (use `M.rng(name)` / `M.hash`), no `Date.now()`. `render.mjs --verify` catches violations.
2. **Springs, not easing curves.** `M.to(t, t0, from, to, preset)` and `M.track(t, keys)` for values that change
   target several times (a cursor, a container's width): one spring per change, so motion stays continuous.
   Presets by mass: `snappy` UI, `base` cards/camera, `heavy` big type/logos (no overshoot), `playful` mascots.
3. **Positions from `L`, never fixed pixels**: `L.safe`, `L.u` (1% of the short side), `L.pick({...})`, `L.fit()`.
4. **Frame 0 is the thumbnail.** Open on something already on screen, mid-action.
5. **Cuts on the grid.** Times come from `G.at()` / `G.bar()`; a flourish can sit on `G.pulse(t)`.
6. **Every colour and font comes from STYLE** (the style guide). A new colour means editing the guide first.
7. **API keys live in `.env`** and are referenced by name ("the ElevenLabs key is ELEVENLABS_API_KEY in .env").
   Never paste a key into a prompt, a file you'll share, or a screenshot.

## The default look, and what to do instead

| Default (what every first try does) | Instead |
|---|---|
| Centred text on a gradient | Type set against the reference's grid; a real surface (product UI, photo, texture, paper) |
| Everything fades in | Things arrive by moving: a spring from off-frame, a mask wipe, a morph from the previous shape. Fades only for light |
| All elements move at once | Stagger 30-80 ms; lead with the most important element; one focus at a time |
| Linear or ease-in-out tweens | Springs with mass; snap then hold; anticipation before big moves |
| Logo appears at the end, alone | The logo is built from what the film showed (the morphing shape lands as the mark) |
| Generic "feature" bullets | The real product doing the real thing, with real data and real copy |
| Constant speed, no rhythm | Cuts and hits on the beat; holds that breathe; a lift where the music lifts |
| Stock gradient blobs / glassmorphism | Whatever `style_guide.md` says; if it says neither, neither |

## Commands

| I need to | Run |
|---|---|
| Find the bar for this film | `node "$SKILL/scripts/library.mjs" find showreel kinetic` (or `list`, `show <id>`) |
| Add a reference | `library.mjs add <file or URL> --id=<slug> --genre=<g> --tags=a,b [--vlm]`, fill the card, `library.mjs index` |
| My sheet next to the bar | `library.mjs side out/<name>-<fmt>-master-sheet.jpg <bar id>` |
| See shot end states | `node "$SKILL/scripts/render.mjs" --sheet=auto` then Read the image |
| See chosen moments | `--sheet=0,1.25,2.5` (add `--format=1x1` for another format) |
| See every frame of a fast move | `--strip=2.0:2.4` (60 frames max; `--fps=24` to widen) |
| Full-size frames / poster | `--stills=4.2,7.5` |
| Check determinism | `--verify` |
| Export sound cues | `--cues` -> `cues.json` |
| Render | `--video` (one format) or `--video --formats`; `--range=3:6` for a part; `--fps=30 --blur=1` for drafts. The final render uses `VIDEO.motionBlur` (default 4 sub-frames per frame; 8 for very fast type). Writes `out/<VIDEO.name>-<format>.mp4` and prints the path. Cached frames are reused only while the sources are unchanged |
| Choose music | `node "$SKILL/scripts/music.mjs" pick --dur=<s> --bpm=110-130 --energy=high --lift=<hero s>`; any other track: `music.mjs get <link or search words>` |
| Measure a supplied track | `node "$SKILL/scripts/beats.mjs" song.mp3` -> `beats.js` (add it to index.html, use `B.measured(BEATS)`) |
| Make the score + SFX | `node "$SKILL/scripts/synth.mjs" --dur=<film s> --bpm=<VIDEO.bpm> --mood=drive --cues=cues.json --sections=... --end=<end card s>` |
| SFX over a supplied track | `node "$SKILL/scripts/synth.mjs" --sfx-only --track=song.mp3 --cues=cues.json` |
| QC the master | `node "$SKILL/scripts/qc.mjs" out/<name>-<fmt>.mp4 --expect=<film s> [--loop] [--holds=13.6-15]` (holds: intended still stretches from SPEC) then Read the master sheet it writes |

Renders are fast (about 10-40 ms a frame), so iterate on sheets and strips, and render the full film only for QC.
A final render with motion blur is frames x sub-frames screenshots and takes minutes: run it in the background
(or with a long timeout) rather than under a 2-minute command limit.

## Effort

New films: xhigh or max effort; small fixes and re-renders: medium. Long films (over ~45 s or 8+ shots): write
`ANIMATION_GUIDE.md` (the engine rules and style for helpers) and `STORYBOARD.md` (shots, times, states), split the
film into one file per chapter under `src/`, and give each chapter to a subagent with both files. You keep the
timeline, the sound and the critique.

## Other renderers

The engine here has no dependencies, and it suits kinetic type, UI films, 2D illustration and generative work. If
the user asks for Remotion (React) or HyperFrames (HTML), or the project already uses one, follow that framework's
own skill for rendering and keep gates 1-3 and 6-8 from this one: the brief, reference, spec, sound and critique
loop are what make the film; the renderer only draws it.

## Common mistakes

- Building before the brief and reference exist: you get the default look, then spend rounds undoing it.
- Describing a style ("modern, clean, bold") instead of naming one or showing a frame.
- Judging motion from a contact sheet: sheets show composition; strips and the encoded master show motion.
- Restarting a spring when its target changes (visible kink): use `M.track`.
- Sound placed by ear after the fact: cues belong to `T` in `scene.js`, so they move when the cut moves.
- Cropping 16:9 to make the vertical: lay out against `L` and let each format recompose.
- Calling it done after the render exits 0, without reading the master sheet and the QC report.
- Scoring sound from numbers alone: loudness and a spectrum prove the hits land on the cuts, not that it sounds good.
  Say so in the report, and ask the user to listen.
- Stopping the critique loop early without saying so. If you stop before 8+ everywhere, report the open scores.
