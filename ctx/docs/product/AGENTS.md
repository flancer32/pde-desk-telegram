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
Does not define transport, DTOs, policy syntax, persistence, source layout, or test infrastructure.

## Local Rules

- Keep Capability availability, implementation coverage, and Owner-controlled permission distinct.
- Treat Owner Session, trusted Client/OAuth access, Delegation/policy, Owner Resource connection, and Telegram credential/session as distinct concerns.
- A current `External Identity` selects an Owner Resource connection; it is not Client identity, OAuth token, Delegation, or credential.
- Temporary local harness behavior must not redefine deployed PDE access architecture.
