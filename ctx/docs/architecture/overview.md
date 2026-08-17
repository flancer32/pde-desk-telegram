# Architecture Overview

- Path: `ctx/docs/architecture/overview.md`
- Changed: `20260817`

## Current State

The repository currently contains a TeqFW package baseline. `src/` has no runtime modules yet, so there is no implemented composition root, request pipeline, persistence boundary, or Telegram adapter to describe as current architecture.

The product boundary is nevertheless fixed: an authorized request must cross into a trusted Telegram execution boundary, use the Principal's personal account, and return a structured outcome without exposing session material.

## Architecture Role

Architecture will translate the product lifecycle into stable boundaries after implementation decisions are approved. It must preserve the dependency order:

```text
product
  → architecture
  → environment
  → code
```

Architecture must not invent a DCR protocol, redefine product authority, or turn temporary standalone scaffolding into a future runtime contract.

## Architectural Style

The intended shape is a narrow integration component with explicit input, explicit output, isolated trusted configuration, Telegram-specific execution, and a future adapter boundary for the common DCR Runtime. The exact composition model, persistence owner, and invocation contract remain open.

The package publishes the TeqFW DI namespace `Alarisa_Dcr_Tool_Telegram_` rooted at `src/`; namespace publication is metadata, not evidence that a runtime component already exists.

## Major Areas

- **Capability boundary** — accepts a normalized granted request and returns a structured outcome; not implemented yet.
- **Telegram execution** — validates the target and performs an action through the personal user session; not implemented yet.
- **Trusted configuration and session boundary** — keeps credentials and session material on the trusted side; ownership details remain open.
- **Replay and outcome handling** — associates execution with request identity and prevents duplicate confirmed effects; persistence design remains open.
- **Future DCR adapter** — connects this independent tool to a common runtime contract after that contract is defined; not implemented.

## Open Decisions

- The exact standalone invocation contract.
- The owner and storage model for recipient mapping, session material, and replay state.
- The future DCR Runtime protocol and adapter boundary.
- The required audit and operational surface.

These decisions require product and human approval before becoming architecture or code.

## Documentation Map

- Read `structure.md` for responsibility boundaries between candidate architectural areas.
- Read `behavior.md` for the intended request and failure flow.
- Read `state.md` for current state facts and unresolved ownership.
- Read `integration.md` for Telegram and future DCR boundaries.
- Read `constraints.md` for non-negotiable trust and scope restrictions.
- Read `decisions.md` for durable decisions already accepted.
- Read `supervision.md` and `checklists.md` before approving architecture expansion.
