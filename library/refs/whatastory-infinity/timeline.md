---
videomd: 1
part: timeline
shots: 4
tokens: 510
---

# Timeline

One shot per line: `#<n> start-end (s) | key value | …`. A key ending in `~` is the tools' inference; keys without it are visible on screen or measured directly.
`story` job in the story and the point · `seen` what is on screen · `act` acting (emotion, strength, face) · `camera` camera move · `overlay` overlays · `made~` how it was made (inferred) · `material~` where the material came from (inferred) · `remake` remake route · `flag` needs a second look
Full detail for a shot is in `video/shots/<n>.md` (e.g. `video/shots/07.md`).

```videomd-timeline
#01 0.0-3.1 | story grab attention, Highlight the frustration of jug… | seen Motion graphics promo begins on a clean light-blue canvas wi… | camera smooth move | overlay static sticker | made~ code / template render 88% · runner-up 3D render 17% | material~ mixed (includes real material): logo / b… | remake code render · Part 1
#02 3.1-5.2 | story turn, Transition from problem to the streamlined… | seen Over-the-shoulder medium shot of a man at an office desk wor… | camera smooth move | transition wipe 0.4s | overlay subtitle | made~ live action 91% · runner-up code / template render 5% | material~ the user's real material: live footage; … | remake reshoot · S1 | flag disputed
#03 5.2-15.4 | story show evidence, Showcase Infinity's diverse views… | seen Motion graphics SaaS product showcase presenting a project m… | camera handheld shake | transition wipe 0.4s | made~ code / template render 97% · runner-up screen recording / screenshot 3% | material~ mixed (includes real material): UI scree… | remake code render · Part 2
#04 15.4-19.0 | story call to action, Call to action to get lifetime m… | seen Motion graphics promo showing the Infinity logo, website URL… | camera static | transition whip pan 0.4s | overlay static sticker | made~ code / template render 95% · runner-up screen recording / screenshot 4% | material~ mixed (includes real material): logo / b… | remake code render · Part 2
```
