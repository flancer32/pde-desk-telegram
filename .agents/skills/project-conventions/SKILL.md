---
name: project-conventions
description: Project-specific conventions for every task in flancer32/pde-desk-telegram.
---

# Project Conventions

Applicable `AGENTS.md` instructions override this file.

## Repositories

- The root of `flancer32/pde-desk-telegram` and `ctx/` are one Git repository; inspect their state together.
- Read `ctx/AGENTS.md`, `ctx/docs/filesystem.md`, and `ctx/docs/ai-intro.md`, then affected product → architecture → environment → code documentation. Preserve `ctx/` as package development context.

## Workflow

- Work in the repository's `main` branch. This project rule overrides any GitHub-skill instruction to use a separate branch.
- At the start of work, inspect every affected working tree and upstream state; keep local `main` synchronized by fast-forwarding when safe. Check `ctx/` separately only if it is a separate Git repository.
- Do not commit or push unless the user requests it.
- When an `npm` or `git` operation is known in advance to require network access, request `sandbox_permissions: "require_escalated"` for the initial command. Keep local read-only Git inspection and local npm checks in the sandbox when they need no network or external system access.

## Project-local skills

- Before reading a project-local skill, inspect its directory entry with `ls -la` and resolve symlinks with `readlink -f` or an equivalent command. Entries may point into `node_modules`; check the target before concluding that a skill is absent.

## Project boundaries

- This repository is the experimental, private MVP Telegram PDE Desk for Personal Digital Embassy. Keep its capability surface narrow, explicit, and suitable for PDE policy enforcement.
- `src/` contains Node.js startup, DI/configuration and server delivery; `web/` contains browser application and Resource code; `test/` contains Node.js tests, and `package.json` owns package metadata and project scripts.
- Telegram credentials and reusable Telegram user-session secrets must remain outside Personal Digital Embassy and model-visible context.
- The Desk executes capabilities only after Runtime has authorized them under the Owner-controlled Delegation/policy. It does not decide why an action should be performed. Recipient resolution must be unambiguous, and a successful request must not be silently duplicated.
- Before proposing a substantial change, follow `CONTRIBUTING.md`: document its capability, security implications, authority boundary, inputs, side effects, permission requirements, failure modes, and idempotency expectations.
- Do not add production dependencies without explaining the need.
- Live Telegram Test DC and acceptance runs require their dedicated authorized configuration; keep real external commands outside deterministic `npm test`.

## Validation

- For implementation changes, run `npm test`, `npm run typecheck`, `npm run check:context`, `npm run check:topology`, `npm run check:esm`; select additional integration/browser checks according to `ctx/docs/code/testing.md` and the affected surface.
- For project-conventions-only changes, run the skill-creator `quick_validate.py` on this skill directory and `git diff --check`; runtime and type checks do not cover this Markdown-only surface.

## GitHub

- Run every `gh` command with `sandbox_permissions: "require_escalated"`; credentials are stored in the OS keyring and unavailable inside the sandbox. Use `gh` for GitHub API operations; never read, print, export, or replace the token.
- Use actual line breaks in all multiline text sent to GitHub, including issues and comments; never send literal `\n`.

## Shared memory

- `flancer32/ai-memo` is the shared cross-project issue tracker and memory. Source identity: `flancer32/pde-desk-telegram`. Note path: `project/flancer32/pde-desk-telegram/`.
- When the user authorizes an issue, name every project expected to resolve it. For project-local work, the resolver is `flancer32/pde-desk-telegram`; identify other resolvers only when established by the task.
- When referring to a commit in another repository, use its full GitHub commit URL.

## First-party dependency policy

Follow the [canonical dependency policy](https://github.com/flancer32/pde-skill/blob/main/skills/pde-skill/references/implementation/verification-and-compatibility.md#development-dependencies): never track or generate npm lockfiles; declare every actively developed first-party PDE dependency as `github:flancer32/<repository>` without any ref, including overrides and transitive owners. CI and LIVE must resolve and verify a fresh remote-default-branch graph and fail on refresh or integration failure. Project `.npmrc` must set `package-lock=false` and `prefer-online=true`; preserve required settings. Never commit `file:` dependencies.
