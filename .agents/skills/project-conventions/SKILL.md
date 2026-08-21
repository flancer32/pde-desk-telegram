---
name: project-conventions
description: Project-specific conventions for every task in flancer32/pde-desk-telegram.
---

# Project Conventions

`AGENTS.md` overrides this file when instructions conflict.

## Repositories

- The root repository `flancer32/pde-desk-telegram` and `ctx/` are one Git repository; include `ctx/` in root Git operations.
- `ctx/` is the authoritative cognitive context for this project.

## Workflow

- Work in the repository's `main` branch. This project rule overrides any GitHub-skill instruction to use a separate branch.
- At the start of work, check upstream state in the root repository; `ctx/` has no separate repository state. Keep local `main` synchronized by fast-forwarding when safe.
- Before changes, inspect every affected working tree.
- Do not commit or push unless the user explicitly requests it.
- Ask the user when a missing decision changes behavior or grants external authority.

## Sandbox execution

- Keep sandbox protections enabled; do not broaden filesystem or command access merely to avoid friction.
- If a routine repository command is known to fail in the sandbox because of an environment-level sandbox initialization error, request the scoped elevated execution mode immediately instead of retrying it through an alternative desk or workaround.
- State the command's purpose in the elevation request and request a reusable, narrowly scoped approval prefix when the execution environment supports it.
- Prefer separate approvals for read-only inspection and validation, dependency or network operations, and external publication. Commit and push still require the user's explicit task-level authorization.
- Project instructions can guide when to request elevated execution but cannot themselves grant it; respect the active environment's approval policy.

## Communication

- Communicate with the user in Russian; write source code, comments, documentation, commit messages, and identifiers in English.
- Report changes, verification results, and remaining risks.

## Project boundaries

- This repository is the experimental, private MVP Telegram PDE Desk for Personal Digital Embassy. Keep its capability surface narrow, explicit, and suitable for PDE policy enforcement.
- `src/` contains the native ESM TeqFW implementation, `test/` contains Node.js tests, and `package.json` owns package metadata and project scripts.
- Telegram credentials and reusable Telegram user-session secrets must remain outside Personal Digital Embassy and model-visible context.
- The Desk executes capabilities only after Runtime has authorized them under the Owner-controlled Delegation/policy. It does not decide why an action should be performed. Recipient resolution must be unambiguous, and a successful request must not be silently duplicated.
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
- Source identity: `flancer32/pde-desk-telegram`. Note path: `project/flancer32/pde-desk-telegram/`. Every issue must name the project or projects expected to resolve it.
- When referring to a commit in another repository, use its full GitHub URL: `https://github.com/vendor/name/commit/<sha>`.
