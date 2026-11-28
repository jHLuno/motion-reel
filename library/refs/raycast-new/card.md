---
id: raycast-new
kind: reference
title: Raycast "New Raycast. Coming 2026": glass UI on black silk, macro camera, match-cut feature chain, mono outro
genre: brand-launch
tags: [product-promo, studio, brand-film, saas, black-silk, frosted-glass, macro-camera, real-ui-flow, match-cut, emoji-carousel, waveform, mono-type-outro, sfx-per-event]
format: 16x9 3840x2160 30fps
length: 38.55
bpm: 92
shots: 17
mean_shot: 2.267
bar: {hook: 7, idea: 9, reference: 10, composition: 9, type: 9, motion: 9, rhythm: 8, transitions: 9, sound: 9, finish: 10}
source: https://www.youtube.com/watch?v=Mi173xGb0ZA
---

# New Raycast. Coming 2026 (Raycast)

Studio product teaser. Breakdown: `rhythm.md`, `timeline.md`, `sound.md`, `packaging.md` (rea-video + Gemini 3.8
Flash). Contact sheet at 2 fps: `sheet.jpg`. Tool corrections: the measured 185 BPM is double time; the tool's own
alternative 92.3 BPM is used. Shots 2 and 15 ("still image + pan/zoom") are live UI with a camera move. Many
"jump cuts" (3-4, 8-9, 12-13) are continuations of one camera move. The packaging text list mixes up the outro
words: the sheet shows LAUNCHER DESIGN, COMPACT MODE, HOTKEY TYPES, VOICE FEATURES, SETTINGS DESIGN, AI CHAT, FILE
SEARCH, then RAYCAST.

## Numbers
17 shots, mean 2.27 s, 25 cuts/min.
Shot lengths `1.0 2.7 | 0.4 1.6 3.2 2.3 | 2.8 0.5 2.3 0.5 | 2.9 0.5 1.7 1.7 2.0 | 2.1 | 10.3`, in five parts: silk +
search bar macro, then clipboard/hotkey, emoji carousel into voice, AI chat with agent steps, an update toast, and a
10 s mono type outro on black.
Transitions: macro pull-back, hard cuts inside one continuous move, a 0.2 s wipe, a 0.6 s slide on a tilted
window, and the match cut where the selected emoji tile becomes the microphone button (16.8-17.3 s).
The lift is the emoji carousel into voice (11-20 s). The outro then swaps one word every ~0.4 s, closing with an
impact SFX on the cut to black (28.3 s).

## Techniques
| Technique | When | How to build it in this engine |
|---|---|---|
| Black silk backdrop: soft fabric folds with one moving highlight, behind every UI shot | 0-28 s | supplied or AI-generated plate is best; in code, sum 3-4 diagonal sine bands shaded by their slope into a 1/4-res offscreen canvas in preload, upscale with smoothing, and slide a narrow bright band across on `M.noise` so the light moves while the cloth stays |
| Macro camera on the product: giant "Search" with caret, the glass bar cropped by the frame edges, then a pull-back to the full launcher | 1.0-4.1 s | camera scale 3.2 -> 1 on a long `heavy` (or two `M.track` keys), pivot near the caret; type at true size, scaled by the camera so it stays sharp at 4K; bg plate gets a stronger blur while the camera is close (fake depth of field) |
| Frosted glass panels: blurred backdrop through the panel, 1 px bright top edge, inner shadow, darker tint | every UI shot | clip to the panel rect, redraw the silk with `ctx.filter = 'blur(40px)'` and a dark tint, then a 1 px linear-gradient stroke (white 30% at the top to 0) and a soft outer shadow; cache the blurred plate once per shot |
| Real UI flows at true speed: "clipboard" typed letter by letter, results filter, action panel, hotkey recorder ⌥⌘V -> green "Saved" | 3.7-8.9 s | typing from `M.step(t, 16)`; list rows reflow on `snappy`; hotkey keycaps pop with `M.stagger` 0.05; "Saved" = the panel fill `M.mixColor` to a dark green for 0.4 s and back; each event gets its own SFX cue |
| Camera that keeps drifting and tilting between UI states, never locked | 5.7-24 s | camera x/y/zoom on `M.track` keyed per state with `base`; a slight shear (`ctx.transform(1, 0.03, -0.05, 1, ..)`) on angled shots; at least +3% zoom drift across any hold |
| Emoji carousel with a selection ring coloured by the emoji: orange glow on fire, cyan on the drop, white on the mic | 11.2-16.8 s | tiles on one strip, x a `M.track` with one key per beat; selected tile scale 1 -> 1.08, ring colour and glow (`shadowColor`, blur 30) taken from a per-tile colour; neighbours dim with distance |
| Match cut: the selected mic tile shrinks into the voice button, which grows into a waveform pill | 16.8-18.3 s | the tile's rect tracks into the small button rect (one shape), then the pill's width springs open; waveform bars height = `abs(M.noise(t * 6 + i))` times an envelope |
| AI agent steps arriving one by one with spinners turning into service icons (Linear, GitHub, note) | 22.5-26 s | rows on `M.stagger` 0.35 s; each row spinner rotation from `t` until its done time, then crossfade to the icon with a 0.1 s scale pop; text colour from grey to white when done |
| Mono kinetic outro: "NEW" pinned left, the right word swapping every ~0.4 s on black, then the words slide together into "NEW RAYCAST", "COMING 2026", logo | 28.3-38.5 s | small mono at ~1.5% of frame height, white on #000; swap with hard in/out on a fixed list; the merge is the right word's x on `heavy`; huge empty black is the point; logo last with a short pop |
| Sound design on every UI event over a quiet synth drone | whole film | 14 hits: whoosh on the first cut, typing, pops on appear, clicks on select, ding on save, impact on the outro cut; export cues from `render.mjs --cues` and place them in `synth.mjs` |

## Look
Palette: black #000000 and silk greys #0c0c0c-#232323, glass panels about #1a1a1a at 85% with a white 1 px edge, text
#f2f2f2 / #8a8a8a; the only colour comes from the content (emoji, the orange-red Raycast mark #ff6363, the green
"Saved" #1f4a2c, the selection glow from each emoji). Type: the product's own UI sans in the demo, a small mono in
caps for the outro. Surface: 4K, real material lighting on the backdrop, glass with blur and edge light; nothing flat.

## Sound
Minimal electronic drone with synth pulses at about 92 BPM (C major), sections at 9.5 s and 33 s, -14.3 dBFS.
14 SFX hits, one per UI event (see the techniques row). The mix puts SFX in front of the music: the sound is the
UI's feel, not a bed.

## Don't copy
Raycast's silk, its glass launcher, its emoji carousel and voice pill, the "NEW ___" outro list. Take a material
backdrop with moving light, a macro camera that starts inside the product, real flows at real speed, one match cut
that hands one feature to the next, a sound on every UI event, and a quiet type outro that lists what's new.
