# Architecture Overview

- Path: `ctx/docs/architecture/overview.md`
- Changed: `20260820`

## Current State

The repository is a native-ESM TeqFW package that contributes a DI plugin and a trusted local CLI command. Its runtime path is a DI-resolved public Tool facade, a Telegram capability service, a TDLib adapter, and a Telegram Tool trusted configuration/session boundary. `@flancer32/alarisa-dcr` exists as the generic DCR Runtime; this package must interoperate only through `@flancer32/alarisa-dcr-contract`, without depending on runtime implementation or transport.

The first executable slice exposes only `telegram.account.getMe` and `telegram.message.send`. An explicit Tool Invocation routes each operation through a TDLib-backed user binding or a Bot API-backed bot binding. Bot credentials and persistent TDLib state remain outside the shared Tool contract.

## Architecture Role

Architecture translates the product lifecycle into stable boundaries while preserving the dependency order:

```text
product
  → architecture
  → environment
  → code
```

This package does not invent a DCR protocol, redefine product authority, duplicate shared contracts, or turn standalone scaffolding into a target runtime contract.

## Architectural Style

The package is a Telegram-specific integration component with operation-specific validation, isolated trusted configuration, and deterministic external execution. Its target DCR interoperability boundary is defined by the shared contract package.

```text
Assistant selects Operation ID + External Identity + arguments
        ↓
DCR Runtime validates and authorizes through @flancer32/alarisa-dcr-contract
        ↓
Telegram Tool facade
        ↓
Telegram capability service resolves the selected Telegram Identity
        ├── TDLib adapter → tdl → libtdjson → Telegram User API
        └── Bot API adapter → fetch → Telegram Bot API
```

## Implemented Blocks

- **Tool facade** — DI token `Alarisa_Dcr_Tool_Telegram_Api_Tool$`; declares the implemented surface and executes only known operations.
- **Telegram capability service** — validates operation-specific inputs and normalizes account/send outcomes without authorization logic.
- **TDLib adapter** — current user-identity adapter; creates one lazy client, handles authorization state, calls `getMe`/`sendMessage`, correlates temporary message IDs with terminal updates, and closes the client.
- **Bot API adapter** — minimal credential-bound client for `getMe` and `sendMessage`; it uses built-in `fetch`, never retries an ambiguous send, and normalizes Bot API responses.
- **Identity routing seam** — a Tool-internal, non-persistent binding map that requires the requested opaque External Identity and checks adapter capability without substitution or fallback.
- **Telegram Tool trusted configuration/session boundary** — reads `ALARISA_DCR_TOOL_TELEGRAM` through `@teqfw/cfg`; TDLib owns persistent database/files state.
- **Trusted local CLI command** — static `teqfw.fw.cli.commands` metadata declares `dcr:tool:telegram:authorize` in the `dcr:tool:telegram` namespace; its DI command product performs interactive TDLib authorization only when explicitly selected.
- **TeqFW lifecycle plugin** — `Alarisa_Dcr_Tool_Telegram_Lifecycle$` is registered under `teqfw.fw.cli.plugin`, starts without creating a TDLib client, and closes the adapter from `onShutdown()` during host cleanup.
- **Test harness boundary** — uses actual namespace discovery and DI for plugin tests, a fake adapter for unit/plugin checks, separate Test DC integration, and Saved-Messages-only Production acceptance.

## Outcome Boundary

The immediate TDLib `sendMessage` result is pending evidence. Success requires a correlated `updateMessageSendSucceeded` carrying the final message. `updateMessageSendFailed` and correlated pending-message deletion return failure; absent terminal evidence before timeout returns `uncertain` and never triggers an automatic resend.

## Open Decisions

- Host/runtime registration of the shared descriptors and Tool Invocation; the package currently retains a transitional legacy facade for its local harness.
- Broadening the implemented Telegram capability surface.
- Persistent identity discovery, storage, and canonical External Identity ID format.
- Production deployment, audit retention, generalized retries, and DCR-level idempotency.
