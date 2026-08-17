# Architecture Overview

- Path: `ctx/docs/architecture/overview.md`
- Changed: `20260817`

## Current State

The repository currently contains a TeqFW package baseline. `src/` has no runtime modules yet, so there is no implemented composition root, request pipeline, persistence boundary, or Telegram adapter to describe as current architecture.

The product boundary is nevertheless fixed: a request must cross into a trusted Telegram execution boundary, use the Principal's personal account, and return a structured outcome without exposing session material.

The accepted target for the first executable iteration is a standalone package boundary over TDLib's JSON/native interface on Ubuntu. It exposes only `telegram.account.getMe` and `telegram.message.send`; authorization is a temporary allow-all decision for those operations after caller context reaches the contour.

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

The intended shape is a narrow integration component with an explicit tool-operation boundary, explicit input and output, isolated trusted configuration, Telegram-specific execution, and a future adapter boundary for the common DCR Runtime.

```text
future DCR unified interface
        ↓
future authorization — allow-all for this iteration
        ↓
Telegram tool operation boundary
        ↓
Telegram capability service
        ↓

TDLib adapter → TDLib JSON/native interface → Telegram User API
```


## Major Areas

- **Tool-operation boundary** — conceptually describes operations through `operations()` and runs one with `execute(operation, input)`; it must not expose credentials, session files, or authorization administration.
- **Telegram capability service** — defines the implemented operation surface, validates operation input, dispatches `getMe` and plain-text send, and normalizes machine-readable results.
- **TDLib adapter** — owns TDLib client interaction, authorization-state transitions, request/response correlation, and translation of TDLib failures; it does not reason about Assistant intent or enforce DCR permissions.
- **Trusted configuration and session boundary** — supplies API credentials and persistent TDLib state only to the adapter; the caller never selects or receives them.
- **Outcome boundary** — returns success or an explicit normalized invalid-input, unavailable/not-ready, Telegram-rejected, Telegram-failed, or uncertain-external-outcome result. The iteration has no automatic retry, generalized replay state, or DCR idempotency.
- **Future DCR adapter** — mounts the tool-operation boundary into a common runtime when that contract exists, without rewriting Telegram execution.

## Open Decisions

- The future DCR Runtime protocol and its authorization integration.
- Broadening the implemented Telegram capability surface beyond the two current operations.
- Production deployment, durable audit requirements, generalized retries, and DCR-level idempotency.

These decisions require product and human approval before becoming architecture or code.

## Documentation Map

- Read `structure.md` for first-iteration responsibility boundaries.
- Read `behavior.md` for the intended request and failure flow.
- Read `state.md` for current state facts and the accepted TDLib session boundary.
- Read `integration.md` for Telegram and future DCR boundaries.
- Read `constraints.md` for non-negotiable trust and scope restrictions.
- Read `decisions.md` for durable decisions already accepted.
- Read `supervision.md` and `checklists.md` before approving architecture expansion.
