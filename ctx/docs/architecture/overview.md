# Architecture Overview

- Path: `ctx/docs/architecture/overview.md`
- Changed: `20260820`

## Current State

The repository is a native-ESM TeqFW package that contributes a DI plugin and a trusted local CLI command. Its runtime path is a DI-resolved public Tool facade, a Telegram capability service, a TDLib adapter, and a trusted configuration/session boundary. The common DCR Runtime is still not available here, so standalone test hosts invoke the declared Tool operations directly.

The first executable slice exposes only `telegram.account.getMe` and `telegram.message.send` through one user identity. It uses TDLib's JSON/native interface through `tdl` and keeps application credentials and persistent TDLib state outside the Tool contract. Bot adapters and multi-identity routing are not implemented.

## Architecture Role

Architecture translates the product lifecycle into stable boundaries while preserving the dependency order:

```text
product
  → architecture
  → environment
  → code
```

This package does not invent a DCR protocol, redefine product authority, or turn standalone scaffolding into a future runtime contract.

## Architectural Style

The package is a Telegram-specific integration component with explicit Tool operations, operation-specific validation, isolated trusted configuration, deterministic external execution, and a future adapter boundary for the common DCR Runtime.

```text
DCR Center
        ↓
DCR Center authorization of Assistant + operation + identity + request context — outside the Tool
        ↓
Telegram Tool facade
        ↓
Telegram capability service
        ↓
TDLib adapter → tdl → libtdjson → Telegram User API
```

## Implemented Blocks

- **Tool facade** — DI token `Alarisa_Dcr_Tool_Telegram_Api_Tool$`; declares the implemented surface and executes only known operations.
- **Telegram capability service** — validates operation-specific inputs and normalizes account/send outcomes without authorization logic.
- **TDLib adapter** — current user-identity adapter; creates one lazy client, handles authorization state, calls `getMe`/`sendMessage`, correlates temporary message IDs with terminal updates, and closes the client.
- **Trusted configuration/session boundary** — reads `ALARISA_DCR_TOOL_TELEGRAM` through `@teqfw/cfg`; TDLib owns persistent database/files state.
- **Trusted local CLI command** — static `teqfw.fw.cli.commands` metadata declares `dcr:tool:telegram:authorize` in the `dcr:tool:telegram` namespace; its DI command product performs interactive TDLib authorization only when explicitly selected.
- **TeqFW lifecycle plugin** — `Alarisa_Dcr_Tool_Telegram_Lifecycle$` is registered under `teqfw.fw.cli.plugin`, starts without creating a TDLib client, and closes the adapter from `onShutdown()` during host cleanup.
- **Test harness boundary** — uses actual namespace discovery and DI for plugin tests, a fake adapter for unit/plugin checks, separate Test DC integration, and Saved-Messages-only Production acceptance.

## Outcome Boundary

The immediate TDLib `sendMessage` result is pending evidence. Success requires a correlated `updateMessageSendSucceeded` carrying the final message. `updateMessageSendFailed` and correlated pending-message deletion return failure; absent terminal evidence before timeout returns `uncertain` and never triggers an automatic resend.

## Open Decisions

- The future DCR Center transport/protocol and authorization integration.
- Broadening the implemented Telegram capability surface.
- Identity registry/configuration and the adapter-routing design required for multi-identity execution.
- Production deployment, audit retention, generalized retries, and DCR-level idempotency.
