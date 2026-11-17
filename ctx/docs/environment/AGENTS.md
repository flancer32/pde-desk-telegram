# Environment Documentation

- Path: `ctx/docs/environment/AGENTS.md`
- Template Version: `20260702`
- Changed: `20261117`

## Purpose

Defines the environment documentation level.

Documents at this level describe runtime assumptions, deployment context, infrastructural prerequisites, and operational constraints.

## Level Map

- `AGENTS.md` — level definition for `ctx/docs/environment/`.
- `deployment.md` — deployment workflow and operational constraints.
- `overview.md` — runtime assumptions, execution surfaces, external prerequisites, and operational constraints.

## Level Boundary

Defines:

- Runtime and deployment context required for system operation.
- Environment assumptions and external prerequisites.
- Operational constraints that implementation and deployment must respect.

Does NOT define:

- Product meaning or architecture ownership.
- Source-level implementation details.
- Project-local agent workflow behavior.

## Local Rules

- Preserve project-specific nested environment subdirectories such as deployment, runtime, or operations areas when they improve maintainability.

## Isolated Desk Documentation Scope

The active package target is `ctx/docs/product/overview.md` and `ctx/docs/architecture/overview.md` from the repository root, under canonical pde-skill. Earlier product/architecture designs and code/environment evidence are version-specific where explicitly retained. They do not govern new browser Desk authority or certify target mechanisms. Read existing public consumer APIs separately from target integration requirements.
