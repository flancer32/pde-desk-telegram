# Architecture Documentation

- Path: `ctx/docs/architecture/AGENTS.md`
- Template Version: `20261118`
- Changed: `20261117`

## Purpose

Defines the architecture documentation level.

Documents at this level translate product intent into stable engineering structure, behavior, state ownership, integration boundaries, architectural constraints, durable decisions, and supervision rules.

## Level Map

- `migration/` — current Resource contract and integration route.
- `proposals/` — links to review artifacts outside declarative context.
- `AGENTS.md` — local routing and boundary.
- `overview.md` — active architectural ownership and constraints.
- `interface-handoff.md` — functional page disposition and help integration.

## Level Boundary

Defines:

- Major architectural areas, system boundaries, and integration surfaces.
- Internal behavior, state ownership, and authority distribution.
- Durable architectural constraints, decisions, and supervision rules.

Does NOT define:

- Product meaning such as roles, domain entities, or use-case outcomes.
- Deployment procedures, operational workflow routing, or environment-specific runbooks.
- Source-level implementation details such as files, classes, tables, DTOs, or endpoint definitions.

## Local Rules

- Preserve project-specific nested architecture subdirectories such as runtime, state, integration, or lifecycle areas when they improve maintainability.
- Use the public PDE v3 Desk API and the accepted Resource contract in `migration/`; historical v1/v2 authority and transport documents are in `ctx/agent/archive/` and are not current authority.
