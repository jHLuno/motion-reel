#!/usr/bin/env bash
# Set up motion-reel and talking-head-reels on a new Mac (or Linux) after cloning this repository:
#
#   git clone https://github.com/jHLuno/motion-reel ~/.agents/skills/motion-reel
#   bash ~/.agents/skills/motion-reel/install.sh
#
# Links both skills into ~/.agents/skills and ~/.claude/skills, puts the CLAUDE.md files and project memory from
# setup/ in place (only where missing; project folder ~/Desktop/motion-king), installs the tools with Homebrew when it is there
# (asks first), makes the Python venv talking-head-reels uses, and runs both skills' checks. Safe to run again.
set -euo pipefail
REPO="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
AG="$HOME/.agents/skills" CL="$HOME/.claude/skills"
mkdir -p "$AG" "$CL"

link() { # link <target> <path>: make <path> a symlink to <target>, leaving a real folder alone
  if [ -L "$2" ]; then ln -sfn "$1" "$2"
  elif [ -e "$2" ]; then echo "  keep: $2 is a real folder, not replaced (move it away and run again to link it)"
  else ln -s "$1" "$2"; fi
}
[ "$REPO" = "$AG/motion-reel" ] || link "$REPO" "$AG/motion-reel"
link "motion-reel/talking-head-reels" "$AG/talking-head-reels"
link "../../.agents/skills/motion-reel" "$CL/motion-reel"
link "../../.agents/skills/talking-head-reels" "$CL/talking-head-reels"
echo "skills linked: $AG/{motion-reel,talking-head-reels} and $CL/"

# working rules and memory (setup/): put in place only where nothing exists yet, never overwrite
put() { if [ -e "$2" ]; then echo "  keep: $2 exists (the repo copy is $1)"; else mkdir -p "$(dirname "$2")" && cp "$1" "$2" && echo "  added $2"; fi; }
PROJ="$HOME/Desktop/motion-king"
put "$REPO/setup/CLAUDE.global.md" "$HOME/.claude/CLAUDE.md"
put "$REPO/setup/CLAUDE.motion-king.md" "$PROJ/CLAUDE.md"
mkdir -p "$PROJ/ready-vids" "$PROJ/refs"
[ -e "$PROJ/skill" ] || ln -s "$AG/motion-reel" "$PROJ/skill"
MEM="$HOME/.claude/projects/$(printf %s "$PROJ" | sed 's|[/.]|-|g')/memory"
for f in "$REPO"/setup/memory/*.md; do put "$f" "$MEM/$(basename "$f")"; done

need=()
command -v node >/dev/null || need+=(node)
command -v ffmpeg >/dev/null || need+=(ffmpeg-full)
command -v yt-dlp >/dev/null || need+=(yt-dlp)
command -v python3 >/dev/null || need+=(python)
if [ ${#need[@]} -gt 0 ]; then
  if command -v brew >/dev/null; then
    read -r -p "install with Homebrew: ${need[*]} ? [y/N] " a || a=
    [ "$a" = y ] && brew install "${need[@]}"
  else echo "missing: ${need[*]} (install them, then run this again)"; fi
fi
ls /Applications | grep -qiE 'chrome|chromium' || echo "note: Google Chrome is needed for rendering"

V="$HOME/.venvs/reels"
if [ ! -x "$V/bin/python" ] && command -v python3 >/dev/null; then
  read -r -p "create the Python venv for talking-head-reels at $V (numpy, faster-whisper, fonttools)? [y/N] " a || a=
  [ "$a" = y ] && python3 -m venv "$V" && "$V/bin/pip" install -q numpy faster-whisper fonttools
fi

echo; echo "== talking-head-reels check"
PY="$V/bin/python"; [ -x "$PY" ] || PY=python3
"$PY" "$AG/talking-head-reels/scripts/check_setup.py" || true
echo; echo "== motion-reel fonts"
node "$REPO/scripts/assets.mjs" find fonts --n=0 2>/dev/null | tail -1 || true
echo; echo "Media pack (sfx, music, transitions): copy it to this machine, then"
echo "  mkdir -p ~/.config/motion-assets && echo /path/to/pack > ~/.config/motion-assets/root"
echo "  node $REPO/scripts/assets.mjs index && node $REPO/scripts/music.mjs index"
