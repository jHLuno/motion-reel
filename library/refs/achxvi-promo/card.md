---
id: achxvi-promo
kind: reference
title: Pocketsflow promo: halftone mascot, colour-block chapters, live checkout bento, "Handled." stamp
genre: brand-launch
tags: [product-promo, code-made, opus, halftone-mascot, colour-blocks, kinetic-type, serif-italic-accent, hud, bento-dashboard, rolling-numbers, whip, stamp]
format: 16x9 1920x1080 60fps
length: 15.06
bpm: 83
shots: 6
mean_shot: 2.51
bar: {hook: 8, idea: 9, reference: 9, composition: 9, type: 9, motion: 8, rhythm: 7, transitions: 8, sound: 7, finish: 9}
source: https://x.com/achxvi/status/2103918792845963545
views: 1.1M
---

# Pocketsflow promo (@achxvi)

Opus 5.5, 15 minutes, 1.1M views. Product: Pocketsflow, payment infrastructure for creators. No prompt shared.
Breakdown: `rhythm.md`, `timeline.md`, `sound.md`, `packaging.md` (rea-video, no VLM). Contact sheet at 2 fps:
`sheet.jpg`. Tool corrections: the 6 "shots" are the colour-block chapters; inside each, type and UI change on
almost every half second. The mascot is a 3D character image rendered as a halftone; whether its poses (wink,
head turn) are separate images could not be told from the sheet.

## Numbers
6 chapters, mean 2.51 s, 20 hard cuts/min but a visible change every 0.3-0.5 s inside each chapter.
Chapter lengths `2.3 | 2.2 | 2.6 | 4.0 | 2.4 | 1.6`: hook (white), products (blue), store (white),
handle (bento + Apple Pay whip, the longest), slogan (black), lockup (white).
Transitions: hard colour-block cuts, a whip on giant "Apple Pay" type with heavy motion blur (~7.0 s), a stamp
slam ("Handled.", ~10.5 s), letters dropping into the wordmark at the end.
The lift is chapter 4 (7.1-11.1 s): every half second a new bento cell fills and the totals roll.

## Techniques
| Technique | When | How to build it in this engine |
|---|---|---|
| Persistent mono HUD: chapter slug top-left ("// 01 — hook"), brand + running timecode top-right | every frame | drawn outside the camera; 11 px mono, 40% alpha; timecode from `t`; slug from the current `T` chapter |
| Halftone 3D mascot as the narrator: whispers "pss", winks, peeks behind the logo | 0-2.3, 2.3-4.5, 11-15 s | preload: draw the PNG to an offscreen canvas, sample luminance on a 6 px grid, redraw as dots sized by darkness; per frame only transform it; idle bob `M.noise(t * 0.8) * 4px`; poses swap on beats |
| Sentence built word by word, the payoff word in blue italic serif with a hand-drawn mark ("to sell?", "in minutes.", "You create.") | 0.8-2.1, 5-6.6, 11.5-13 s | each word at its own `T`; slide up from a baseline mask, `snappy`, `M.stagger` 0.04 per letter; serif word scales 1.15 -> 1 on `heavy`; the mark is a stroke whose dash offset is a spring |
| Colour-block chapters: white -> blue -> white -> black -> white | each chapter | one full-frame fill per chapter, hard switch on the cut; the mascot and type invert to stay readable |
| Product cards fly in tilted and settle in a row (Courses $149, Ebooks $29, Apps $4.99/mo) | 2.6-4.2 s | each card x/y/rotation on `playful`, `M.stagger` 0.25; rotation -12° -> 0; the pixel-art 3D icons drawn as images inside the card |
| Phone rises into frame with the generated store inside it | 4.5-6.6 s | phone frame drawn as a rounded rect + notch; y on `heavy` from below the frame; store UI clipped inside and scrolling on its own `base` spring |
| "Apple Pay" whip: giant black band with type smeared across the frame | ~7.0 s | 2-4 frame x move on the band; `VIDEO.motionBlur` 10-12 for that range; the cut lands under the smear |
| Live bento: checkout, mascot, subscription, upsells, taxes, payouts filling one by one with numbers that agree | 7.1-10.9 s | 3x2 grid from `L.safe`; each cell in on a beat; rolling digits ($0 -> $9 /month, total $149.00 -> $164.20 -> $201.60, payouts $3,130.56 -> $12,357.16); checkboxes tick on `snappy`; bars grow with `M.stagger` 0.05 |
| "Handled." stamp slams over the bento | ~10.5 s | blue circle outline + italic serif word; scale 1.4 -> 1 and rotation -8° -> -4° on `snappy`, one-frame flash; the Pay button turns to "Paid" under it |
| End wordmark: serif letters drop in with bounce, mascot pops up behind, tagline + CTA pill | 13.5-15 s | letters y on `playful` with `M.stagger` 0.04; mascot y from behind the wordmark (clip under the baseline); CTA last, wink on the final beat |

## Look
Palette: white #ffffff (UI panels #fafafa), electric blue #2563eb, near-black #0a0a0a, grey #8a8a8a for mono
labels. Type: a clean grotesk (Inter/Geist-like, medium) for sentences, an italic display serif in blue for one
accent word per line, a mono for HUD, labels ("// checkout") and money. Surface: flat colour blocks carried by
texture from the halftone mascot and 3D pixel-art product icons; UI cards with 1 px borders, no shadows.

## Sound
Unverified: rea-video measured an 83 BPM bed only on 9.5-14.5 s and "voice" on 76% of the film (may be a
narrator or may be mis-separated music); listen before relying on it. 8 SFX hits (pops and dings at 0.1, 1.2,
2.8, 3.2, 4.3, 6.5, 9.0, 10.7 s) land on picture events: the "pss" bubble, card arrivals, cells filling.
No cut lands on a measured beat: the edit follows the copy, not the music.

## Don't copy
The mascot, the halftone-boy look, the "// 01 — hook" HUD wording, blue + italic serif + mono pairing, the
"Handled." stamp, its copy and its numbers. Take a recurring character that reacts, sentences that build word by
word with one accent word, colour-block chapters, and a dashboard whose numbers stay consistent as they roll.
