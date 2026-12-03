---
name: motion-reel-skill
description: "The user's own motion-design skill motion-reel; its only durable copy is ~/.agents/skills/motion-reel, edit it there"
metadata:
  node_type: memory
  type: project
  originSessionId: af7cc340-2357-4db5-a8c1-5c8b4fb20f71
  modified: 2026-11-28T09:30:47.345Z
---

`motion-reel` is the user's own skill (built 2026-11-28): code-rendered motion videos, own zero-dependency seek(t) engine (Chrome over CDP + ffmpeg, sub-frame motion blur), synth.mjs score, beats.mjs, qc.mjs, gates brief -> reference -> spec -> stills -> motion -> sound -> critique -> ship. It does NOT use HyperFrames.

**Why:** the first copy lived in a session scratch folder that is deleted with the session; the installed copy in `~/.agents/skills/motion-reel` (linked into Claude Code, Hermes, Antigravity; Codex reads it directly) is the one that survives.

**How to apply:** make further changes in `~/.agents/skills/motion-reel` directly; it is a git repo pushed to the private GitHub repo jHLuno/motion-reel (the user also uses it on a Windows PC), so commit and push after changes when the user asks. Reference videos are analysed with the `rea-video` skill/CLI (key file `~/.config/rea-video/.env`, OpenRouter gemini-3.8-flash with qwen omni fallback; never open the file). It has a reference library (`library/`, `scripts/library.mjs` find/add/side/index): reference cards + example films with scene.js; gate 2 must pull the bar from it and write TECHNIQUES.md, critique compares side by side every round. Library as of 2026-11-28: 9 references (showreel, ui-film, 7 brand-launch: TypingMind, Pocketsflow/achxvi, MakerMap, Raycast, Linear, Zelios LangEase, What a Story Infinity) + 2 example films. Studio refs were broken down with the OpenRouter VLM at the user's request; the user wants the library grown continually. `scripts/critique-check.mjs` gates "done" (DONE only when every line 8+ and within 1 of the bar). Open work: transition helpers (burn/wipe/morph across cuts), better synth sound. The user declined an A/B test for now (2026-11-28). See [[global-skills-layout]].

**Direction (2026-11-30):** nothing gets removed from the library; every weak effect (aurora, carousel, freeze, demo end card, Blender objects) stays and is improved in place. Goal: the skill alone carries a senior motion designer's know-how, so any motion the user asks for is already a documented, working recipe in the library.

**State 2026-11-30 (pushed, commit 8c41d81):** all 18 points of refs/research-2026-11-30/PLAN.md are in except grain-at-encode. Weak effects reworked: aurora (curtain/breath/fields + lightLeak), FX.freezeFrame, GL.carousel (real 3D), fx-demo end card, Blender primitives phone --screen / icon --glyph / card / box. Examples now: fx-demo, gl-demo, carousel-3d, hand-off-uimorph, seven-pulls. Previews in motion-king/review/2026-11-30-fx-fixes.
