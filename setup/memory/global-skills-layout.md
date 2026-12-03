---
name: global-skills-layout
description: "User wants one global skills set shared by all their agents; ~/.agents/skills is the single source, agents get symlinks"
metadata:
  node_type: memory
  type: user
  originSessionId: 5305e216-bdd3-462b-80fc-45cbdb1baf34
  modified: 2026-11-22T06:19:00.707Z
---

The user wants every agent (Claude Code, Codex, Hermes, Antigravity, etc.) to use the same global skills. Plan agreed 2026-11-22: skills live once in `~/.agents/skills` (canonical folder of the `npx skills` installer, which Codex also reads directly); other agents get symlinks via `npx skills add <repo> -g -a <agents> --skill <names>`.

Agents chosen: Claude Code, Codex, Hermes, Antigravity, so install with `-a claude-code codex hermes-agent antigravity` (the installer's id for Hermes is `hermes-agent`; plain `hermes` is rejected). Links live in `~/.claude/skills`, `~/.hermes/skills`, `~/.gemini/config/skills`; Codex reads `~/.agents/skills` itself.

`~/.claude/skills/synced` holds the Claude app's built-in skills and is not part of this set; leave it alone. See [[skill-install-review]].
