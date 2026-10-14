# Architecture Documentation

- Path: `ctx/docs/architecture/AGENTS.md`
- Template Version: `20260702`
- Changed: `20260820`

## Purpose

Defines the architecture documentation level.

Documents at this level translate product intent into stable engineering structure, behavior, state ownership, integration boundaries, architectural constraints, durable decisions, and supervision rules.

## Level Map

- `migration/` — SDK and host migration obligations.

- `AGENTS.md` — level definition for `ctx/docs/architecture/`.
- `behavior.md` — internal architectural flows and major system behavior, not product use cases.
- `checklists.md` — recurring supervision, diagnosis, and acceptance checklists.
- `constraints.md` — non-negotiable architecture restrictions and trust boundaries.
- `decisions.md` — short ADR-like records of durable decisions, rejected alternatives, and reasoning.
- `integration.md` — external integrations and major internal contracts between architectural blocks.
- `overview.md` — compact architectural overview and navigation index.
- `state.md` — state ownership, sources of truth, derived state, and state-changing authority.
- `structure.md` — major architectural blocks, runtime areas, and responsibility boundaries, not code structure.
- `supervision.md` — human-agent architecture supervision rules, approval boundaries, and drift signals.

## Level Boundary

Defines:

- Major architectural areas, system boundaries, and integration surfaces.
- Internal behavior, state ownership, and authority distribution.
- Durable architectural constraints, decisions, and supervision rules.

## Documentation Capacity Exception

This level intentionally exceeds the recommended direct-document capacity because its discrete architecture documents are the established project reading route for behavior, constraints, decisions, integration, state, structure, supervision, and checklists.
Keeping these concerns separate prevents a first-capability implementation guide from obscuring durable authority and trust boundaries.
Do not merge or remove these documents solely to satisfy the numeric recommendation; reorganize only when a future project-specific subtree makes the navigation clearer.

Does NOT define:

- Product meaning such as roles, domain entities, or use-case outcomes.
- Deployment procedures, operational workflow routing, or environment-specific runbooks.
- Source-level implementation details such as files, classes, tables, DTOs, or endpoint definitions.

## Local Rules

- Preserve project-specific nested architecture subdirectories such as runtime, state, integration, or lifecycle areas when they improve maintainability.
- Refine the product identity model without prescribing a Client-identity registry, authorization evaluator internals, transport, DTO, or adapter-routing implementation. Use public SDK Core/Desk contracts for the new browser Adapter. Historical documents apply only to `v0.x`.

## Isolated Desk Documentation Scope

The active package target is `ctx/docs/product/overview.md` and `ctx/docs/architecture/overview.md` from the repository root, under canonical pde-skill. Earlier product/architecture designs and code/environment evidence are version-specific where explicitly retained. They do not govern new browser Desk authority or certify target mechanisms. Read existing public consumer APIs separately from target integration requirements.
