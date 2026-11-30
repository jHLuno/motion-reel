# Director notes: how a note becomes an edit

Users give notes like a director, often one by one with a screenshot. Number them, confirm briefly, change nothing
until they say "go" / "that's all", then apply all in one pass, re-render the changed range, show stills of each
change. A note that implies a rule ("bigger subtitles") applies everywhere, not only at the screenshot.

| Note | Edit |
|---|---|
| "hard cut here" | shot boundary at that `T`, no transition; move it to the nearest downbeat |
| "hold it longer" / "+N beats" | extend the shot by N x beat; shift later `T` entries (they are named, so it is one edit) |
| "slow the zoom to 0.7x" | multiply the camera move's speed (push %/s) by 0.7, keep its start |
| "push in on X" | camera track to X's box, push 4-8 % over the shot, `base` spring |
| "whip to the next" | 2-4 frame whip with motion blur 8-12, cut under the smear |
| "punchier" | shorter springs (`snappy`), stagger 30-45 ms, a hit on the landing, hold after |
| "calmer" / "more premium" | `heavy` springs, fewer moves per bar, longer holds, less accent colour |
| "too busy" | one focal point per beat: remove or delay the second moving thing |
| "bigger text" | +15-25 % size via `L.fit` limits; check the 1:1 thumbnail |
| "match the music" | re-cut on `G.at()`/`G.bar()`; check `qc.mjs` sound targets |
| "doesn't look like the brand" | re-sample colours/fonts from the real site; edit `style_guide.md`, not scene.js |

Keep a `NOTES.md` in the film folder: every note, the edit made, the version it shipped in.
