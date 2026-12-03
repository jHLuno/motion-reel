# Media pack (optional)

A folder of sound effects, transitions, background videos, music and fonts kept on this machine (`$MOTION_ASSETS` or
the path in `~/.config/motion-assets/root`; subfolders `sfx/ transitions/ backgrounds/ music/ fonts/`). Check with
`node "$SKILL/scripts/assets.mjs" where`. No pack: skip this file; synthesised sound and canvas drawing cover it.
Never commit pack files to a repository.

Search: `assets.mjs list [kind]`, `assets.mjs find <kind> <words> [--max=s] [--min=s] [--cyrillic]`.
File names say little ("Whoosh (14)"): you cannot hear them, so tell the user which files you used and ask them to
listen.

**Sound effects.** They ship with the skill: the spyr0xz pack in `media/sfx/spyr0xz` (284 files: Whooshes, Impact,
Risers, Glitches, Clicks, UI, Camera, Paper, Car, Ambient & textures, Other, Memes). `synth.mjs ... --cues=cues.json
--pack` swaps the synthesised cue sounds for its samples (whoosh, swoosh, swipe, hit, thud, drop, click, tick, pop,
bloop, type, riser, glitch, chime, sparkle, shutter, page, tear, crumple; the map is `PACK_CATS` in synth.mjs). Another
`--seed` picks other files. The rest (car, ambience, memes) by file: `node scripts/assets.mjs find sfx car`. A specific file: `cue(T.x, 'hit', { file: '/abs/path.wav' })`. Meme sounds only when the brief is a meme reel.

**Music.** `synth.mjs --sfx-only --track=<file> --track-start=<s> --dur=<film s> --cues=cues.json --pack`; cut on
its beats with `beats.mjs <file> --start=<s> --dur=<film s>`. Choose with `music.mjs pick` (tempo, energy, tone,
where the drop is); add any track with `music.mjs get <link or search words>` (see `sound.md`). The user's films
are non-commercial, so pack and downloaded music is fine for them; name the track in the README, and swap it
before any commercial use.

**Transitions** (light on black, applied after the render): `transitions.mjs list`, then
`transitions.mjs apply out/film.mp4 --at=<cut times from T> --use=film-1,glitch-1`. Their peak is near white and
hides the cut for a few frames. Use them on 2-4 big cuts, not every cut, and run `qc.mjs` again (flash limit).

**Backgrounds** (video under the scene): extract the needed seconds into the project and draw the frame for `t`:
```bash
mkdir -p assets/bg && ffmpeg -i "<background>" -t 6 -vf "fps=30,scale=1080:-2" assets/bg/%04d.jpg
```
```js
// scene() may be async; awaiting decode keeps the render deterministic
const img = new Image(); img.src = `assets/bg/${String(1 + Math.floor(t * 30) % 180).padStart(4, '0')}.jpg`;
await img.decode(); c.drawImage(img, 0, 0, L.W, L.H);
```

**Fonts.** The skill ships its own: `fonts/` holds 746 families (1931 faces, most with Cyrillic), each face with its
licence in `fonts/catalog.json`. Choose by eye from `fonts/specimen-01..19.jpg` (one line per family, its tags beside
it; an orange tag = not an open licence) or by words: `node scripts/assets.mjs find fonts condensed --cyrillic`, add
`--open` when the film may be published commercially. Transitions and backgrounds also ship with the skill
(`media/`); the pack adds sound effects and music. Pick the face that fits
the style guide, not the first hit. Copy the chosen file into the project's `assets/`, add `@font-face` in `index.html`, and await
`document.fonts.load(...)` in `window.preload`. The pack has no licences: note the font names in the README.
