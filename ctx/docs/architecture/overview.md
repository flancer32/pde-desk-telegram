# Architecture Overview

- Path: `ctx/docs/architecture/overview.md`
- Changed: `20260817`

## Current State

The repository currently contains a TeqFW package baseline. `src/` has no runtime modules yet, so there is no implemented composition root, request pipeline, persistence boundary, or Telegram adapter to describe as current architecture.

The product boundary is nevertheless fixed: a request must cross into a trusted Telegram execution boundary, use the Principal's personal account, and return a structured outcome without exposing session material.

The accepted target for the first executable iteration is a standalone package boundary over TDLib's JSON/native interface on Ubuntu. It exposes only `telegram.account.getMe` and `telegram.message.send`; a trusted local test harness invokes these declared operations directly because authorization is outside the current package execution path.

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

The intended shape is a Telegram-specific integration component with narrow responsibility: an explicit tool-operation boundary, explicit input and output, isolated trusted configuration, Telegram execution, and a future adapter boundary for the common DCR Runtime. Its implementation coverage may progressively approach the Available Telegram User Capability Surface without expanding those responsibilities.

```text
DCR Center
        ↓
DCR Center authorization — outside the Tool
        ↓
Telegram tool operation boundary
        ↓
Telegram capability service
        ↓

TDLib adapter → TDLib JSON/native interface → Telegram User API
```


## Major Areas

- **Tool-operation boundary** — authoritatively declares the Implemented Capability Surface through machine-readable descriptors and runs one declared operation through `execute(operation, input)` after operation-specific validation; it does not authorize Assistant requests and must not expose credentials, session files, authorization administration, or raw TDLib requests.
- **Telegram capability service** — defines the implemented operation surface, validates operation input, dispatches `getMe` and plain-text send, and normalizes machine-readable results.
- **TDLib adapter** — owns TDLib client interaction, authorization-state transitions, request/response correlation, and translation of TDLib failures; it does not reason about Assistant intent or enforce DCR permissions.
- **Trusted configuration and session boundary** — supplies API credentials and persistent TDLib state only to the adapter; the caller never selects or receives them.
- **Outcome boundary** — returns `success` only after a correlated `updateMessageSendSucceeded`; a correlated `updateMessageSendFailed` or terminal deletion/loss of the pending outgoing message returns `failed`; absent recognizable terminal evidence before timeout returns `uncertain`. The iteration has no automatic retry, generalized replay state, or DCR idempotency.
- **Future DCR adapter** — mounts the tool-operation boundary into a common runtime when that contract exists, without rewriting Telegram execution.

## Open Decisions

- The future DCR Center transport/protocol and its authorization integration.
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
