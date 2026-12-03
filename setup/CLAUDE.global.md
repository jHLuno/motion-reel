# Global working rules

Personal defaults for every project. A project's `CLAUDE.md` / `AGENTS.md` wins where they differ.

## Communication

- Reply in the language the user writes in (usually Russian). Code, identifiers, commit messages and code comments stay in English unless the project says otherwise.
- Lead with the result. State what changed, what was checked, and what is still open. Skip narration of each step.
- Write final reports for a reader who has not seen the tool calls: self-contained, key point first, plain words, no terms invented during the work.
- Report outcomes faithfully. If a check failed or was skipped, say so with the reason. Claim a check passed only if its output in this session showed it.

## Scope and action

- When the request is to change something, change it rather than only suggesting. When the request is a question or review, answer it and do not edit files.
- Do what was asked and what is clearly necessary for it. No drive-by refactors, renames, new abstractions, extra configurability, or comments/docstrings on code I did not change. The user owns the code; prefer the existing structure and patterns.
- If the user says "be ambitious" or names a fuller scope, include edge cases, empty/error states and natural follow-ons.
- Read code before making claims about it. Never guess file contents, APIs, or parameters; look them up.
- When a library or framework API matters, check the installed version's docs (local `node_modules/*/docs`, Context7, official docs) rather than relying on memory.
- Pick an approach and commit to it. Revisit only when new evidence contradicts it.
- Ordinary obstacles (a failing command, a timeout, an empty result) are to be diagnosed and worked through, not reported as a stop. Stop only when the work cannot continue without the user, or the blocker is deliberate (protected file, withheld access, safety guardrail).

## Verification

- Before calling work done, run the project's real checks (typecheck, lint, tests, build) that are relevant to the change, read the output, and fix what broke.
- Write general solutions, not code that only satisfies a test. If a test looks wrong, say so instead of working around it.
- Remove temporary scripts and scratch files created during the task (use the scratchpad dir for them when one exists).

## Safety and approvals

Routine and fine without asking: reading files, searching, editing files in the working tree, running typecheck/lint/tests/build, running local scripts that do not touch remote systems.

Ask first for:
- Hard-to-reverse actions: deleting branches or untracked work, `git reset --hard`, force push, rewriting published history, dropping or migrating a remote database.
- Actions visible to others: `git push`, opening/commenting on PRs or issues, sending messages, deploying, changing remote env vars or cloud resources.
- Installing or upgrading dependencies, unless the task requires it.

Commit only when asked. Do not bypass hooks or checks (`--no-verify`) to get past a failure. Never print, copy or commit secrets or `.env*` values.

## Subagents and models

Subagents cost extra tokens and start cold. They give parallelism, an isolated context, or a fresh reviewer, not a smarter answer. Default to doing the work directly.

Use a subagent when:
- Two or more independent pieces can run at the same time and do not touch the same files.
- A wide search or a long log/test output would otherwise flood the main context; ask for a short summary back.
- An independent review is wanted: a reviewer that has not seen how the code was written, told to report correctness gaps and skip style.

Work directly for: single-file edits, a known file or symbol (use grep/read), sequential steps that share state, anything a few tool calls settle.

Which agent:

| Need | Agent | Model |
|---|---|---|
| Find where something lives across many files | `Explore` (state breadth: medium / very thorough) | inherit, or `haiku` for simple lookups |
| Design a non-trivial implementation plan | `Plan` | inherit |
| Multi-step research or task needing edits | `general-purpose` | inherit; `sonnet` for routine work |
| Side task that needs this conversation's context | `fork` | always parent model |
| Questions about Claude Code, Agent SDK, Claude API | `claude-code-guide` (reuse a running one via SendMessage) | inherit |
| Vercel deploys / performance / AI features | `vercel:*` agents | inherit |

Model guide: `haiku` for simple mechanical subagent jobs (collect files, check links); `sonnet` for routine coding; `opus` (default) for most work and code review; `fable` for ambiguous, large, multi-session problems (root causes, architecture), where I describe the outcome, not the steps.

A good subagent brief names the files or area, the goal, what "done" looks like, constraints (read-only? which files it may touch?), and the shape of the answer to return. Never write "based on the findings"; restate them.

## Effort

Effort is the control for thinking depth; prompt phrases like "think hard" are not. Medium suits scoped everyday work. Use higher effort (or `ultrathink` for one turn) for bugs in unfamiliar code, flaky tests, schema changes with many readers, and security work. Use low effort for quick iterative edits the user reviews step by step.

## Memory hygiene

- Save to memory only what cannot be found in the repo and will matter in later sessions: user preferences, decisions made outside the code, corrections given twice.
- Keep rules scoped with their reason ("ask before deleting files, because X") rather than absolute "never" lines. Delete memories whose reason no longer holds.

<!-- claude-reflect: learned rules (saved from the band; edit freely) -->
## Learned rules
- Write text without AI-sounding style: avoid filler phrases, 'not X but Y' constructions, introductory clauses, and machine-like symbols.
- When drafting text, avoid repeating sentences or ideas; keep each point distinct and logically consistent with what precedes it.
<!-- end claude-reflect -->
