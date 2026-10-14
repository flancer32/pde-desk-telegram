# Code Documentation

- Path: `ctx/docs/code/AGENTS.md`
- Template Version: `20260702`
- Changed: `20260817`

## Purpose

Defines the code documentation level.

Documents at this level map architecture into implementation constraints, source organization expectations, tests, and code-level invariants.

## Level Map

- `AGENTS.md` — level definition for `ctx/docs/code/`.
- `overview.md` — product code boundary, code responsibilities, and code invariants.
- `testing.md` — test strategy, required checks, and validation expectations.
- `tdlib-adapter.md` — TDLib configuration, storage derivation, lifecycle mapping, and verification.

## Level Boundary

Defines:

- Implementation mapping from architecture to code.
- Code-level invariants and source constraints.
- Test and validation expectations for implementation work.

Does NOT define:

- Product meaning, architecture ownership, or deployment environment facts.
- Runtime operations outside code-level constraints.
- Agent workflow behavior outside this documentation level.

## Local Rules

- Preserve project-specific nested code subdirectories such as modules, packages, or test areas when they improve maintainability.

## Isolated Desk Documentation Scope

The active package target is `ctx/docs/product/overview.md` and `ctx/docs/architecture/overview.md` from the repository root, under canonical pde-skill. Earlier product/architecture designs and code/environment evidence are version-specific where explicitly retained. They do not govern new browser Desk authority or certify target mechanisms. Read existing public consumer APIs separately from target integration requirements.
