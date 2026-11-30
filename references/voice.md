# Voice

A voice-over turns the film around: the voice is the clock. Render it first, read its word times, and build `T`
from them, so a word lands on the frame where the thing it names appears. Music and effects are laid under it
afterwards. The rule from the films that work this way is **one sentence, one image**, and the film still reads
with the sound off.

## When to use it

Use a voice when the film has to explain or argue: a launch film in story mode, an explainer, a product demo with
steps, an ad that names a pain and a promise. Skip it for showreels, loops, lyric and music films, and anything
under ~8 s, where the beat grid is the clock and words on screen do the talking.

Ask before using it: it costs credits and needs the user's ElevenLabs key. Without a key, write the script anyway
and run `--dry-run` so the user sees the cost.

## The key

`~/.config/motion-reel/.env`, one line: `ELEVENLABS_API_KEY=...` (or the same variable in the environment). The
script reads it and sends it only in the request header. Never print it, paste it into a prompt, or copy it into
the film's folder. A missing or rejected key stops the run with a message that says where to put it.

## Writing the script

`script.txt` in the film's folder:

```text
# hook: the enemy line
Каждый день ты теряешь час на отчёты.
[pause 0.6]
Встречайте Ledger.
Он собирает отчёт за минуту.

Попробуйте бесплатно. [pause 0.3] Ссылка в профиле.
```

- One idea per line. A line is a caption and, usually, a shot. Short sentences, 4-9 words; 2-3 words per second
  is a natural pace (Russian runs slightly slower per word than English).
- A blank line starts a paragraph: `--gap` seconds of silence (0.35 default) and a new API request.
- `[pause 0.6]` inserts exactly that silence. Put one before the reveal: the gap is where the hero image lands.
- Lines starting with `#` are notes and are not spoken.
- Write numbers and brand names the way they should be said ("двадцать четыре на семь", "Леджер") when the model
  reads them wrong. Abbreviations and units are the usual offenders.
- Every line must also stand as on-screen text: if the film is watched muted (most feeds), the captions carry it.
- Length: a 30 s film holds about 60-75 words. Count before rendering.

## Picking a voice

```bash
node "$SKILL/scripts/voice.mjs" voices                    # voices in the account: name, id, labels, verified languages
node "$SKILL/scripts/voice.mjs" voices --lang=ru          # only voices verified for Russian
node "$SKILL/scripts/voice.mjs" voices --library --lang=ru   # native Russian voices from the public library
```

- **English:** the premade voices work well. Launch/ads: Brian, Liam, Eric (male), Sarah, Jessica, Laura (female).
  Calm explainer: Daniel, Alice, River. Storytelling: George.
- **Russian:** premade voices speak Russian through multilingual models with a slight accent. For a native voice,
  pick one from `--library --lang=ru` (sort by "used by"), add it to My Voices on elevenlabs.io, then use its id.
- Match the voice to the brief's tone, and listen to one line before rendering the whole script.

`--voice` takes an id or the start of a name (`--voice=George`). Names are remembered in the cache folder, so a
re-run from cache works offline.

## Rendering

```bash
node "$SKILL/scripts/voice.mjs" say script.txt --voice=George --dry-run     # characters, credits, $; no API call
node "$SKILL/scripts/voice.mjs" say script.txt --voice=George --out=audio/vo.wav
```

Writes `audio/vo.wav` (48 kHz mono), `vo_words.json` and `vo_words.js` in the current folder. Add
`<script src="vo_words.js"></script>` to `index.html` before `scene.js` (next to where `beats.js` goes).

Every request is cached in `~/.cache/motion-reel/voice` by a hash of its text, its neighbours, voice, model,
settings and format. Edit one paragraph and only that one is sent again; an unchanged re-run costs nothing.
Each paragraph is sent with the text around it as context, so the intonation carries across the joins.

| Setting | Default | What it does |
|---|---|---|
| `--model` | `eleven_multilingual_v2` | Stable, 29 languages incl. Russian, 1 credit/char. `eleven_v3`/`eleven_v4`: more expressive, 1 credit/char, take `--lang`. `eleven_flash_v2_5`: half price, flatter; fine for drafts |
| `--stability` | 0.5 | Lower = more emotion and variation between takes; higher = even, announcer-like. Ads: 0.35-0.5. Explainers: 0.5-0.7 |
| `--similarity` | 0.75 | How close to the original voice. Above 0.85 can bring artefacts |
| `--style` | 0 | Exaggerates the voice's style. 0-0.3; more costs stability and speed |
| `--speed` | 1 | 0.9-1.1 is safe. Slow the voice here rather than stretching the audio |
| `--lang` | none | ISO code (`ru`, `en`); ignored by multilingual_v2 |
| `--gap` | 0.35 | Silence between paragraphs, seconds |
| `--lead` | 0 | Silence before the first word, if the first shot needs to land before the voice |
| `--format` | `pcm_48000` | Uncompressed, sample-exact against the word times (measured within 1 ms); works on the free plan. If a plan refuses it, the run falls back to `mp3_44100_128`, whose 576-sample encoder delay is trimmed on decode (measured within 2 ms). `pcm_44100`/`wav_44100` need a Pro plan |

## Timing the picture to the voice

`VO` in `scene.js`:

```js
const T = {
  open: 0,
  pain: VO.at('теряешь'),          // start of the word, seconds
  reveal: VO.at('Встречайте'),     // hero frame lands on the word that names it
  name: VO.at('Ledger'),
  steps: VO.line(3).start,          // start of line 3 (0-based; -1 = last line)
  cta: VO.line(-1).start,
  end: VO.dur + 0.8,                // hold the end card after the last word
};
cue(T.reveal, 'hit');
```

- `VO.at(word, n)` start of the n-th occurrence (1-based; case, punctuation and ё/е are ignored; a phrase like
  `'новый продукт'` works too). `VO.end(word)` its end. A word that is not there throws, so a script edit that
  breaks the cut fails loudly in the render.
- `VO.words` `[{w, text, start, end, line}]`, `VO.lines` `[{text, start, end}]`, `VO.wordAt(t)`, `VO.lineAt(t)`.
- **One sentence, one image.** Cut on each line's start (or 1-2 frames before it); the image names what the
  sentence says. Never cut mid-word.
- The noun or verb that carries the line gets the contact: the hit, the slam, the reveal start on its `VO.at`.
- Put the beat grid second: set `VIDEO.duration` from `VO.dur`, and snap shots that have no word to the grid.
- Frame 0 is never black: the first shot is already on screen when the first word starts.
- **Captions from word times:** show `VO.lines[VO.lineAt(t)].text`, highlight words up to `VO.wordAt(t)`. Pop each
  word on its `start`; clear the line at its `end` + 0.2 s, or when the next line starts. Keep captions in the
  safe area and inside the style guide's type.

Re-render the voice after any script edit, then re-render the frames: `T` moves with the words.

## Mixing

```bash
node "$SKILL/scripts/render.mjs" --cues
node "$SKILL/scripts/synth.mjs" --dur=<VO.dur + tail> --bpm=<VIDEO.bpm> --mood=glow --out=audio/music.wav   # or a supplied bed
node "$SKILL/scripts/synth.mjs" --dur=<same> --mood=none --cues=cues.json --out=audio/sfx.wav
node "$SKILL/scripts/voice.mjs" mix --vo=audio/vo.wav --music=audio/music.wav --sfx=audio/sfx.wav --out=audio/mix.wav
```

What it does, and the numbers:

- Voice: high-pass 75 Hz, gentle compression (3:1 from -22 dB), set to -16 LUFS on its own.
- Music bed: set to 10 dB under the voice (`--music-db=-10`), then sidechain-ducked by the voice
  (`--duck=soft`, 4:1, 40 ms attack, 600 ms release). While the voice speaks it sits about 17-20 dB under it; in
  the gaps it comes back up and fills the film. `--duck=strong` (12:1) for busy music, ~25 dB under. `--duck=off`
  for a bed that is already quiet.
- SFX: 6 dB under the voice (`--sfx-db=-6`), not ducked, so hits stay on the picture. Keep long sounds off words.
- Master: -14 LUFS integrated, true peak at or below -1.5 dBTP (4x-oversampled limiter).
- The command prints the final loudness and how far the ducked music sits under the voice. If a word is lost
  under a hit or the music, move the hit, not the voice.
- `--music-start=<s>` starts a supplied track later; it fades in 0.3 s and out over the last 1.5 s.

Listen-check without ears: `ffmpeg -i audio/mix.wav -lavfi showspectrumpic=s=1000x300:legend=0 spec.png` and
confirm the voice's band (200 Hz-4 kHz) stays brighter than the music under it. Then tell the user to listen.

## Costs

| Model | Credits per character | API list price |
|---|---|---|
| `eleven_v4`, `eleven_v3`, `eleven_multilingual_v2` | 1 | $0.08 / 1000 chars |
| `eleven_flash_v2_5` | 0.5 | $0.04 / 1000 chars |

A 30 s script is about 400-500 characters: about 500 credits, or 4 cents. The free plan has 10,000 credits a
month (about 20 such films); Starter has 75,000. Only the script text is billed. Cached pieces are free, and so
are `voices`, `--dry-run` and `quota` (`voice.mjs quota` prints credits used and left).
