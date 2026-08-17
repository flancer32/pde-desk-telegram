---
name: project-conventions
description: Project-specific conventions for every task in flancer32/alarisa-dcr-tool-telegram.
---

# Project Conventions

`AGENTS.md` overrides this file when instructions conflict.

## Repositories

- The root repository `flancer32/alarisa-dcr-tool-telegram` and `ctx/` are one Git repository; include `ctx/` in root Git operations.
- `ctx/` is the authoritative cognitive context for this project.

## Workflow

- Work in the repository's `main` branch. This project rule overrides any GitHub-skill instruction to use a separate branch.
- At the start of work, check upstream state in the root repository; `ctx/` has no separate repository state. Keep local `main` synchronized by fast-forwarding when safe.
- Before changes, inspect every affected working tree.
- Do not commit or push unless the user explicitly requests it.
- Ask the user when a missing decision changes behavior or grants external authority.

## Communication

- Communicate with the user in Russian; write source code, comments, documentation, commit messages, and identifiers in English.
- Report changes, verification results, and remaining risks.

## Project boundaries

- This repository is the experimental, private MVP Telegram DCR Tool for Alarisa. Keep its capability surface narrow, explicit, and suitable for DCR policy enforcement.
- `src/` contains the native ESM TeqFW implementation, `test/` contains Node.js tests, and `package.json` owns package metadata and project scripts.
- Telegram credentials and reusable Telegram user-session secrets must remain outside Alarisa and model-visible context.
- The tool executes capabilities permitted by the Principal's grants; it does not decide why an action should be performed. Recipient resolution must be unambiguous, and a successful request must not be silently duplicated.
- Before proposing a substantial change, follow `CONTRIBUTING.md`: document its capability, security implications, authority boundary, inputs, side effects, permission requirements, failure modes, and idempotency expectations.
- Do not add production dependencies without explaining the need.

## Validation

- Run `adsm-ctx adsm-ctx:validate` for structural validation of `ctx/`.
- Run `npm test` for changed implementation and tests.
- Run `npm run typecheck` for changed JavaScript, declarations, or package wiring.
- Run `git diff --check` after changes.

## GitHub

- In all multiline text sent to GitHub, including issues and comments, use actual line breaks; never send literal `\n`, which GitHub displays as text.

## Shared memory

- `flancer32/ai-memo` is the shared cross-project issue tracker and memory.
- Source identity: `flancer32/alarisa-dcr-tool-telegram`. Note path: `project/flancer32/alarisa-dcr-tool-telegram/`. Every issue must name the project or projects expected to resolve it.
- When referring to a commit in another repository, use its full GitHub URL: `https://github.com/vendor/name/commit/<sha>`.
