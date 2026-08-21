# Architecture Overview

- Path: `ctx/docs/architecture/overview.md`
- Changed: `20260821`

## Current State

This native-ESM TeqFW package contributes DI plugin and trusted local CLI command.
Runtime path is DI-resolved public Desk facade, Telegram Capability service, TDLib/Bot API adapter, and trusted Desk configuration/session boundary.
`@flancer32/pde-runtime` is separate; interoperability uses `@flancer32/pde-sdk` without dependency on Runtime implementation/transport.

Current executable slice exposes `telegram.account.getMe` and `telegram.message.send`.
Desk Invocation routes each operation through TDLib user or Bot API bot binding.
Bot credentials and persistent TDLib state stay outside shared Desk contract.

## Target PDE Integration Boundary

```text
Owner Session configures Resource connection in Runtime
Client → Runtime trusted access + OAuth/Delegation/policy
       → authorized Desk Invocation.externalIdentity
       → Telegram Desk facade → capability service
          ├── TDLib adapter → Telegram User API
          └── Bot API adapter → Telegram Bot API
```

Desk never implements an external protocol, token issuance/validation, or global access decision.
Its direct local facade is trusted test/setup scaffolding, not a target Client boundary.

## Implemented Blocks

- **Desk facade** — DI token `Pde_Desk_Telegram_Api_Desk$`; declares known operations and delegates execution.
- **Telegram capability service** — validates operation-specific input and normalizes account/send outcomes without policy logic.
- **TDLib adapter** — user connection, authorization readiness, `getMe`/`sendMessage`, terminal update correlation, and cleanup.
- **Bot API adapter** — credential-bound `getMe`/`sendMessage`, redaction, normalization, and uncertain-send handling.
- **Identity routing seam** — explicit non-persistent binding from opaque Owner Resource connection to adapter, with no fallback/substitution.
- **Trusted configuration/session boundary** — `PDE_DESK_TELEGRAM` configuration and TDLib database/files state.
- **Trusted local CLI command** — `pde:desk:telegram:authorize` for TDLib setup only.
- **Lifecycle plugin** — TeqFW startup/shutdown adapter cleanup.
- **Test harness boundary** — deterministic fakes, Test DC integration, and explicit Production acceptance.

## Open Decisions

- Runtime mounting of shared descriptors/authorized Desk Invocation.
- Broader Telegram Capability coverage.
- Persistent Resource-connection discovery/storage and canonical `External Identity` format.
- Production deployment, audit retention, generalized retries, and PDE-level idempotency.
