# Architecture Overview

- Path: `ctx/docs/architecture/overview.md`
- Changed: `20260915`

## Current State

This native-ESM TeqFW package contributes a DI plugin and a Runtime-hosted Principal web setup surface.
Runtime path is DI-resolved public Desk facade, Telegram Capability service, TDLib/Bot API adapter, and trusted Desk configuration/session boundary.
`@flancer32/pde-runtime` is separate; interoperability uses `@flancer32/pde-sdk` without dependency on Runtime implementation/transport.

Current executable slice exposes account identity, contact list, chat list/get/search/history, and plain-text send operations.
Desk Invocation routes each operation through TDLib user or Bot API bot binding.
Bot credentials and persistent TDLib state stay outside shared Desk contract.

## Target PDE Integration Boundary

```text
Owner Session configures Resource Connection in Runtime
Client → Runtime token validation → trusted Client context
       → current Delegation evaluation
       → authorized Desk Invocation.resourceConnection
       → Telegram Desk facade → capability service
          ├── TDLib adapter → Telegram User API
          └── Bot API adapter → Telegram Bot API
```

The access token is validated by PDE Protected Resource; it is not the Delegation.
Runtime independently evaluates current Delegation before calling this Desk.
Desk never implements an external protocol, token issuance/validation, or global access decision.
Its direct local facade is trusted test/setup scaffolding, not a target Client boundary.

## Implemented Blocks

- **Desk facade** — DI token `Pde_Desk_Telegram_Api_Desk$`; declares known operations and delegates execution.
- **Telegram capability service** — validates operation-specific input and normalizes account/contact/chat/history/send outcomes without global authorization logic.
- **TDLib adapter** — user connection, authorization readiness, chat update-derived view, account/contact/chat/history commands, terminal send correlation, and cleanup.
- **Bot API adapter** — credential-bound `getMe`/`sendMessage`, redaction, normalization, and uncertain-send handling.
- **Resource Connection routing seam** — explicit non-persistent binding from opaque Owner Resource Connection to adapter, with no fallback/substitution.
- **Trusted configuration/session boundary** — `PDE_DESK_TELEGRAM` configuration and TDLib database/files state.
- **Runtime web setup** — `/desk/telegram/` QR-only Telegram authorization, protected by Runtime's DeskGuard, opaque Principal-session context, and CSRF boundary.
- **Lifecycle plugin** — TeqFW startup/shutdown adapter cleanup.
- **Test harness boundary** — deterministic fakes, Test DC integration, and explicit Production acceptance.

## Open Decisions

- Runtime mounting of shared descriptors/authorized Desk Invocation.
- Broader Telegram Capability coverage.
- Persistent Resource-connection discovery/storage and canonical `resourceConnection` format.
- Production deployment, audit retention, generalized retries, and PDE-level idempotency.
