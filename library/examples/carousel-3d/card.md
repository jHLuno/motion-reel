---
id: carousel-3d
kind: example
title: Eight app cards on a real 3D ring (GL.carousel demo)
genre: product-launch
tags: [3d, webgl, three, carousel, cards, real-ui, dof, fog, floor-reflection, light-sweep, dark-keynote]
format: 16x9 1920x1080 60fps
length: 6.0
bpm: 120
shots: 1
mean_shot: 6.0
made_against: none (engine demo; not run through the critique loop, silent)
---

# Carousel 3D (made with GL.carousel)

Eight cards with real content (revenue chart, music player, calendar, chat, weather, tasks, code, photo) on a ring
in the studio. The ring steps one card per beat pair on a heavy spring with a slow drift, the camera pushes in from
slightly above, focus follows the front card, a light sweep crosses on the last step, the line lands under the hero.
Files: `scene.js`, `video.js`, `index.html` (loads `lib/vendor/three.js` + `lib/gl.js`), `sheet.jpg`.
Render: copy `engine/` into a folder, add these three files, `node render.mjs --video`.

## Showpieces to borrow from scene.js
| Craft | What it shows | How |
|---|---|---|
| Real UI on cards | every face is a small, believable screen, sharp at 2x | `CARDS[i](g, w, h, u)`, `px: 900` |
| Steps on the beat | one card per step, heavy spring, constant drift landing at 0 | `M.track(t, keys) - 0.006 * (t - T.end)` |
| Far side hidden | fog in the backdrop's mid tone swallows the backs of far cards | `S.scene.fog = new THREE.Fog('#141418', 4.4, 6.6)` |
| Focus on the hero | DOF follows whichever card is in front | `S.focus(S.project(RING.cards[RING.front(angle)].card).depth, 0.05)` |

## Weak spots (honest)
- Silent; no sound pass. One shot only: in a film it is a 3-6 s moment, not a scene.
