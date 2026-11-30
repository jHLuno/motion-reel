# Launch film template

From 3,574 launch films on whatships and the strongest Claude-made launches (research 2026-11-30). Every top
launch post had the same spine: an **enemy line**, "Introducing X: promise", **exactly three features**, **one proof**
(a hard number or a named quote), and **availability + link**. Pure UI films run 29-45 s; story-led films 60-95 s.

Ask at gate 1: **story-led** (characters, a situation, needs footage, voice or generated shots) or **demo-led**
(fully code-rendered). Default for a software product without footage: demo-led, 35 s, 16:9 (4K option for X).

| Beat | Story-led (75 s) | Demo-led (35 s) | Treatment | Sound |
|---|---|---|---|---|
| Hook | 0-4 | 0-2 | the enemy line, or an odd image already moving in frame 0; a giant number or a close-up | one sound in near silence, or a hard downbeat |
| Problem | 4-20 | 2-7 | the pain shown as a mechanism (rows piling up, a notification storm); the problem colour lives only here | scattered, detuned; a pressure bed |
| Turn | ~20 | ~7 | freeze, CRT-off or black | digital silence 0.5-1 s |
| Reveal | 20-28 | 7-11 | "Introducing X": light-sweep reveal, diegetic title (the product's own UI names it) | the most important sound, right after the silence |
| 3 features | 28-58 | 11-27 | one verb each, cause -> effect; cursor auto-zoom, push-in, before/after split; the accent only on what the product does | product sounds as one tuned family; J-cut into each |
| Proof | 58-66 | 27-30 | a number scrambling and locking, or a named quote | a build resolving on one chord |
| CTA | 66-75 | 30-35 | name, availability, URL; hold >= 4 s; the last shot plays through, no freeze | rings out |

Rules:
- **Demonstrate, don't claim.** Each feature beat shows the product doing the thing to real data. "Fast", "powerful",
  "seamless" on screen are a failure; a timer racing, a list emptying, a chart drawing are the film.
- **Real material.** The product's real UI, components, charts, copy, colours (from the site/repo/screenshots).
  Invented UI reads as cheap. If the codebase exists, render its real components in the DOM layer.
- **The showreel lever.** "Show off what this product can do as if it were its showreel" raises ambition.
- Pacing: average shot ~4 s, median ~3.5 s, minimum 1.6 s; one fast block (~20 cuts/min) around a slower reveal;
  the film slows into its climax, never speeds up at the very end.
- Text holds: letters / 15 + 1.5 s after landing; captions >= max(1.8 s, speech + 0.6 s); title cards >= 4 s.
- Colour: launch films are mostly neutral: <= ~25 % saturated pixels (median of the study 17.6 %).
- Sound: at least 2 real silences, 2 J/L-cuts; hits on the reveal, logo, key UI actions and section changes only.

Story-led without generated footage: carry the story with the voice (`voice.md`), real stills or owned footage
(`footage.js`), and type; or ask the user for footage. Generated footage (a paid video model) is optional.
