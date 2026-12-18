# Product Documentation

- Path: `ctx/docs/product/AGENTS.md`
- Template Version: `20260708`
- Changed: `20261218`

## Purpose

Defines product identity, intended Capability surface, roles, Resource boundaries, and durable invariants for the Telegram Desk.

## Level Map

- `AGENTS.md` — local routing and boundary.
- `overview.md` — active product identity, scope and authority boundaries.
- `user-help.md` — English user-help copy and local link targets.

## Level Boundary

Defines product meaning and authority boundaries.
Does not define transport, DTOs, authorization evaluator internals, persistence, source layout, or test infrastructure.

## Local Rules

`overview.md` defines the active PDE v3 target. Historical product documents are preserved under `ctx/agent/archive/` and do not govern current authority. Keep Telegram authentication, Office attachment, Gate Trust and Consumer authority distinct. The Resource has Operation Code permissions without per-chat filtering in this version.
Preserve meaningful project-specific nested product documentation when it improves maintainability.
