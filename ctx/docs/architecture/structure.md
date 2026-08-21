# Architecture Structure

- Path: `ctx/docs/architecture/structure.md`
- Changed: `20260821`

## Current Blocks

- **Shared Desk-operation boundary** — public facade declares `Operation Descriptor` values with operation ID, schemas, and handlers receiving Desk Invocation. Two-argument `execute(operation, input)` is transitional local compatibility.
- **Telegram Capability layer** — owns `telegram.account.getMe` / `telegram.message.send`, input validation, dispatch, and normalized outcomes. It does not authorize Clients.
- **TDLib adapter** — owns TDLib commands/updates, readiness, local interactive Telegram setup, pending-message correlation, and conversion of TDLib structures.
- **Bot API adapter** — owns Bot API `getMe`/`sendMessage`, credential redaction, normalization, and uncertain network-send outcomes.
- **Resource Connection routing seam** — ephemeral explicit `resourceConnection` mapping to user/bot adapter with no discovery, default, fallback, or authorization decision.
- **Trusted configuration/session boundary** — application credentials and TDLib database/files state, never Desk input/result.
- **Trusted local CLI boundary** — metadata-discovered `pde:desk:telegram:authorize`; local Telegram session setup only.
- **CLI lifecycle plugin** — TeqFW `onStartup()`/`onShutdown()` participation and adapter cleanup.
- **Test harness boundary** — fakes, Test DC, and explicit Production acceptance; not PDE transport.
- **Shared PDE contract boundary** — generic types from `@flancer32/pde-sdk`; package does not depend on Runtime, MCP, HTTP, or transport implementation.

## Responsibility Boundaries

In deployed model, Runtime validates token, establishes trusted Client context, and evaluates the Owner-controlled current Delegation before Desk boundary.
Desk accepts only already authorized operation/Resource Connection, resolves Telegram Resource Connection → credential/session → adapter, determines technical compatibility, and executes.
Standalone local harness invokes legacy facade directly only for setup/tests and does not define external authorization protocol.
`pde:desk:telegram:authorize` prepares TDLib session only; it is not an operation-dispatch or Owner-access route.

## Remaining Non-Claims

Current implementation does not prescribe Client IDs, OAuth metadata, persistent Resource registry, Runtime storage, or deployment topology.
