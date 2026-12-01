---
id: style-paper
kind: example
title: "48 hours of one loaf: paper cut-out collage shot as stop-motion on twos"
genre: small-business promo
tags: [paper, cut-out, collage, stop-motion, on-twos, torn-paper, paper-tear-transition, cast-shadow-lift, halftone-photo, hand-set-type, masking-tape, food, bakery, process]
format: 9x16 1080x1920 24fps
length: 14.0
bpm: 90
shots: 6
mean_shot: 2.33
scores: {hook: 7, idea: 8, reference: 8, composition: 7, type: 7, motion: 7, rhythm: 7, transitions: 8, sound: 6, finish: 7}
made_against: seven-pulls
---

# style-paper (made with this skill; style recipe, below the 8+ bar)

A fictional bakery's sourdough from fed starter to cooled loaf in paper collage. Helpers: `engine/lib/styles/paper.js`
(`window.STYLES.paper`). Needs `beats.js` (music window) and `assets/FuturaXB.ttf` from the film folder to run.

## Showpieces to borrow from scene.js (search for these)
| Craft | What it shows | How |
|---|---|---|
| Hour chips | relay object pasted over itself, survives every tear | `chips()`: torn chips with seeded rotation, each landing from lift 1.3 with its own tape |
| Paper tear | chapter transition | `P.tearWipe` with the outgoing shot drawn to a scratch canvas |
| Fold in thirds | a flap flips over a hinge, lift peaks mid-flip, underside shaded | `s2()`: outline clamped to bands, `scale(1, sy)` around the hinge, `M.track` with a stretch key |
| Replacement rise | proofing dough grows in 6 new cut pieces | `s3()`: `'dome' + k` |
| Bake by replacement | news -> kraft -> crust, score opens into an ear flap | `loaf()` |
| Hand-set name | CRUMB letters drop 2 frames apart | `P.cutType` |
| Photocopy photo | generated crumb image as an ink halftone, pinned | `preload` + `P.photocopy` |
