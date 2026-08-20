# Architecture Structure

- Path: `ctx/docs/architecture/structure.md`
- Changed: `20260820`

## Current Boundary

The first executable runtime slice implements the following responsibility boundaries. The names below describe responsibilities and public contracts; they are not a promise that every boundary maps to one source module.

## First-Iteration Architectural Blocks

- **Shared Tool-operation boundary** — the public facade declares shared `Operation Descriptor` values with `operationId`, schemas, and handlers receiving `Tool Invocation`. A two-argument `execute(operation, input)` path remains explicitly transitional for the local harness.
- **Telegram capability layer** — owns operation semantics: `telegram.account.getMe` and `telegram.message.send`, input validation, dispatch, and normalized outcomes. It does not authorize callers.
- **TDLib adapter** — owns TDLib JSON commands and updates, client readiness, interactive authorization transitions, pending-message correlation with success, failure, deletion/loss, or timeout, and conversion between TDLib structures and capability-layer values.
- **Bot API adapter** — owns Bot API request/response handling for `getMe` and `sendMessage`, credential redaction, normalization, and uncertain network-send outcomes.
- **Identity routing seam** — owns only ephemeral explicit bindings from opaque External Identity to user/bot adapter and capability checks; it performs no discovery, persistence, default selection, or fallback.
- **Telegram Tool trusted configuration/session boundary** — owns application credentials and TDLib's local database/files state; it is neither Tool input nor a Tool result.
- **Trusted local CLI boundary** — contributes metadata-discovered `dcr:tool:telegram:authorize` in the `dcr:tool:telegram` namespace and resolves its command product only after explicit operator selection. It may collect phone, login-code, and 2FA values through TDLib's local interactive flow, but those values never enter a Tool request, a command argument, configuration, logs, or agent-visible output.
- **CLI lifecycle plugin** — participates in the TeqFW host lifecycle through `onStartup()` and `onShutdown()`. It owns no process status, signal handler, Container, or additional authority; shutdown closes the adapter and settles its pending work.
- **Test harness boundary** — keeps deterministic tests behind fake TDLib/Bot API boundaries; runs real integration against Test DC with dedicated state; and runs explicit Bot API acceptance against configured test chat or Production acceptance against internally verified Saved Messages. It is not a DCR transport and does not turn target discovery into a public Tool capability.
- **Shared DCR contract boundary** — supplies generic Operation ID, External Identity, protocol-neutral request, and Tool invocation contracts from `@flancer32/alarisa-dcr-contract`. The Tool must not define parallel versions or depend on `@flancer32/alarisa-dcr`, MCP, HTTP, CLI, or another transport implementation.

## Responsibility Boundaries

The Assistant selects an Operation ID and External Identity; DCR Runtime authorizes or rejects the complete request under the DCR Owner's policy before the Tool boundary. For this Tool, the DCR Owner is the represented Principal. The Telegram Tool trusted boundary resolves that External Identity as a Telegram Identity but never chooses or substitutes it. After authorization, it determines Telegram-specific compatibility and maps Telegram Identity → credential/session → adapter. In standalone development, the trusted local harness invokes the legacy facade directly; this does not define an authorization or integration protocol. A local operator may explicitly invoke `dcr:tool:telegram:authorize` only to prepare the current TDLib session; it is not an alternate operation-dispatch route.

## Remaining Non-Claims

The implementation fixes the shared descriptor/handler boundary and DI component graph for this executable slice, but this document does not prescribe identity IDs, policy syntax, persistent identity storage, or deployment topology.
