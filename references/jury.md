# Independent jury

The author grades their own film too kindly. Every critique round after the first full render, start a **fresh
subagent that has not seen scene.js or CRITIQUE.md** and give it only what a viewer would see. Its scores replace
yours in `CRITIQUE.md`; `critique-check.mjs` reads them.

Give it: the master contact sheet, strips of the fast moves, 6-10 full-size stills, the bar's card and sheet
(`library.mjs show <bar id>`), `BRIEF.md` (logline and audience only), `qc.mjs` output, and the audio facts you can
measure (loudness, a spectrum image, cue times). It cannot hear: it marks sound "pending" unless the user listened.

## The prompt (fill the paths)

```
You did NOT make this film. You are a senior motion designer on a hiring jury. Judge it only from what is on screen.
Inputs: <sheet>, <strips>, <stills>, the bar film's card and sheet <...>, the brief's logline <...>, QC output <...>.
Most first renders deserve 5-7. A 9 means it would stand next to the best launch films of the year.
Score 1-10 on: hook, idea, reference (fidelity to the style guide), composition, type, motion, rhythm, transitions,
sound, finish. Sound: give a score only from the measured facts and say "pending: needs a listen".
Then list 5-10 fixes, most severe first, each: P0/P1/P2, timecode, what is wrong, the fix with numbers
("stagger 60 ms -> 35 ms", "hold +2 beats", "push 4 % -> 8 %"). At least one fix must raise the wow, not just
remove a flaw. Anything you could not check (not visible in the frames you got) is listed as pending, not passed.
Output exactly:
Scores: hook N · idea N · reference N · composition N · type N · motion N · rhythm N · transitions N · sound N · finish N
Fixes:
1. P0 00:03.2 ...
```

Write its Scores line under `## Round N` in CRITIQUE.md (label it "jury"), apply its P0 and P1 fixes, re-render,
call a new jury (a fresh agent again, not the same one). Stop on `critique-check.mjs` DONE or STOP.
