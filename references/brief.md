# Brief

## Which kind of film is this? (the router)

The request decides the film. Read it for the kind, then take that row's candidate styles (`styles.md`), music
profile (`music.mjs pick` flags, `sound.md`) and lane. Several rows can apply (a launch with a founder speaking =
talking head + brand film inserts).

| Request sounds like | Kind | Candidate styles | Music (`pick`) | Lane / what it needs |
|---|---|---|---|---|
| a product, URL, app, "launch", "promo", "ad" | **Brand film** | dark-keynote, liquid-glass, colour-block poster, paper cut-out, product hero | `--energy=high --lift=<reveal>` | Real screenshots, logo, copy, colours from the URL; `launch.md`, ask story-led or demo-led |
| an interface, a feature, a flow, "how it works in the app" | **UI film** | living-screencast, one-shape morph | `--energy=mid`, no drop needed | A state list (`spec.md`); the real UI rebuilt from its parts |
| numbers, results, a report, growth, "statistics" | **Data story** | data story, editorial grid | `--energy=mid --lift=<key number>` | Real data in a JSON at the top of scene.js; one chart type |
| a video of a person talking, "reel from my video", interview, podcast clip | **Talking head** | the talking-head skill's own looks | `--energy=low`, instrumental | Hand the edit to the `talking-head-reels` skill; it asks for graphic inserts (charts, processes, UI, explanations) through `graphic_insert.py`, and this skill draws them by `inserts.md` |
| explain a concept, "explainer", a process, education | **Explainer** | ink, paper cut-out, motion notebook | `--energy=low/mid`, or voice + bed | Voice-over first (`voice.md`), picture timed to its words |
| a song, lyrics, "music video", a beat | **Music film** | kinetic type poster, colour-block poster, HUD instrument, halftone | the user's track; `beats.mjs` | Cuts and words on the track's beats and word times |
| a device, packaging, a physical object | **Product hero** | product hero [gl]/[blender] | `--energy=mid/high --tone=dark` | Real model or photos; Blender lane for photoreal |
| a brand mood, event, culture, fashion | **Brand mood** | editorial grid, paper cut-out, halftone print, colour-block poster | by the brand: `--tone` | Real photos or footage beat drawn shapes |
| a story, a history, a character | **Long film** | ink, paper cut-out, archival documentary | by act; may change per act | The full director's brief below, subagents per chapter |
| "make a showreel", "show what you can do" | **Engine test** | anything not used in the last films | any | Say it tests the setup, make it fast, offer a real brief |

**Never the same film twice.** Before choosing a style: `library.mjs list` and look at the last 3 example films.
Pick a style, palette, type family and music track that differ from all of them unless the request asks for that
look. When the request names no look, offer 2-3 candidate styles from the row (one line each, with a sample frame
idea) and take the user's pick; if they want it now, take the one least like the recent films.

## Four decisions every brief makes

1. **Demonstrate, don't claim.** The logline says how the film *shows* the idea working: a mechanism on screen
   (a list emptying, a timer racing, a shape becoming the product), never adjectives. The four most-liked Claude-made
   films were demonstrations. Offer the showreel angle when it fits: "show off what X can do as if it were its showreel".
2. **A relay object.** One element that carries through every shot (a dot, a shape, a cursor, a colour with one
   meaning). It is what makes a film feel like one film.
3. **A sonic signature.** One recurring sound (a tuned tick, a chime, a specific whoosh) that belongs to the product.
4. **The ban list.** Copy it into `style_guide.md` under "Never". The brief may unban one item, with a reason:
   shockwave rings, particle bursts, RGB split, camera shake, lens flares, neon glows, grid floors, bouncy easing,
   crossfades between shots, blur-ins, glossy spheres, cinematic corridors, hyperspace tunnels, generic SaaS
   illustration, cyberpunk, AI gradients as a background, centred text on a gradient, everything fading in.

## Intake: one message, only questions whose answers change the film

- What is it for, and where will it play? (launch post on X, App Store preview, TikTok ad, a page hero, a pitch)
- Length and format? (default 15 s, 9:16; say the default so they can just say yes)
- The subject: product URL, app, repo, or the story in a sentence.
- A reference: a frame, a video, a site, their own past work, or a named style. If none: "I'll take the look from your product; ok?"
- Sound: music (theirs or synthesised), voice-over (needs a TTS key in `.env`), or SFX only.
- Must-haves and must-nots: copy that has to appear, claims that can't, brand rules.

If the user wants it now, don't stall: fill the gaps with stated guesses in `BRIEF.md` and list them at the top
under "Assumed". One wrong guess costs one round; a wrong film costs all of them.

## BRIEF.md

```markdown
# <working title>

**The film in one line:** <logline + the turn or joke. Every later choice gets checked against this line.>
**For / where:** <audience> on <platform>, <format(s)>, <length> s
**How it demonstrates (not claims):** <the mechanism on screen>
**Relay object:** <...>   **Sonic signature:** <...>   **Style:** <name from styles.md>
**The one thing the viewer must remember:** <a product name, a feature, a feeling>

## References
- <file or link>: take <palette / type / pacing / texture>; don't take <subject / layout / logo>

## Tools and assets
- Assets: <logo.svg, screenshots/, fonts/> (gathered from <URL> on <date>)
- APIs: <ELEVENLABS_API_KEY in .env for voice | none>. Spend them economically.
- Music: <supplied track path | synth, mood, BPM>

## Beats (rough; the timed version goes in SPEC.md)
1. Hook (0-2 s): <what stops the scroll>
2. ...
N. Payoff / CTA: <the last image and the line on it>

## Text on screen
<every line of copy, exactly; when it is huge kinetic type and when it sits small like a subtitle>

## Deliverables
<formats, poster frame, loop or not, captions file>

## Assumed (confirm or correct)
- <guess 1>
```

## The director's brief (long films)

The viral long films (a 142-second music video, a 2-minute biopic) came from 9,000-19,000-character briefs that
read like hiring a crew, not describing a video. Add these sections to `BRIEF.md`:

- **Character bible**: proportions (head:body), palette sampled from a sheet, expressions, the silhouette, and an
  identity lock: what never changes when the style changes (the colour of the eyes, the shape of the head).
- **Beat sheet with acts**: timestamps per act, a visual payoff every 3-5 s, a hook in the first 2 s, lyric or
  caption timing taken from the track's word timestamps, not a stopwatch.
- **Workflow gates**: plan -> rig -> stills -> animatic (rough motion, real timing) -> full pass -> polish -> audio
  -> render. Each gate ends with a sheet you read before the next starts.
- **Critique loop**: render stills, score them (`critique.md`), write the 3 worst problems, fix, repeat until 8+.
- **Deliverables**: final MP4, loop check, poster frame, contact sheet, clean source with a README.

**Generate-then-trace** (only when a video-generation API is available and the user wants it): a video model
renders base shots for the hard parts (bodies, cloth, physics), then you redraw the film in code on top, so the
viewer only sees the code-drawn layer. The model gives motion that's hard to hand-code; the code gives a
consistent, ownable look. Treat generated shots as reference footage: extract frames with ffmpeg and trace the
motion, never ship them raw.

**Voice and mascots**: a TTS key in `.env` plus a character who explains the product is a step up from text cards.
Generate the voice first, take word timestamps from it, and time the mouth shapes and captions to those.
