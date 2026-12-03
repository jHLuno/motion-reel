# motion-reel

An agent skill for making motion-design videos from code: showreels, product launch films, UI morph loops, kinetic
type, social reels. The agent writes `scene.js`, a pure function of time; headless Chrome renders every frame
(with real sub-frame motion blur); ffmpeg encodes. A reference library of broken-down films sets the bar each film
is judged against, and a critique loop keeps going until the film reaches it.

`SKILL.md` is what the agent reads. This file is for setting it up on a machine.

## Install (macOS or Windows)

Requirements, both systems:
- Node.js 22 or newer
- ffmpeg on PATH
- Google Chrome, Chromium or (Windows) Microsoft Edge

Clone it straight into the shared skills folder, so `git pull` keeps it current, and link it into each agent.

macOS / Linux, one step for both skills (links them, offers to install the tools, makes the Python venv, runs the checks):
```bash
git clone https://github.com/jHLuno/motion-reel ~/.agents/skills/motion-reel
bash ~/.agents/skills/motion-reel/install.sh
```
By hand instead:
```bash
ln -s ../../.agents/skills/motion-reel ~/.claude/skills/motion-reel     # Claude Code (Codex reads ~/.agents/skills itself)
ln -s motion-reel/talking-head-reels ~/.agents/skills/talking-head-reels
ln -s ../../.agents/skills/talking-head-reels ~/.claude/skills/talking-head-reels
```

Windows (PowerShell; a junction needs no admin rights):
```powershell
git clone https://github.com/jHLuno/motion-reel "$HOME\.agents\skills\motion-reel"
New-Item -ItemType Directory -Force "$HOME\.claude\skills" | Out-Null
New-Item -ItemType Junction -Path "$HOME\.claude\skills\motion-reel" -Target "$HOME\.agents\skills\motion-reel"
```

To push changes, sign in first (`gh auth login`, or Git Credential Manager, which Git for Windows asks for on the
first push). Then check that rendering works from an empty folder:

```bash
mkdir test-film && cd test-film
cp -R ~/.agents/skills/motion-reel/engine/. .
node ~/.agents/skills/motion-reel/scripts/render.mjs --sheet=auto
```

### Windows specifics

- Install the tools with winget (PowerShell):
  ```powershell
  winget install OpenJS.NodeJS.LTS
  winget install Gyan.FFmpeg
  winget install Git.Git
  ```
  Open a new terminal afterwards so PATH picks them up. Claude Code on Windows runs commands in Git Bash, so the
  `cp -R` / `$SKILL` commands in SKILL.md work as written.
- Skills folder: `%USERPROFILE%\.agents\skills\motion-reel` (the same `~/.agents/skills` layout).
- Chrome installed for one user only lives in `%LOCALAPPDATA%\Google\Chrome\Application\chrome.exe`; the renderer
  finds it, and falls back to Edge. Otherwise pass `--chrome="C:/path/to/chrome.exe"` or set `CHROME_PATH`.
- Not yet tested on a Windows machine: if a script fails there, the error message is the thing to fix.

## Companion skills (optional, recommended)

| Skill | What motion-reel uses it for | Install |
|---|---|---|
| rea-video | breaking down reference videos shot by shot (`library.mjs add`) | `npx skills add JuneYaooo/rea-video -g -a claude-code codex hermes-agent antigravity --skill rea-video` and the CLI: `uv tool install --python 3.12 "rea-video[ocr] @ git+https://github.com/JuneYaooo/rea-video"` |
| research-sources | finding reference films on X / YouTube | `npx skills add SamuelZ12/research-sources -g -a claude-code codex hermes-agent antigravity --skill research-sources` and `uv tool install git+https://github.com/SamuelZ12/research-sources` |
| antialgorithm | choosing a look that isn't the default | `npx skills add mankidev/antialgorithm -g -a claude-code codex hermes-agent antigravity --skill antialgorithm` |

`yt-dlp` (for downloading references) and `uv` (for the two CLIs): `brew install yt-dlp uv` on macOS,
`winget install yt-dlp.yt-dlp astral-sh.uv` on Windows.

### Video model for reference breakdowns (optional)

rea-video can send each shot to a video-capable model through OpenRouter. Keys are never in this repository: create
`~/.config/rea-video/.env` (Windows: `%USERPROFILE%\.config\rea-video\.env`) yourself with

```
REA_VLM_API_KEY=<your OpenRouter key>
REA_VLM_BASE_URL=https://openrouter.ai/api/v1
REA_VLM_MODEL=google/gemini-3.8-flash,qwen/qwen3.8-omni-flash
REA_VLM_VIDEO_PART=video_url
```

`library.mjs add ... --vlm` uses it (a few cents per film); without `--vlm` nothing is sent anywhere.

## What's inside

| Path | What |
|---|---|
| `SKILL.md` | the workflow the agent follows: brief, reference bar, spec, stills, motion, sound, critique, ship |
| `references/` | gate-by-gate guides: brief, reference, spec, motion, sound, critique |
| `engine/` | the film template copied into each project: `index.html`, `video.js`, `lib/` (springs, beat grid, layout, engine + preview player) |
| `scripts/render.mjs` | sheets, strips, stills, determinism check, video with motion blur, every format |
| `scripts/synth.mjs` | original score + sound effects on the picture's timeline, loudness-normalised |
| `scripts/beats.mjs` | tempo and beats of a supplied track |
| `scripts/qc.mjs` | checks a finished MP4 (first frame, dead stretches, flashes, loop seam, loudness) |
| `scripts/critique-check.mjs` | says whether the film has reached the bar (DONE / NOT DONE / STOP) |
| `scripts/library.mjs` | find, add and compare against library entries |
| `library/` | reference cards (rhythm, techniques, the bar) and example films with their `scene.js` |
| `fonts/` | 746 font families from the media pack (1931 faces, most with Cyrillic), `catalog.json` with a licence per face, and specimen pages to choose from |
| `media/` | sound effects (the spyr0xz pack, used by `synth.mjs --pack`), the pack's transitions (light-on-black overlays for `transitions.mjs`) and animated backgrounds |
| `talking-head-reels/` | the companion skill that edits talking-head recordings into reels; it asks motion-reel for graphic inserts (`references/inserts.md`). Linked as its own skill by `install.sh` |
| `install.sh` | sets both skills up on a new machine |
| `setup/` | the global and the motion-king `CLAUDE.md`, and the project memory; `install.sh` puts them in place where missing. After changing them on one machine, copy them back here and commit |

## Media pack (optional; this private repository already carries its fonts, transitions and backgrounds)

Music stays outside the repository. Put it into a folder with the subfolder `music/` (other subfolders are still read when the repository has none of that kind), write its path into `~/.config/motion-assets/root`, then run
`node scripts/assets.mjs index`. See `references/assets.md`.

## Updating

Edit the installed copy, commit and push from it:

```bash
cd ~/.agents/skills/motion-reel && git pull    # on the other machine, before working
git add -A && git commit -m "..." && git push  # after changing the skill or growing the library
```
