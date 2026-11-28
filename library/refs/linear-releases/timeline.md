---
videomd: 1
part: timeline
shots: 7
tokens: 729
---

# Timeline

One shot per line: `#<n> start-end (s) | key value | …`. A key ending in `~` is the tools' inference; keys without it are visible on screen or measured directly.
`story` job in the story and the point · `seen` what is on screen · `act` acting (emotion, strength, face) · `camera` camera move · `overlay` overlays · `made~` how it was made (inferred) · `material~` where the material came from (inferred) · `remake` remake route · `flag` needs a second look
Full detail for a shot is in `video/shots/<n>.md` (e.g. `video/shots/07.md`).

```videomd-timeline
#01 0.0-4.7 | story grab attention, Macro 3D view of converging bran… | seen A dark-background 3D data-visualization scene showing a netw… | camera whole-frame zoom / pan | overlay subtitle, graphic | made~ still image + pan/zoom 84% · runner-up AI-generated video 9% | material~ rendered by the creator | remake local ffmpeg move
#02 4.7-9.1 | story add information, Zoom-out revealing full release… | seen A dark, near-black field containing a software-release depen… | camera whole-frame zoom / pan | overlay text, subtitle, title, styled text | made~ still image + pan/zoom 76% · runner-up screen recording / screenshot 12% | material~ rendered by the creator | remake local ffmpeg move
#03 9.1-11.3 | story deliver the conclusion, Feature title card displ… | seen A minimalist dark motion-graphics chapter card. It opens on … | camera static | made~ code / template render 94% · runner-up screen recording / screenshot 4% | material~ rendered by the creator | remake code render · Part 1
#04 11.3-15.6 | story show evidence, Multi-board isometric stack showc… | seen A dark-field data-visualization scene showing a sequence of … | camera smooth move | transition fade through 1.3s | made~ code / template render 99% · runner-up 3D render 5% | material~ rendered by the creator | remake code render · Part 1
#05 15.6-21.7 | story show evidence, Multi-board isometric stack showc… | seen A dark-mode data visualization of a software continuous-rele… | camera whole-frame zoom / pan | overlay subtitle | made~ still image + pan/zoom 84% · runner-up AI-generated video 9% | material~ rendered by the creator | remake local ffmpeg move
#06 21.7-26.4 | story call to action, Typewriter terminal prompt annou… | seen A minimalist motion-graphics title card on a pure black back… | camera static | transition blur 0.4s | made~ code / template render 99% · runner-up 2D animation 4% | material~ rendered by the creator | remake code render · Part 2
#07 26.4-30.0 | story set the mood, Minimalist brand logo reveal. | seen A brand intro card for 'Linear'. On a pure-black background,… | camera static | transition fade through 0.3s | made~ code / template render 99% · runner-up 2D animation 4% | material~ mixed (includes real material): logo / b… | remake code render · Part 2
```
