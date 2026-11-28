# Reference

Naming a style beats describing one, and a frame beats naming. A reference gives you pacing, type, palette and
transitions to copy; without one you fall back to the default look. Let the reference pick the technique too: give
the look and the constraints, not the library.

## Three kinds, and how to read each

**A frame.** Read it, then write down what to take and what not to:
"take the palette, the condensed type and the grain; not the subject, not the layout".
Sample the palette exactly instead of guessing hex values:
```bash
ffmpeg -v error -i ref.png -vf "scale=64:-1,palettegen=max_colors=8:reserve_transparent=0" -frames:v 1 -update 1 -y /tmp/pal.png
```
then Read the 16x16 palette image, or sample pixels: `ffmpeg -v error -i ref.png -vf "crop=1:1:X:Y,format=rgb24" -f rawvideo - | xxd -p`.

**A video.** Break it down before writing any code. Get the file from the user; a link gets downloaded only with
their OK. Put reference videos in `refs/`.

*With the `rea-video` skill installed* (`rea-video --help` works): invoke the `rea-video` skill and follow its
breakdown flow for each reference video, then its visual review (`review` -> look at the shots, fill the answers ->
`apply-review`); do the review even with a VLM, since it is more accurate than the VLM alone. The command:
```bash
# a video model watches each shot's motion and hears its sound (what still frames can't show you); use it when the
# key file exists. It uploads the shot clips to that provider, so leave it off for private client material.
VLM=$( [ -f ~/.config/rea-video/.env ] && echo "--env-file $HOME/.config/rea-video/.env" )
# --no-moments: its trick/twist finder adds 3-5 calls and tells a motion reel nothing; --workers 4: shots in parallel
rea-video $VLM decompose refs/ref.mp4 -o refs/ref --lang en ${VLM:+--vlm} --no-moments --workers 4
rea-video summary refs/ref/breakdown.json     # its "VLM:" line must say ok; failed / not_configured = it ran without one
```
Never open or print the .env file; the key stays in it. It runs locally; the first run downloads ~250 MB of models once; about 3 min per
15 s clip. Use it for **analysis only**: skip its remake, plan, capsule and remake-run steps (they target AI
generation and some are paid) and never reuse the reference's pixels. Then read its package, not the raw JSON:

| rea-video file | What you take from it | Where it goes |
|---|---|---|
| `refs/<name>/VIDEO.md` | verdict per shot: code / 3D / AI / filmed / screen capture | tells you which shots this engine can match and which need another tool; say so in the brief |
| `video/rhythm.md` | every cut and transition with frame numbers, key frames per shot (move starts, lands, elements in/out) | `style_guide.md` pacing; SPEC beat timing, scaled to your length (keep the ratios, put them on your grid) |
| `video/sound.md` | BPM, key, sections, each SFX with time, type and the on-screen event it lands on | `VIDEO.bpm`, `synth.mjs --key/--mood/--sections`, your `cue()` vocabulary |
| `video/packaging.md` | every text element: timing, position, colour, outline, how it enters | type rules in `style_guide.md`; kinetic-type entrances in SPEC |
| `video/content.md` | the narrative line: hook, info, proof, turn, payoff, call to action | the beat order in `BRIEF.md` (keep the structure, swap in your own content) |
| `frames/` | full-size frames per scene, the drawn layer cut out, sampled colours | exact palette hex values; layout and composition per shot |
| `storyboard.jpg`, `shots/*.jpg` | the whole film at a glance, each shot's first/mid/last | read these yourself; they are the reference frames |

Then write a "Techniques" list in `style_guide.md`: each thing that makes the reference look expensive (lighting,
depth, texture, a transition, a type move), when it happens, and how you'll build it in this engine.

*Without rea-video*, extract frames with ffmpeg and do the same reading by eye:
```bash
mkdir -p refs/frames
ffmpeg -nostats -i ref.mp4 -vf "select='gt(scene,0.3)',showinfo" -fps_mode vfr refs/frames/cut-%03d.jpg 2>&1 | grep -o "pts_time:[0-9.]*"   # cut times + a frame per shot
ffmpeg -v error -i ref.mp4 -vf "fps=4,scale=320:-2,tile=6x5" -frames:v 1 refs/sheet.jpg                                                  # overview
node "$SKILL/scripts/beats.mjs" ref.mp4 --out=refs/ref-beats.json                                                                         # its tempo
```
Write: cut times (-> average shot length), what moves in each shot and how (spring, linear, whip), how text enters,
transitions used, the colour of each act. That table goes in `style_guide.md` as "pacing".

**A library** (a folder of the user's images or past work): a reference nobody else can copy. Read a sample, then
write `style_guide.md` from it first, before any film code. Their own library beats any style you'd name.

**The product itself** (brand films with no reference): open the site, take screenshots of the real UI at the
film's size, pull the real colours from its CSS, the real fonts (`document.fonts`, computed styles), the logo
(SVG if available), and real copy. Real product UI on screen beats any drawn mock-up.

Where to look if the user wants ideas: launch-video galleries, Dribbble/Behance motion, the user's competitors'
launch films. Show 2-3 options as frames and let them pick; don't pick silently.

## TECHNIQUES.md

Written at gate 2 from the library cards (and any reference you just added). It is the contract the critique loop
checks the film against.

```markdown
# Techniques: <film>

**The bar:** <library id> (<one line: what it is, views>). Its scores: hook 8 · idea 8 · reference 9 · ...
Also pulled: <other ids and what each is for: "seven-pulls for its halftone SDF morph code">

## Rhythm to match
<bar's shot count, mean shot, shot-length pattern, cuts/min, where the lift is> -> ours: <the plan, on our grid>

## Techniques
| What makes the bar look expensive | When in the bar | Our own version, and how it is built |
|---|---|---|
| <persistent HUD that says "designer's reel"> | every frame | <our own frame furniture: print-sheet marks, drawn after the camera> |
| ... at least 6 rows: look, type, transitions, showpieces, motion blur, sound ... |

## Don't copy
<the bar's content, words, palette, layouts, logo; the specific showpieces we are replacing>
```

## style_guide.md

```markdown
# Style guide: <film>
Source: <reference(s)>. Take: <...>. Don't take: <...>.

## Palette (sampled)
bg #......  ink #......  accent #......  (2-3 more max, each with its job: "accent = the one thing to look at")

## Type
<family> <weights>, <case>, tracking <..>, size steps in L.u: <hero 16u, title 9u, label 3u>
Text sits <left-aligned on the safe-area grid | centred only on the end card>

## Surface
<flat | paper grain | film grain 3% | halftone | real screenshots on a <colour> stage>

## Motion character
<snappy UI springs, no overshoot on type | heavy, slow camera | hand-held jitter at 8 fps>
Transitions: <hard cuts on the beat | morph from the previous shape | mask wipes in the accent colour>

## Pacing (from the reference)
avg shot <1.4> s; hook at <0-1.5 s>; lift at <bar 5>; end card holds <1.5> s

## Never
<the defaults this film must avoid, in this film's terms>
```
