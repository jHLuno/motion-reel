# Sound

Sound is where "AI video" starts to feel like a film, and in the viral films it was not added in post: the score
was synthesised on the same timeline as the picture, with every cut on the beat.

## Music first: a real track by default

Real music beats synthesis (see the measurements below), and the user makes non-commercial films, so any track is
fair game for their own work. In order:
1. **The user's track**, if they gave one.
2. **The pack**: `node "$SKILL/scripts/music.mjs" pick --dur=<film s> --bpm=<range> --energy=low|mid|high
   [--tone=dark|bright] [--lift=<hero shot s>] [--words=<name words>]`. It knows every track's tempo, loudness,
   tone and lifts (`music.mjs index` after adding files) and prints the second to start each one at so a lift lands
   on the hero shot. Pick by the film, not the first hit: a launch wants a lift; a calm UI film wants low energy
   and no drop; a talking head wants a bed with no vocals under the voice. Use a different track every film
   (`--avoid=` the last ones).
3. **Anything else**: `music.mjs get "<YouTube/SoundCloud link>"` or `music.mjs get "<words to search>"` downloads
   it into the pack and measures it. Search with the genre and "instrumental" when a voice will sit on top.
4. **Synthesis** (`synth.mjs --mood`) only when nothing fits, the film must loop seamlessly, or the score has to
   follow the picture note by note.
Write the track's name in the film's README. You cannot hear it: tell the user which track and window you chose.

**A real track: measure it, then cut to it.**
```bash
node "$SKILL/scripts/beats.mjs" song.mp3 --start=31.5 --dur=15    # the 15 s of the song the film uses
```
It prints the BPM, the first downbeat, the loudest bars and the "lifts" (a bar much louder than the one before: the
drop). Add `<script src="beats.js"></script>` to index.html before scene.js, then `const G = B.measured(BEATS)`.
Put the hero shot on the first lift. Trim the track to the same window for the film's audio:
`ffmpeg -ss 31.5 -t 15 -i song.mp3 -af "afade=t=out:st=14:d=1,loudnorm=I=-14:TP=-1.5" audio/mix.wav`.
Under a real track `synth.mjs` dips the music 2.5 dB for 150 ms under each hit, thud, drop and chime so the
accent cuts through (`--duck-hits=0` turns it off; never duck under every cue: the music pumps).
A breath or a real silence in the track: `--duck=9.0-9.6:-60,4-5:-12` (dB over film-time ranges, 80 ms ramps).
Or in one step: `synth.mjs --sfx-only --track=song.mp3 --track-start=31.5 --dur=15 --cues=cues.json --pack` lays the
cue samples over the window and normalises it.

**Fallback: synthesise on the grid.**
```bash
node "$SKILL/scripts/render.mjs" --cues                      # cues.json from the cue() calls in scene.js
node "$SKILL/scripts/synth.mjs" --dur=15 --bpm=120 --mood=drive --key=F# \
  --sections="intro:0-2,main:2-13,outro:13-15" --hit=6 --end=13.5 --cues=cues.json --out=audio/mix.wav
```
| Mood | Feel | Films |
|---|---|---|
| `drive` | four-on-the-floor, off-beat bass, plucked arp | launches, showreels, energy |
| `glow` | warm pads, soft kick, slow arp, major | product warmth, lifestyle, calm UI |
| `tense` | pulse bass, low drone, risers | reveals, security, dramatic turns |
| `tick` | clicks, sub, sparse pad | UI films, precise product demos |
| `none` | SFX only | when voice carries the film |

Looping films: add `--loop` (no fade-out; the ringing tail is folded onto the start so the seam is inaudible).

Sections: `intro` (no drums: let the hook play on SFX alone, then the beat lands with the first cut),
`main`, `break` (pad only: a breath before the lift), `outro` (fades). `--hit=` puts a riser + sub drop on the
lift; `--end=` rings a final chord where the end card lands.

Real samples instead of synthesised effects: `--pack` (see `assets.md`).

## How pro launch films sound (measured on 7 of them)

- Real samples beat synthesis: a realness model scored a real-recording mix 0.94 and a synthesised one 0.33. With a
  media pack, use `--pack` by default; synthesise only the score, or when no pack exists.
- Music under 89-100 % of the runtime; first sound within ~0.13 s; the end lands at body level (fade < 0.5 s).
- **Not a hit on every cut.** Salient hits 1.2-1.7 per second (measured on films with synthesised scores; under a
  dense real track qc's estimate reads low, so judge by ear, not by the number); accents on the reveal, the logo, the key UI action
  and section changes; everything else rides on the music.
- **At least two real silences** (>= 10 dB drop for 0.15-1.5 s); the first sound after a silence is one of the most
  important sounds of the film. The big reveal: riser -> 0.1-0.5 s silence -> impact with sub drop, once or twice.
- **At least two J/L-cuts**: the next shot's sound starts before its picture (or the last one's rings over).
- Layers: ambience/bed, foley (UI clicks 10-15 dB under the music, one sample per press, no repeated key), music.
- Two sound families for launches: the problem (detuned, scattered) and the product (one key, tuned).
- Sound may lead the picture by up to 1 frame and never lag by 2.

## Cues come from the picture

Every contact makes a sound; draw-ons and drifts are silent. In scene.js, cues read from `T`, so moving a cut moves
its sound:
```js
cue(T.click, 'click'); cue(T.morph, 'swoosh', { vol: 0.35 }); cue(T.lift, 'riser', { dur: 1.2 }); cue(T.logo, 'chime');
for (let i = 0; i < 12; i++) cue(T.type + i * 0.07, 'type', { pitch: 0.9 + M.hash(i) * 0.4 });   // repeats vary in pitch
```
Sounds: `whoosh swoosh swipe hit thud pop bloop click tick type riser drop glitch chime sparkle shutter page tear crumple`
(camera shutter for a photo, a screenshot or a freeze frame; paper page turn, tear and crumple for paper and collage looks).
A riser ends on its cue time; everything else is placed ~25 ms early (late sound reads broken, early reads synced).
Keep SFX at 0.3-0.6 under music; vary pitch on repeats so they don't sound pasted. Leave the 0.3 s before a hit
clear of long sounds (whoosh, riser tails) unless they end on it, or they mask the hit; the hook's first slam above all.

## Voice

Voice-over with ElevenLabs: `voice.md` (`scripts/voice.mjs`). Generate the voice first and build `T` from its word
times: a word's start time is when the thing it names appears. Music sits about 18-22 dB under the voice; mix with `synth.mjs --track=voice.wav --track-vol=1` plus a
quieter `--mood`, or with ffmpeg `amix` + `sidechaincompress`.

## Checks

`qc.mjs` reports integrated loudness (aim -14 LUFS) and true peak (<= -1 dBTP). Listen-check without ears: render
`ffmpeg -i out/reel.mp4 -lavfi showspectrumpic=s=1000x300:legend=0 spec.png`, Read it, and confirm the hits sit on
the cuts (vertical bright lines at the cut times) and the intro, lift and outro are where the spec says.
