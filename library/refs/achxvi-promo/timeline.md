---
videomd: 1
part: timeline
shots: 6
tokens: 459
---

# Timeline

One shot per line: `#<n> start-end (s) | key value | …`. A key ending in `~` is the tools' inference; keys without it are visible on screen or measured directly.
`story` job in the story and the point · `seen` what is on screen · `act` acting (emotion, strength, face) · `camera` camera move · `overlay` overlays · `made~` how it was made (inferred) · `material~` where the material came from (inferred) · `remake` remake route · `flag` needs a second look
Full detail for a shot is in `video/shots/<n>.md` (e.g. `video/shots/07.md`).

```videomd-timeline
#01 0.0-2.3 | camera smooth move | made~ code / template render 75% · runner-up screen recording / screenshot 23% | material~ rendered by the creator | remake code render · Part 1
#02 2.3-4.5 | camera smooth move | transition blur 0.8s | made~ code / template render 77% · runner-up screen recording / screenshot 9% | material~ rendered by the creator; real or not, to… | remake code render · Part 1
#03 4.5-7.1 | camera static | transition zoom 0.2s | made~ code / template render 66% · runner-up screen recording / screenshot 26% | material~ mixed (includes real material): screen r… | remake code render · Part 1
#04 7.1-11.1 | camera static | transition zoom | made~ code / template render 71% · runner-up screen recording / screenshot 18% | material~ rendered by the creator | remake code render · Part 1
#05 11.1-13.5 | camera static | transition wipe 0.8s | made~ code / template render 75% · runner-up screen recording / screenshot 22% | material~ rendered by the creator | remake code render · Part 1
#06 13.5-15.0 | camera static | transition fade through 0.4s | made~ code / template render 74% · runner-up screen recording / screenshot 22% | material~ rendered by the creator | remake code render · Part 1
```
