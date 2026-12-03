# motion-king

Workspace for videos made with the `motion-reel` skill (`skill/` links to `~/.agents/skills/motion-reel`).

- `ready-vids/<film-name>/` — one folder per generated video: `<film-name>.mp4`, `<film-name>-sheet.jpg`, and
  `project/` (scene.js, brief, spec, critique; render from inside it). Every new film is made in
  `ready-vids/<film-name>/project/`; after the final render move the MP4 and master sheet up one level.
- `refs/<source>/` — downloaded reference videos and their breakdowns.
- `for-future/` — skills and ideas set aside for later (see its NOTES.md); not installed.
- `assets/veti/` — local media pack (sfx, transitions, backgrounds, music, fonts); never commit. Films are non-commercial, so pack music is used freely; pick with `music.mjs pick`, add with `music.mjs get`.

<!-- claude-reflect: learned rules (saved from the band; edit freely) -->
## Learned rules
- Music tracks for this project may come from any source, since it is non-commercial and licensing is not a constraint.
<!-- end claude-reflect -->
