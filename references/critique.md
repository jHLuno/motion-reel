# Critique: watch your own frames

The habit that separated the films that went viral from the ones posted with "it's a bit mid": the model looked
at what it rendered and fixed it, round after round. The honest numbers behind "one shot" films were often
dozens to 160+ model calls and hours of iteration. Iteration is the method, not a failure.

## The loop

1. `render.mjs --verify` (determinism), then `--video --fps=30` for a draft.
2. `qc.mjs out/<film>.mp4 --expect=<s>` and fix every FAIL first.
3. Read the master contact sheet, then `--sheet=auto` and `--strip` around anything that moves fast.
   With a reference video broken down by rea-video: run the same `rea-video` command as for the reference (with the VLM if it was used there) on `out/<film>.mp4 -o out/check/rea`
   on your render too (add `--no-vlm` and drop `--env-file` to skip the paid model), and compare the two `video/rhythm.md` and `video/sound.md` files: shot count, average shot
   length, key frames per second, where the lift is, how many SFX land on picture events. Run with `--no-vlm` its
   rhythm.md lists fewer cuts (morphs between same-coloured states don't register) and no change curve: compare
   key-frame counts and mean motion (`qc.mjs` prints it) instead. A film far sparser than
   its reference reads as slow and cheap even when every frame is clean.
4. From the first full render on, the scores come from an **independent jury** (`jury.md`): a fresh subagent that did
   not build the film. Before that, score each line of the rubric 1-10 yourself, honestly. A score is a claim about pixels you saw; quote what you saw.
5. Write the 3 worst problems, each as: where (time / shot), what is wrong, the fix. Fix only those three.
6. Re-render and re-score. Stop at 8+ everywhere, or after 5 rounds; then report the remaining scores to the user
   rather than calling the film finished. Fixes in a round should be the cheapest that move the score: re-render
   only the changed range (`--range`) while iterating; the full render is for the round's QC.

## The bar

The film is scored next to the bar from `TECHNIQUES.md` (a library reference with its own `bar` scores). Each
round, `library.mjs side <your master sheet> <bar id>` puts the two contact sheets side by side; read it before
scoring. A line can't score higher than the bar's unless you can name what in your frames beats it. Done means
every line 8+ and none more than 1 below the bar.

## CRITIQUE.md header

The first line names the bar and its scores, exactly in this shape (critique-check.mjs reads it):
`# Critique: <film>   (bar: <library id>: hook 8 · idea 8 · reference 9 · composition 9 · type 9 · motion 9 · rhythm 9 · transitions 9 · sound 7 · finish 9)`
Each round is a `## Round N` heading with one `Scores:` line in the same order.

## Rubric

| # | Line | 10 looks like | Typical 5 |
|---|---|---|---|
| 1 | **Hook** | frame 0 already intriguing; the idea lands by 1.5 s | a fade from black, a logo first |
| 2 | **Idea** | checks out against the logline; could only belong to this product | a generic template with the name swapped in |
| 3 | **Reference fidelity** | palette, type and texture match style_guide.md exactly | drifted to default gradients and system fonts |
| 4 | **Composition** | every frame has one focal point, aligned to the safe grid, balanced in every format | centred everything, empty corners, text near edges |
| 5 | **Type** | readable at thumbnail size, good hierarchy, tight tracking at size, no widows | thin text on busy bg, 3 sizes fighting |
| 6 | **Motion quality** | springs with mass, overlap, anticipation, no kinks (seen in strips) | linear tweens, everything moving at once |
| 7 | **Rhythm** | cuts and hits on the beat, a lift where the music lifts, holds that breathe | constant pace, cuts off the beat, dead holds |
| 8 | **Transitions** | each one means something; morphs/match cuts | crossfades everywhere |
| 9 | **Sound** | cues on contacts, score fits, -14 LUFS, intro/lift/outro land | silent, or music unrelated to the cuts |
| 10 | **Finish** | no aliasing, no clipped text, no 1-frame glitches, clean end card, loop seam invisible | a stray frame, jaggy diagonals, text overflow in 1:1 |

Check rubric lines 4, 5 and 10 in **every** format: the vertical is not the 16:9 with bars.

## CRITIQUE.md

```markdown
## Round 2  (draft 30 fps, 9x16)
Scores: hook 7 · idea 8 · reference 9 · composition 6 · type 7 · motion 6 · rhythm 8 · transitions 7 · sound 8 · finish 6

Worst 3:
1. 3.2-3.6 s (shot "export"): the toast and the button move together, so neither reads. -> stagger toast 80 ms after the release.
2. 1:1 at 6.0 s: the headline wraps to 3 lines and hits the safe edge. -> L.pick sizes: square 0.8x.
3. 9.4 s: cursor path kinks when the target changes mid-move (strip f560-f572). -> M.track instead of two M.to.

Fixed in round 3: ...
```
