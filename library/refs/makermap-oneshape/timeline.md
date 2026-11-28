---
videomd: 1
part: timeline
shots: 5
tokens: 382
---

# Timeline

One shot per line: `#<n> start-end (s) | key value | …`. A key ending in `~` is the tools' inference; keys without it are visible on screen or measured directly.
`story` job in the story and the point · `seen` what is on screen · `act` acting (emotion, strength, face) · `camera` camera move · `overlay` overlays · `made~` how it was made (inferred) · `material~` where the material came from (inferred) · `remake` remake route · `flag` needs a second look
Full detail for a shot is in `video/shots/<n>.md` (e.g. `video/shots/07.md`).

```videomd-timeline
#01 0.0-2.0 | camera static | made~ code / template render 77% · runner-up 3D render 13% | material~ rendered by the creator | remake code render · Part 1
#02 2.0-10.1 | camera handheld shake | transition dissolve 0.1s | made~ code / template render 69% · runner-up AI-generated video 11% | material~ rendered by the creator | remake code render · Part 1
#03 10.1-12.3 | camera smooth move | transition fade through 0.8s | made~ code / template render 78% · runner-up 3D render 10% | material~ rendered by the creator | remake code render · Part 1
#04 12.3-18.5 | camera static | transition dissolve 0.1s | made~ code / template render 82% · runner-up 3D render 9% | material~ rendered by the creator | remake code render · Part 1
#05 18.5-20.0 | camera static | transition dissolve 0.3s | made~ code / template render 76% · runner-up 3D render 13% | material~ rendered by the creator | remake code render · Part 1
```
