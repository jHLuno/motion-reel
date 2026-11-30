---
id: hooklab-ad
kind: prompt
title: Beat-synced product ad, the most complete published build prompt for a code-rendered launch (@twoclipping)
genre: brand-launch
tags: [prompt, launch, beat-grid, banned-list, real-footage, match-cut, motion-blur, peak-aligned-sfx]
source: https://x.com/twoclipping (Hooklab ad thread, Opus 5.5 wave)
---

# Hooklab ad prompt: structure to copy

Sections, in tags; fill them for your product:
- **<inputs>** ask the human for: product name and one-line promise; 3-5 UI moments; ONE accent colour; 10-20 owned
  clips; a royalty-free song with a clear drop.
- **<direction>** "High-end minimal. One idea per shot, lots of empty space, one accent color, one clean sans with
  tight tracking. Masked type reveals, match cuts, one smooth camera language. Real footage only, never placeholder
  cards. No full stops in on-screen text." **Banned:** shockwave rings, particle bursts, RGB split, camera shake,
  lens flares, neon glows, grid floors, flashing backgrounds, bouncy easing.
- **<structure>** 10 bars at 120 BPM, 2 s each, **one move per bar**: hook word by word on beats -> a hook word
  morphs into the product UI, cursor types and clicks -> the drop: a circle opens out of the button into a dark scene
  -> clip wall with a scan line picking 3 winners -> key output as big type -> 3D carousel with floor reflection and
  a motion-blurred whip to a hero clip -> phone and panel flip into results -> stats on push cuts -> 3-word ticker
  -> logo -> out.
- **<build>** one HTML page; every style computed in `seek(t)`; footage as JPEG sequences awaited per frame; beat
  grid calibrated to the real kicks, every cut on a downbeat, every UI hit on a beat; 3 sub-frames blended for blur;
  **each SFX placed so its measured peak lands on the event**; SFX under the music; -14 LUFS; probe 20+ frames first.
- **<gotchas>** never opacity/filter on a `preserve-3d` element (fade the wrapper); measure element positions at
  runtime for match cuts; commercial-licence audio only.
- **<start>** ask for the inputs, then show the storyboard with every timing on the beat grid before any code.

In motion-reel terms: `launch.md` demo-led, style `dark-keynote` or `liquid-glass continuous`, `fx.md` flood/iris,
`footage.js`, `synth.mjs --pack`.
