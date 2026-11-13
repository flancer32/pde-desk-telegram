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

`overview.md` defines the active PDE v3 target. Other explicitly retained documents are historical evidence and do not govern current authority or imply implementation. Keep Telegram authentication, Office attachment, Gate Trust and Consumer Access distinct. The Resource has Operation Code permissions without per-chat filtering in this version.
