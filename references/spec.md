# Spec: the state list

The most-saved motion prompts of the Opus 5.5 wave weren't one-liners. They were specs: inputs to ask for,
direction, a beat-by-beat state list, build rules and gotchas. A fake UI on screen is a film set where every element
has a known state at every beat, so nothing is left to "vibe".

## Treatment first (before the timed spec)

The first structure that comes to mind is the cliché. Write **three candidate structures** (5-8 lines each: the
opening image, the path, the signature shot, the ending), say which you pick and why, and show the user the three
when they are reachable. Then:
- **Not the example again:** compare with the nearest library example; at least 4 of 6 must differ: structure,
  opening, signature shot, camera path, score shape, ending.
- **One signature shot**: the frame people screenshot. Name it and its time.
- **Reads:** for each beat, what the viewer must get (find, understand, register). One read at a time; fast actions,
  slow meanings; lead the eye before each key read; the hold is sized by the read (letters / 15 + 1.5 s for text).

## SPEC.md (any film)

```markdown
# Spec: <film>   <length> s, <fps> fps, <formats>, <BPM> BPM (beat = <s>, bar = <s>)

| # | Start (beat) | Start (s) | Dur | Read (what the viewer gets) | On screen at the END of the beat | Move that gets there | Spring | Camera | Cue |
|---|---|---|---|---|---|---|---|---|---|
| 1 | 0 | 0.00 | 2.0 | the product is real | product UI full-bleed, cursor top-left | UI already there at f0; cursor glides in | snappy | push 102->106% | - |
| 2 | 4 | 2.00 | 1.5 | one click exports | the "Export" button pressed, toast up | cursor clicks; button squashes 0.94 | snappy | locked | click, pop |
...

## Transitions
| Cut at | A state | Mechanism | B state | What carries over (colour, momentum, a measured element) |
|---|---|---|---|---|
| 2.00 | Export button | button floods to fill the frame, contracts into the toast | toast on dark | the accent colour and the button's corner radius |
A crossfade needs a written reason (light, time passing). Every seam is a cut on a beat, a morph, a flood, an iris,
a match cut or a whip; never a default fade.

Genre: <the router's kind: launch | ad | brand | ui | data | explainer | music | product | mood | long | test>
  -> VIDEO.genre in video.js (qc judges the end title by it)
Hook (0-2 s): <beat 1-2 in one line>
Hook word: <the word frame 0 shows, e.g. "LATE SET" | none: a picture hook (the thumbnail is judged by the jury)>
  -> if a word: declare it in texts() as kind 'hook' from t = 0, at least 6 % of the frame height
Lift: <beat N, where the music opens up; the hero shot>
End card: <exact text>, from <s> to the end = <hold> s. Reserve it now: launch/ad/brand >= 4 s; other films
  >= 4 s, or >= 2.5 s when the film is 15 s or shorter; music films and loops may have none. <loop: yes | no>
Small print: <source lines, footnotes, secondary UI: declared kind 'note'; everything else read is >= 2.5 % of
  the frame height>

## Build rules
- One scene function per row; times from T (on the grid), never typed twice
- <film-specific rules: e.g. the shape never cuts; real screenshots only; type never overshoots>

## Gotchas
- <things that will go wrong in this film: long words in 9:16, the logo's thin strokes at 1:1 thumbnail size>
```

## The one-shape UI morph (the 907K-view pattern)

One element, never cut, morphs through the product's states. A cursor drives each change with real clicks. The
last frame equals the first, so it loops.

```xml
<film loop="true" length="12" fps="60" bpm="120" formats="9x16,1x1,16x9">
  <ask>
    <input>product name and one-line promise</input>
    <input>5-7 states the product moves through (real UI, real data)</input>
    <input>brand palette and font, or a screenshot to sample</input>
  </ask>
  <direction>
    One shape on a quiet stage. It is the product: every state is the same element changing size, radius, colour
    and content. No cuts. The cursor is the actor; the shape reacts to its clicks.
  </direction>
  <states>
    <!-- at = beat on the grid. w/h in L.u, r = corner radius in L.u. Every value is a key in M.track -->
    <state at="0"  name="button"  w="38" h="11" r="5.5" fill="accent" content="Generate" />
    <state at="4"  name="loader"  w="11" h="11" r="5.5" fill="accent" content="spinner" cue="click" />
    <state at="6"  name="player"  w="70" h="40" r="3"   fill="surface" content="waveform, play head at 0" cue="pop" />
    <state at="10" name="slider"  w="70" h="6"  r="3"   fill="surface" content="thumb dragged 20% -> 80%" cue="swipe" />
    <state at="14" name="chart"   w="70" h="44" r="3"   fill="surface" content="bars grow, staggered 40 ms" cue="tick" />
    <state at="18" name="palette" w="76" h="30" r="2.5" fill="ink"     content="Cmd-K, typed query, 3 results" cue="type" />
    <state at="22" name="button"  w="38" h="11" r="5.5" fill="accent" content="Generate" />  <!-- = state 0: loop -->
  </states>
  <build>
    <rule>Geometry (x, y, w, h, r) and colour go through one M.track each, keyed at every state: continuous, no kinks.</rule>
    <rule>Content cross-dissolves only while the shape is mid-morph (inside the spring), never on a held shape.</rule>
    <rule>The cursor moves with M.track('snappy'); it arrives 2-3 frames before the click; the click squashes the
          shape to 0.96 for 3 frames and the change starts on release.</rule>
    <rule>Content inside the shape is laid out against the shape's current box, so it reflows during the morph.</rule>
    <rule>Last frame == first frame. qc.mjs --loop checks it.</rule>
  </build>
  <gotchas>
    <g>Text inside a shrinking shape overflows: clip to the shape's rounded rect.</g>
    <g>Colour morphs through grey in RGB: use M.mixColor (OKLab).</g>
    <g>A spring with overshoot on width makes text jitter: snappy with bounce 0 for the box, overshoot only on scale.</g>
    <g>Loops: every multi-target value uses M.loopTrack(t, keys, VIDEO.duration), and the score is made with synth.mjs --loop.</g>
    <g>Canvas shadowBlur and ctx.filter blur are in device pixels: they ignore the camera's scale. Multiply them by the camera zoom.</g>
    <g>Canvas never loads a font by itself: declare @font-face in index.html and await document.fonts.load('600 40px Font') in window.preload.</g>
  </gotchas>
</film>
```

Variations that reuse the pattern: a whole product walkthrough as one shape (feature after feature, real data);
a cartoon of an editor UI where the film edits itself (timeline, waveform, export button, all drawn).
