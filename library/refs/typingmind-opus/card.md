---
id: typingmind-opus
kind: reference
title: TypingMind launch film: typed prompt to feature run to "pay once" lockup, dark navy, real UI
genre: brand-launch
tags: [product-promo, code-made, opus, saas, dark-navy, real-screenshots, typing-hook, two-tone-headline, beat-cuts, tilted-screenshot-wall, blur-transition, end-lockup]
format: 16x9 1920x1080 60fps
length: 15.06
bpm: 129
shots: 12
mean_shot: 1.26
bar: {hook: 7, idea: 8, reference: 8, composition: 8, type: 8, motion: 8, rhythm: 8, transitions: 7, sound: 6, finish: 8}
source: https://x.com/tdinh_me/status/2103703135902740699
views: 199K
---

# TypingMind launch film (@tdinh_me)

Opus 5.5, under 30 minutes, replacing a $1,000+ agency video. No prompt was shared; the author says Claude gathered
the brand assets itself with no direction. Breakdown: `rhythm.md`, `timeline.md`, `sound.md`, `packaging.md`
(rea-video, no VLM). Contact sheet at 2 fps: `sheet.jpg`. Tool corrections: shots 2 and 6-8 are flagged "still
image + pan/zoom" but are code-drawn layouts with real app screenshots; shot 10 ("3D render") is a 2D wall of
screenshots on a tilted plane. Shot 1 hides three states (typing, pull-back to the app, app with model logos).

## Numbers
12 shots, mean 1.26 s, 44 cuts/min, 129 BPM (beat 0.465 s). Shot lengths in beats:
`8 | 4 | 1 1 2 | 1 1 1 1 | 4 | 4 | 4` (3.75 1.88 | 0.47 0.47 0.93 | 0.48 0.47 0.47 0.47 | 1.87 | 1.88 | 1.93 s).
Long product opener, a 4-beat multi-model chat, then the lift: seven one-beat feature cuts (5.6-9.4 s) on one
fixed layout, released into three 4-beat holds (tilted wall, pricing, lockup).
Transitions: zoom pull-back inside shot 1, blur through dark (3.5 s, 11.0 s), hard cuts on the beat through the
feature run, fade through 0.5 s into the end card.

## Techniques
| Technique | When | How to build it in this engine |
|---|---|---|
| Hook is the product's own chat input typing "Write a launch tagline for TypingMind" | 0-1.7 s | draw the real input bar; text = `str.slice(0, n)` with n from `M.step(t, 14)`; caret blinks on `M.step(t, 2)`; Send button pulses on the last char |
| Pull-back from the input to the whole app window, tilted, model logos (OpenAI, Claude, Gemini, Grok...) popping in the corners | 1.8-3.5 s | camera scale `M.to(.., 'heavy')` from 2.4 to 1; window gets a slight shear (`ctx.transform(1, 0.04, -0.06, 1, ..)`); logos on `playful` springs, `M.stagger` 0.06, idle drift from `M.noise` |
| Blur through dark between chapters | 3.5 s, 11.0 s | outgoing layer drawn with `ctx.filter = blur(Npx)` and alpha falling, N a spring 0 -> 24; incoming starts blurred and sharpens; it is a static frame blur, not motion blur |
| Eyebrow + two-tone headline: tracked small caps label, white line, then the blue line one beat later | every feature shot | eyebrow 13 px tracked +0.12em muted blue; line 1 slides up from a baseline mask on `snappy`; line 2 in accent blue at `G.at(n + 1)`; text never overshoots |
| Left copy / right real UI card on one fixed grid | 5.6-9.4 s | `L.safe` columns: copy at 0.08 W, card at 0.55-0.95 W; real screenshots drawn in preload to offscreen canvases with 12 px radius, 1 px inner border and a soft shadow |
| One-beat feature run with match-cut layout (Agents, Plugins, Code, Commands) | 7.5-9.4 s | hard cut at `G.at(n)` each beat; only word and card change, positions identical so it reads as one sliding deck; card enters with y 24 -> 0 + blur 6 -> 0 inside the beat |
| Wall of screenshots on a tilted plane, headline over it, slow drift | 9.4-11.2 s | grid of 4x5 screenshot tiles under one affine "iso" transform (`ctx.setTransform(1, -0.35, 0.9, 0.5, ..)`); plane translates on `heavy`; far tiles pre-blurred and darkened for depth; headline outside the transform |
| Stacked claim that dims as it builds: "No subscription." -> "Pay once." -> "Use forever." | 11.2-13.1 s | each line in on its beat; earlier lines `M.mixColor(white, '#8a93b0', p)`; last line in accent blue and 1.15x size; laurel badges + "Trusted by 20,641+" stagger in under it |
| End lockup: app icon with an expanding ring pulse, wordmark slides out from behind it, URL pill | 13.1-15 s | ring radius `M.to(.., 'heavy')` with alpha falling; icon scale 0.8 -> 1 `base`; wordmark clipped to a rect whose x is a spring from the icon edge; URL pill last, 2 beats later |
| One background for the whole film: navy radial vignette with a faint top light | every frame | radial gradient #12264b centre -> #020814 corners, drawn once in preload; grain tile at alpha 0.03 so the dark never bands |

## Look
Palette: navy bg #0a1938 (centre up to #12264b, corners #020814), UI panels #181c20, accent blue #3b82f6
(text) and #2563eb (buttons), white #f5f7ff headlines, muted grey-blue #8a93b0 for dimmed lines and eyebrows.
Type: one bold SF-style grotesk at display size, tight tracking, sentence case; eyebrows small caps tracked out.
Surface: real dark-theme screenshots with soft shadows floating over the navy; no flat fills, no gradients on UI.

## Sound
129 BPM bed in A minor, music on 0-13 s, one section change at 4.0 s (into the feature run). No SFX found by
rea-video; the cuts follow the beat grid by length (1/2/4/8 beats) even though only 36% register on detected
beats. Weakest line of the film: nothing marks the typing, the logo pops or the stamp-like claims.

## Don't copy
Its navy-and-blue palette, the "white line + blue line" headline device, the feature names, the AI-model logo
ring, the laurel badges, the tilted screenshot wall as an end-of-film beat by default. Take the beat-length
shot plan (8 | 4 | 1 1 2 | 1 1 1 1 | 4 4 4), a hook inside the product's own input, one fixed grid for a fast
feature run, and real screenshots over drawn mockups.
