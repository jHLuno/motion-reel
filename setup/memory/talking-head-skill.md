---
name: talking-head-skill
description: talking-head-reels skill was modified to ask the user about style/fonts/colors; pacing devices stay fixed
metadata:
  type: project
---

`~/.agents/skills/talking-head-reels` (third-party skill, installed 2026-11-29; since 2026-12-03 it lives inside the motion-reel repo at `motion-reel/talking-head-reels`, the old path is a symlink, because the user wants everything in one repo for a new PC) was changed at the user's request: style, fonts, colours and accent are asked per project and saved in `PROJECT/style.json` (`references/style-intake.md`, `scripts/style_check.py`); the devices (change every 2-4 s, words behind the head, etc.) stay. Default Anton and Didot regular lack Cyrillic. Deps installed 2026-11-29 in `~/.venvs/reels`, using system [[ffmpeg-setup]] (run every script with that python); all pre-render steps passed on a synthetic Russian clip after fixing the ffmpeg 9 `-filter_complex_script` removal in cut_pauses.py. First full reel rendered 2026-11-29 (~11 min render for 56 s from 4K; the test folder was deleted at the user's request on 2026-11-30). Lesson: cut_pauses leaves false starts as wordless segments and Whisper hides repeats; transcribe each wordless segment before the EDL. voiceover-glass-reel sits in `motion-king/for-future/`; the VETI pack is to be discussed later (no installing its plugins).
