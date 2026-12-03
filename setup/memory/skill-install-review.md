---
name: skill-install-review
description: "When the user sends a skills repo link to install, list every skill in it and ask keep/skip per skill before installing"
metadata:
  node_type: memory
  type: feedback
  originSessionId: 5305e216-bdd3-462b-80fc-45cbdb1baf34
  modified: 2026-11-22T06:17:54.588Z
---

When the user sends a link to a skills repo/package to install, first enumerate every skill in it (`npx skills add <repo> --list`), describe each briefly, and ask which to keep. Install only the chosen ones (`--skill`).

**Why:** the user said not every skill in a pack is needed; on 2026-11-22 they wiped all skills to rebuild a clean global set.

**How to apply:** install globally into the shared `~/.agents/skills` folder with symlinks to each agent they use (see [[global-skills-layout]]); never bulk-install a whole pack with `--all`.
