---
id: makermap-oneshape
kind: reference
title: MakerMap one-shape loop: sign-up to dot globe of 3,393 real makers to search, one morphing shape
genre: brand-launch
tags: [product-promo, code-made, one-shape, real-data, ui-morph, cursor, dot-globe, rolling-numbers, tab-stretch, loop, warm-gray, motion-blur]
format: 1x1 1440x1440 60fps
length: 20.05
bpm: 120
shots: 5
mean_shot: 4.01
bar: {hook: 6, idea: 9, reference: 9, composition: 9, type: 8, motion: 9, rhythm: 8, transitions: 9, sound: 6, finish: 9}
source: https://x.com/verbove/status/2103483957266268381
views: 18.7K
---

# MakerMap one-shape product loop (@verbove)

The author's prompt template is `prompt.md` (inputs / rules / structure / motion / export); he showed Opus 5.5 one
viral motion post (almost certainly `twoclipping-uimorph`) and said "explain MakerMap, but make it insane".
Breakdown: `rhythm.md`, `timeline.md`, `sound.md` (rea-video, no VLM). Contact sheet at 2 fps: `sheet.jpg`.
Tool corrections: one shape is never cut; the 5 "shots" are colour changes the detector read as dissolves.
"Handheld shake" in shot 2 is the globe rotating.

## Numbers
20 s loop at 120 BPM (beat 0.5 s); about 16 states, one every 2-3 beats, an action (click, keystroke, count tick)
on every beat. No cuts: every transition is a morph of 0.2-0.5 s.
Path: logo pill -> "Put me on the map" button (click) -> handle field typing "@verbove" -> "Is this you?"
profile card ("That's me" click) -> loader -> check -> orange pin "You're on the map" -> dot globe filling with
makers, counter 3,314 -> 3,393 -> collapse to a dot -> "6 matches all in Lisbon" pill -> dark list card ->
stats card with tabs (3,393 makers / 2,266 products / 119 countries) -> "Makers coffee" event, RSVP -> search
"ai founders in berlin" with results -> logo pill.
The lift is the globe (6.5-10 s): the only state that fills the frame and the only one with hundreds of moving
elements, framed by small pill states on both sides.

## Techniques
| Technique | When | How to build it in this engine |
|---|---|---|
| One shape never cut: pill -> button -> field -> card -> circle -> globe -> pill -> card | whole film | one rounded rect; x, y, w, h, radius, fill each a `M.loopTrack` keyed per state on the beat grid; content clipped inside and laid out against the current box |
| Cursor drives everything: clicks, typing, RSVP | 1-3, 4-5, 15-16 s | cursor position `M.track` with `snappy`, arriving 2-3 frames before each click; press squash 0.96 for 3 frames; the state change starts on release |
| Content enters after the container starts morphing, leaves before the next | every state | content alpha/blur/y on its own spring starting 0.1 s after the box key, exit 0.1 s before the next key; short blur 6 -> 0 px |
| Loader -> check -> pin: the accent arrives as an object, not a fill | 4.5-6.5 s | spinner arc rotation from `t`; check stroke dash offset on `snappy`; orange dot scale on `playful` with a ring pulse (radius spring, alpha falling) |
| Dot-matrix globe filling with real maker locations | 6.5-10 s | land as a lat/lon dot grid from a small land bitmap; orthographic projection, longitude rotating with `t`; back hemisphere culled; each maker dot (real coordinates) scales in on `M.stagger` by index; city clusters drawn larger |
| Rolling counter pill under the globe | 7-10 s | count = floor(spring progress * total); each digit a 0-9 strip clipped to its slot; motion blur smears the roll |
| Globe collapses to the user's dot, which becomes the next pill | 10-10.5 s | the globe radius tracks down to the pin size while the shape's w/h track up into the pill: match on the orange dot |
| Tabs with a stretching indicator, big numbers swapping | 12.3-13.8 s | indicator left edge on `snappy`, right edge on `base` (it stretches toward the target); number rolls per tab |
| Light-to-dark state switch without a flash | 11-12.3 s | fill tracks #14161a <-> #ffffff through `M.mixColor` (OKLab) while content is out; never fade black into orange |
| Soft real shadows and a warm gray stage | every frame | two shadow passes (ambient wide + contact tight) under the shape; shadowBlur multiplied by camera zoom; camera zoom on a heavier spring so each state fills the frame |
| Seamless loop | 19.5-20 s | last state equals the first including cursor speed; `M.loopTrack`, `synth.mjs --loop`, `qc.mjs --loop`; motion blur 6 sub-frames |

## Look
Palette: warm gray stage #efefe9 (lighter centre to #f6f6f2), near-black shape #14161a, white cards #ffffff,
one accent orange #ef5a2a for the user's pin, maker dots and RSVP, light gray #9a9a96 for secondary text.
Type: one geometric grotesk (bold for numbers and names, regular for meta), a mono only for the closing URL.
Surface: soft two-layer shadows, 1 px hairlines, real avatars and real data; no gradients on UI, no glow.

## Sound
120 BPM bed in A minor across the whole loop; one SFX found (17.1 s). rea-video reports a TTS-like voice on 37%
of the film; the post does not mention narration, so treat it as unverified. Cuts don't exist; the beat lives in
the clicks and keystrokes, and none of them carries a sound: the weakest line.

## Don't copy
Its state list, the globe-of-users idea as-is, the copy ("Put me on the map", "Makers coffee"), the orange pin and
warm gray. Shared with `twoclipping-uimorph`: one shape, cursor, stretch tabs. Take the real-data rule (the counts
and avatars are the product's), the single frame-filling showpiece in the middle, and the collapse-to-a-dot
match that hands one state to the next.
