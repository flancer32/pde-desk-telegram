# Product Documentation

- Path: `ctx/docs/product/AGENTS.md`
- Template Version: `20260702`
- Changed: `20260821`

## Purpose

Defines product identity, intended Capability surface, roles, Resource boundaries, and durable invariants for the Telegram Desk.

## Level Map

- `domain.md` — product-world entities and relations.
- `glossary.md` — stable terminology.
- `overview.md` — product identity, scope, boundaries, and navigation.
- `roles.md` — Owner, Client, Runtime, Desk, and Telegram authority boundaries.
- `use-cases.md` — product goals and expected outcomes.

## Level Boundary

Defines product meaning and authority boundaries.
Does not define transport, DTOs, authorization evaluator internals, persistence, source layout, or test infrastructure.

## Local Rules

- `overview.md` defines the active independent-browser-Desk scope. `next-iteration.md` is a retained version-specific record. Other documents explicitly marked historical apply to `v0.x`; their legacy Owner/Resource Connection rules do not govern new Adapter code.

- Keep Capability availability, implementation coverage, and Owner-controlled permission distinct.
- Treat Owner Session, trusted Client/OAuth access, Delegation, Owner Resource Connection, and Telegram credential/session as distinct concerns.
- A current `resourceConnection` selects an Owner Resource Connection; it is not Client identity, OAuth token, Delegation, or credential.
- Temporary local harness behavior must not redefine deployed PDE access architecture.

- `next-iteration.md` — accepted next-iteration role and retained legacy boundary.

## Isolated Desk Documentation Scope

The active package target is `ctx/docs/product/overview.md` and `ctx/docs/architecture/overview.md` from the repository root, under canonical pde-skill. Earlier product/architecture designs and code/environment evidence are version-specific where explicitly retained. They do not govern new browser Desk authority or certify target mechanisms. Read existing public consumer APIs separately from target integration requirements.
