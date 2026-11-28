---
videomd: 1
part: timeline
shots: 12
tokens: 752
---

# Timeline

One shot per line: `#<n> start-end (s) | key value | …`. A key ending in `~` is the tools' inference; keys without it are visible on screen or measured directly.
`story` job in the story and the point · `seen` what is on screen · `act` acting (emotion, strength, face) · `camera` camera move · `overlay` overlays · `made~` how it was made (inferred) · `material~` where the material came from (inferred) · `remake` remake route · `flag` needs a second look
Full detail for a shot is in `video/shots/<n>.md` (e.g. `video/shots/07.md`).

```videomd-timeline
#01 0.0-3.8 | camera smooth move | made~ code / template render 48% · runner-up 3D render 43% | material~ rendered by the creator | remake code render · Part 1 | flag low confidence
#02 3.8-5.6 | camera smooth move | transition zoom 0.6s | overlay subtitle, text, title, styled text | made~ still image + pan/zoom 71% · runner-up AI-generated video 16% | material~ rendered by the creator | remake local ffmpeg move
#03 5.6-6.1 | camera smooth move | made~ code / template render 72% · runner-up 3D render 19% | material~ rendered by the creator | remake code render · Part 2
#04 6.1-6.6 | camera static | transition jump cut | made~ code / template render 50% · runner-up 3D render 31% | material~ rendered by the creator | remake code render · Part 2 | flag low confidence
#05 6.6-7.5 | camera static | transition jump cut | made~ code / template render 77% · runner-up 3D render 15% | material~ rendered by the creator | remake code render · Part 2
#06 7.5-8.0 | camera whole-frame zoom / pan | transition jump cut | overlay subtitle, text | made~ still image + pan/zoom 78% · runner-up AI-generated video 12% | material~ rendered by the creator | remake local ffmpeg move
#07 8.0-8.4 | camera whole-frame zoom / pan | transition jump cut | overlay subtitle | made~ still image + pan/zoom 78% · runner-up AI-generated video 12% | material~ rendered by the creator | remake local ffmpeg move
#08 8.4-8.9 | camera whole-frame zoom / pan | transition jump cut | overlay subtitle, text, styled text | made~ still image + pan/zoom 82% · runner-up AI-generated video 10% | material~ rendered by the creator | remake local ffmpeg move
#09 8.9-9.4 | camera smooth move | transition jump cut | made~ code / template render 73% · runner-up 3D render 18% | material~ rendered by the creator | remake code render · Part 3
#10 9.4-11.2 | camera smooth move | overlay subtitle, text | made~ 3D render 45% · runner-up live action 19% | material~ rendered by the creator | remake AI generation / 3D render · G1 | flag low confidence
#11 11.2-13.1 | camera smooth move | made~ code / template render 60% · runner-up 3D render 22% | material~ rendered by the creator | remake code render · Part 4
#12 13.1-15.0 | camera static | transition fade through 0.5s | made~ code / template render 82% · runner-up AI-generated video 5% | material~ rendered by the creator | remake code render · Part 4
```
