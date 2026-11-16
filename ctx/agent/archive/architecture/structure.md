# Architecture Structure

## Scope of This Retained Document

Retained version-specific contract/design for unchanged source. Read [package target architecture](../../../docs/architecture/overview.md) for the active target; browser PRT, Binding routing and host-owned Exposure here describe the retained profile only. This record does not certify target isolation or new APIs.

## Retained Content

- Path: `ctx/agent/archive/architecture/structure.md`
- Changed: `20260915`

> Historical PDE v1 context, retained for migration evidence. Applies to `v0.x`, not the browser implementation in `main`. Current authority: `product/next-iteration.md` and `architecture/migration/overview.md` under `ctx/docs/`.

## Current Blocks

- **Shared Desk-operation boundary** — public facade declares `Operation Descriptor` values with operation ID, schemas, and handlers receiving Desk Invocation. Two-argument `execute(operation, input)` is transitional local compatibility.
- **Telegram Capability layer** — owns account/contact/chat/history/send input validation, dispatch, and normalized outcomes. It does not authorize Clients.
- **TDLib adapter** — owns TDLib commands/updates, ephemeral known-chat view, readiness, QR-only Telegram setup, pending-message correlation, and conversion of TDLib structures.
- **Bot API adapter** — owns Bot API `getMe`/`sendMessage`, credential redaction, normalization, and uncertain network-send outcomes; contact/chat reads are unsupported.
- **Resource Connection routing seam** — ephemeral explicit `resourceConnection` mapping to user/bot adapter with no discovery, default, fallback, or authorization decision.
- **Trusted configuration/session boundary** — application credentials and TDLib database/files state, never Desk input/result.
- **Runtime web boundary contribution** — package-owned `/desk/telegram/` static source and protected QR/SSE/2FA handlers; Runtime's `DeskGuard` performs human authentication and CSRF before the handlers run.
- **Lifecycle plugin** — registers operations and web contributions during startup, then clears authorization state and closes the adapter during shutdown.
- **Test harness boundary** — fakes, Test DC, and explicit Production acceptance; not PDE transport.
- **Shared PDE contract boundary** — generic types from `@flancer32/pde-sdk`; package does not depend on Runtime, MCP, HTTP, or transport implementation.

## Responsibility Boundaries

In deployed model, Runtime validates token, establishes trusted Client context, and evaluates the Owner-controlled current Delegation before Desk boundary.
Desk accepts only already authorized operation/Resource Connection, resolves Telegram Resource Connection → credential/session → adapter, determines technical compatibility, and executes.
Standalone local harness invokes legacy facade directly only for setup/tests and does not define external authorization protocol.
The web setup prepares the TDLib session only; it is not operation dispatch, OAuth, Delegation, or a Client-access route.

## Remaining Non-Claims

Current implementation does not prescribe Client IDs, OAuth metadata, persistent Resource registry, Runtime storage, or deployment topology.
