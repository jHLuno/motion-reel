---
name: talking-head-reels
description: Turn a talking-head recording into a finished vertical 9:16 Instagram Reel / TikTok / YouTube Short in a bold editorial style - the user chooses the style, fonts and colours; tightened pauses, kinetic typography, words behind the head, B-roll inserts that illustrate exactly what is being said, split screens with the speaker, camera-move transitions, film grain, voice mastered to -14 LUFS. Everything is rendered by code (Python + ffmpeg/libass) - no After Effects or other editing app needed; footage can be generated with Higgsfield (Seedance). Use this skill whenever someone wants to edit, cut, animate or "make a reel" out of a video of a person speaking to camera, add motion text or B-roll to a speaking video, or match the style of an existing reel - even if they never say "EDL", "render" or "talking head".
---

# Talking-head reels

You turn one recording of a person talking to camera into a finished vertical reel (MP4). The edit
is editorial and fast: the speaker is the spine of the video, and every 2-4 seconds the frame
changes - a punch-in, a big word, a B-roll insert, a split screen - always driven by what is being
said at that moment.

The mechanics are scripted: cutting pauses, mastering the voice, mattes, and a renderer that draws
every frame straight from an edit decision list (EDL). Your job is the editorial part:
understanding the talk, deciding what each beat should look like, finding or generating footage
that fits, writing the EDL, checking stills, and running the revision rounds with the user.

**The look is the user's, the pacing is the skill's.** Style, fonts, colours and accent are asked for every new
project and saved in `PROJECT/style.json`. The devices (a change every 2-4 s, words behind the head, kinetic words,
splits, camera-move transitions) stay.

## Requirements

macOS, Python 3.9+ with numpy and faster-whisper, ffmpeg with libass (Homebrew `ffmpeg-full`).
Optional - Xcode command line tools (Apple Vision mattes) and a Higgsfield connection (generated B-roll).

## What you deliver

- `PROJECT/render/<name>_vN.mp4` - 1080x1920, H.264, AAC 320 kbps, voice at about -14 LUFS.
- `PROJECT/edl.json` (and `edl_vN.json` copies per round) - the whole edit as data; re-rendering it
  always gives the same video.
- QA stills for review (`PROJECT/qa/.../sheet.jpg`).

## Step 0 - setup and intake

Run `python3 scripts/check_setup.py` (paths in this file are relative to the skill folder) and fix
what it reports. Use the same Python for every script; a venv with
`numpy faster-whisper` is the easy route (on this Mac it is `~/.venvs/reels/bin/python`). The ffmpeg must include libass (all text
is drawn with it) - the check says which binary it found.

Then make sure you know (ask only for what is missing - one short message):
1. The recording (path). Ideally 4K horizontal or 1080x1920 vertical, speaker roughly centred.
2. The language, and the script if they have it (helps catch filler words and mis-transcriptions).
3. The colour grade: already graded file, a `.cube` LUT, or "use the camera colour".
4. The call to action at the end (e.g. "comment WORD and I'll send the link").
5. Where B-roll may come from: their own footage, generated clips (Higgsfield / Seedance), free
   stock, brand logos. Ask what they have rights to.
6. Where to keep the project folder (default: next to the video, `<name>_reel/`).
7. **Style**: follow `references/style-intake.md` - ask about style, accent and text colour, fonts, B-roll colour and
   texture, wait for the answer, write `PROJECT/style.json` (after step 1 creates the folder), and run
   `python3 scripts/style_check.py DIR --text "<sample in the reel's language>"`. A `MISS` blocks the render.

## Step 1 - prepare and analyse (scripted)

```bash
python3 scripts/prepare_project.py VIDEO.mov [--graded GRADED.mov | --lut grade.cube] [--project DIR]
python3 scripts/transcribe.py DIR [--language en] [--model small|medium|large-v3]
python3 scripts/cut_pauses.py DIR [--remove 2.40-2.72 ...]
python3 scripts/master_audio.py DIR
python3 scripts/presenter_mattes.py DIR        # needs swiftc; skip only if unavailable
```

`cut_pauses.py` prints every kept segment with its words. Read it against the transcript: remove
false starts, repeated takes and filler words with `--remove start-end` (source seconds) and run it
again. Whisper often hides a false start or a repeat: a kept segment printed with no words, or a short one at a
restart, must be checked by transcribing that slice of `audio/source_48k.wav` on its own before planning (fixing it
after the EDL shifts every time). Report to the user how much was removed (e.g. "81.5 s -> 73.4 s"). Later steps all use the
program timeline (`analysis/program_words.json`).

## Step 2 - plan the edit (your judgement)

Read `references/style-guide.md` (the rules; its colours and fonts are the default preset, replaced by
`style.json`) and `references/edit-planning.md` (how to
turn a talk into beats), then write a beat sheet: one row per beat with program times, the spoken
words, what is on screen (presenter wide/tight, insert kind, layout), the text treatment and the
footage idea. Show it to the user before sourcing footage - it is cheap to change now and
expensive later.

## Step 3 - footage

Run `scripts/style_check.py DIR` once more (the transcript now exists). Then follow `references/broll-sourcing.md`: what to look for, where it may come from, licensing,
generating clips with Seedance through Higgsfield (prompt template, what gets rejected and why),
and making mattes for cut-outs (`scripts/clip_matte.py`). Put everything in `PROJECT/broll/` and
logos in `PROJECT/logos/`. Review candidates with `scripts/clip_sheet.py`. If the user already has
generated clips or inserts, use them - do not regenerate what exists.

### Graphic inserts (charts, processes, UI, explanations) from motion-reel

For a beat planned as `graphic:` (see `references/edit-planning.md`), hand it to the motion-reel skill:
```bash
python3 scripts/graphic_insert.py DIR --id growth --t0 12.32 --t1 14.08 [--layout split] --what "revenue x3 in a year"
```
It writes `PROJECT/graphics/<id>/` with `insert.json` / `insert.js` (size, fps, duration, the reel's colours and
fonts from `style.json`, the spoken words timed from the insert's start, the y-zones the reel's subtitle uses) and
the fonts as files. Then follow `~/.agents/skills/motion-reel/references/inserts.md` in that folder: it builds
`scene.js` from `insert.json` and renders a silent MP4 at the reel's size. Put it in the EDL as a `full` insert with
`"raw": true, "zoom": [1, 1]` on the clip (the script prints the block), so the B&W/colour treatment and the push
do not touch it; halftone, vignette and grain still lie over it, which ties it to the reel. Its sound cues go into the
reel's SFX pass (`cues.json`, times + t0).

## Step 4 - EDL and validation

Write `PROJECT/edl.json` following `references/edl-schema.md` (a full worked example - the reel this
style was built on - is in `assets/examples/example_edl.json`). Then:

```bash
python3 scripts/validate_edl.py DIR/edl.json
```

Fix every error; read every warning and either fix it or consciously accept it.

## Step 5 - stills, then the render

```bash
python3 scripts/render_reel.py DIR/edl.json --stills 0.6 2.4 4.8 ... --out-dir DIR/qa/stills_v1
python3 scripts/render_reel.py DIR/edl.json --out DIR/render/<name>_v1.mp4
```

Stills take seconds: pick one moment inside every beat, plus the middle of every transition, and
check the contact sheet against the checklist in `references/style-guide.md` (no empty edges, words
readable and inside the frame, nothing over the eyes, text in the centre stack, colour treatment
right). Fix the EDL and re-check until it is clean. Then render the full reel (a few minutes on a
recent Mac; see `references/renderer.md`) and give the user the path plus the numbers the renderer
prints (size, fps, duration, loudness).

## Step 6 - revision rounds (how the user wants to work)

- The user sends notes one by one, often screenshots with a few words. Number them (1, 2, 3...),
  confirm briefly, and change nothing until they say they are done ("start", "go", "that's all").
  Then apply all of them in one pass.
- Every round is a new version: copy `edl.json` to `edl_vN.json` before editing, render to
  `<name>_vN.mp4`. Never overwrite a render or an EDL version the user has already seen.
- Check the changed moments with `--stills` first, then render the full video once.
- Keep the same style across rounds; when a note implies a general rule ("no empty edges", "bigger
  subtitles"), apply it everywhere, not just in the screenshot.
- If the user wants different footage for a shot, change that clip in the EDL (see "Swapping clips"
  in `references/edl-schema.md`) - nothing else moves.

## Other tools

- `scripts/render_reel.py --stills ...` - any moments, as PNGs plus a contact sheet.
- `scripts/clip_sheet.py` - frames and hard-cut times of candidate clips.
- `references/renderer.md` - how the renderer works, speed, fonts, troubleshooting.

## Media pack: sound effects and transitions (optional)

If `node ~/.agents/skills/motion-reel/scripts/assets.mjs where` prints a folder, offer sound effects and transitions
after the user approves the picture. Rules for the files: `~/.agents/skills/motion-reel/references/assets.md`.
```bash
M=~/.agents/skills/motion-reel/scripts
# cues.json: [{"t": 1.86, "sound": "whoosh", "vol": 0.35}, {"t": 9.6, "sound": "hit", "vol": 0.4}] - times from the EDL
node $M/synth.mjs --sfx-only --track=DIR/render/NAME_v1.mp4 --track-vol=1 --dur=<reel s> --cues=DIR/cues.json --pack --out=DIR/audio/with_sfx.wav
ffmpeg -i DIR/render/NAME_v1.mp4 -i DIR/audio/with_sfx.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 320k DIR/render/NAME_v2.mp4
node $M/transitions.mjs apply DIR/render/NAME_v2.mp4 --at=1.86,9.6 --use=film-1,glitch-1   # 2-4 big cuts only
```
Keep effects well under the voice. You cannot hear them: name the files used and ask the user to listen. `synth.mjs`
fades a supplied track over the last second; check the reel's last word survives (lengthen `--dur` by 1 s if not).

## Ground rules

- Footage: use only material the user has rights to - their own, licensed or free-licensed stock,
  or clips generated for them. Generated people must not look like real actors or celebrities, and
  no famous characters, costumes, logos or film scenes may be recreated.
- Every render is a new file. Never overwrite something the user has reviewed.
- Work in English in the project files; talk to the user in their language.
