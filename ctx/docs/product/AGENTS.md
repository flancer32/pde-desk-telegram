# Product Documentation

- Path: `ctx/docs/product/AGENTS.md`
- Template Version: `20260702`
- Changed: `20260820`

## Purpose

Defines the product documentation level.

Documents at this level describe the system as a product: its meaning, purpose, scope, domain language, user roles, product boundaries, and product-level invariants.

## Level Map

- `AGENTS.md` — level definition for `ctx/docs/product/`.
- `domain.md` — product domain model; describes the product world, domain areas, business entities, ownership, and semantic relations, not storage structure.
- `glossary.md` — product terminology; defines stable product terms and prevents terminology drift.
- `overview.md` — entry point; defines product identity, scope, boundaries, and navigation, not a compressed full specification.
- `roles.md` — user role model; describes role categories, authority, permissions, ownership boundaries, and responsibility boundaries.
- `use-cases.md` — product use cases; describes user goals and expected outcomes, not UI, API, or implementation flows.

## Level Boundary

Defines:

- Product identity, intended capability surface, and explicit exclusions.
- Product language, roles, authority boundaries, and durable invariants.
- Product-level user goals and factual expected outcomes.

Does NOT define:

- Architectural structure, system decomposition, integration boundaries, or transport contracts.
- Policy languages, data schemas, source modules, client libraries, deployment topology, or testing infrastructure.
- Agent workflow behavior, repository operations, or methodological rules above this level.

## Local Rules

- Preserve project-specific nested product subdirectories such as domain, roles, glossary, or use-case areas when they improve maintainability.
- Keep capability availability, implementation coverage, and Principal-defined authority as distinct product concepts.
- Treat caller authentication context, Assistant behavior, External Identity, and Principal authority as distinct DCR concerns. Capability Requests may select a non-secret External Identity specialized as a Telegram Identity, but never a credential/session or authority-profile selector.
- Temporary implementation limitations, milestones, prototypes, and initial vertical slices must not redefine the intended product capability surface or permanent product boundaries.
