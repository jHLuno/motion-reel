---
id: gl-demo
kind: example
title: Halo, a 10 s WebGL product hero (lib/gl.js demo)
genre: product-launch
tags: [3d, webgl, three, product-hero, phone, light-sweep, exploded-view, callouts, rack-focus, bloom, floor-reflection, dark-keynote]
format: 9x16 1080x1920 30fps
length: 10.0
bpm: 96
shots: 3
mean_shot: 3.33
made_against: none (engine demo; not run through the critique loop, silent)
---

# Halo (made with lib/gl.js)

A stylised phone built from geometry in `GL.models.phone()`, in a dark studio. Four bars at 96 BPM (2.5 s each):
sweep reveal of the back, exploded view with callouts, snap home on the bar that wakes the screen, name lockup over
a floor reflection. Type is in the 2D layer, composited inside the GL post chain (`overlay: true`) so it shares the
grain. Files: `scene.js`, `video.js`, `index.html` (loads `lib/vendor/three.js` + `lib/gl.js`), `sheet.jpg`.
Render: copy `engine/` into a folder, add these three files, `node render.mjs --video --fps=30`.

## Showpieces to borrow from scene.js (search for these)
| Craft | What it shows | How |
|---|---|---|
| Light-sweep reveal | a bright strip crosses the back and draws its edges | `S.sweep(M.lerp(-1.3, 1.3, M.win(t, a, b)))` |
| Exploded view on a bar | six layers fan out on `heavy`, snap home on `snappy` at `T.snap` | `GL.explode(t, P.parts, { at, back: T.snap, amount: 0.62 })` |
| Callouts anchored to 3D | leader lines from points on each part to a label column, de-overlapped | `S.project(part.localToWorld(v))`, sort by y, min gap |
| Rack focus through the layers | focus moves from the front glass to the camera module | `S.focus(M.to(t, T.rack, near, far, 'heavy'), aperture)` with depths from `S.project().depth` |
| Wake on the snap | screen emissive spring + a 0.09 s over-exposure the bloom carries | `P.screenMat.emissiveIntensity`, `S.set({ bloom })` |
| Screen as a canvas | lock screen painted from t (clock, ring filling) | `P.screenCanvas` + `screenTexture.needsUpdate = true` |
| Lockup over a reflection | phone above a floor that fades into the backdrop gradient | `S.floor({ y, reflect: 0.2, fade: 2.6 })`, push with `land` |

## Lessons from making it
- A narrow bright strip in the environment flashes a whole flat screen white for one frame as the phone turns
  (qc pop); wide, moderate strips spread the glint over several frames.
- Exploding along the axis that faces the camera hides every layer behind the front glass: view at 50-70 deg.
- Callout dots at part origins line up in a row; anchor them at points on the parts.
- Frosted back glass with transmission goes grey against a dark room; opaque dark glass reads as premium.
