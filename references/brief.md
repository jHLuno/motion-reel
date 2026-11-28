# Brief

## Which kind of film is this?

| Request | Kind | What it needs |
|---|---|---|
| "make a showreel", "show what you can do" | **Engine test** | Nothing: it tests the setup, not an idea. Say so, make it fast, then offer a real brief. Everybody's one-liner reel rhymes with everybody else's |
| a product, a URL, an app, a launch | **Brand film** | The product's real screenshots, logo, copy and colours (gather them yourself from the URL), music |
| an interface, a feature, a flow | **UI film** | A state list: one shape morphing through the product's states (`spec.md`) |
| a story, a song, a history, a character | **Long film** | The full director's brief below, gates between stages, often subagents per chapter |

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
