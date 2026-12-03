---
name: ffmpeg-setup
description: This Mac has a single ffmpeg, Homebrew ffmpeg-full (force-linked); don't add bundled copies
metadata:
  type: user
---

On 2026-11-29 the user chose to keep only Homebrew `ffmpeg-full` (`brew link --force ffmpeg-full`); plain `ffmpeg` was uninstalled and `imageio-ffmpeg` removed from `~/.venvs/reels`. The user was annoyed to find duplicate ffmpeg copies.

**How to apply:** check `brew list` before installing a tool or a package that bundles a binary (keg-only installs aren't on PATH). If `ffmpeg` vanishes from PATH after a brew upgrade, re-run the force link.
