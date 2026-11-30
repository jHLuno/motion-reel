---
id: liquid-glass-launch
kind: prompt
title: Liquid-glass continuous launch, nothing fades, blurs or cuts (@twoclipping)
genre: brand-launch
tags: [prompt, launch, continuous, liquid-glass, flood, iris, goo, variable-font, pop-scan]
source: https://x.com/twoclipping/status/2103835273813496100
---

# Liquid-glass continuous launch: structure to copy

- Rule: "Every scene is made out of the previous one: nothing fades, blurs or cuts." Banned: crossfades, blur-ins,
  3D flips, particles, glows, holds over 1 s.
- 54 beats keynote-style; transitions by flood-and-contract (overscale past the frame corners, ~0.3 s), a 6-blade
  iris, goo (blur + alpha threshold + sharp source), a variable-font wordmark squeeze (wdth and scale together so the
  letters stay touching).
- Glass: each glass element refracts a clone of the scene behind it through a rounded-rect distance field with three
  slightly different displacement scales (chromatic edges) and a rim light. Never `backdrop-filter:url()` in Chromium.
- Footage all-intra, awaited per frame.
- QC: one still per beat, then a scan for single-frame pops (frame-difference spikes 3x their neighbours).
- Sound: downloaded SFX, "never synthesized", each placed by its measured peak.

Style: `liquid-glass continuous`; effects in `fx.md`; `qc.mjs` pop scan.
