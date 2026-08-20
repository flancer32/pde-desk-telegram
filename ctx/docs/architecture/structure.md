# Architecture Structure

- Path: `ctx/docs/architecture/structure.md`
- Changed: `20260820`

## Current Boundary

The first executable runtime slice implements the following responsibility boundaries. The names below describe responsibilities and public contracts; they are not a promise that every boundary maps to one source module.

## First-Iteration Architectural Blocks

- **Legacy Tool-operation boundary** — the current executable facade declares machine-readable descriptors and accepts one declared operation plus validated operation-specific input through `operations()` and `execute(operation, input)`. This is current legacy state, not the target DCR-facing API. The target model consumes shared DCR↔Tool contracts from `@flancer32/alarisa-dcr-contract`; the current slice has one fixed TDLib user identity.
- **Telegram capability layer** — owns operation semantics: `telegram.account.getMe` and `telegram.message.send`, input validation, dispatch, and normalized outcomes. It does not authorize callers.
- **TDLib adapter** — owns TDLib JSON commands and updates, client readiness, interactive authorization transitions, pending-message correlation with success, failure, deletion/loss, or timeout, and conversion between TDLib structures and capability-layer values.
- **Telegram Tool trusted configuration/session boundary** — owns application credentials and TDLib's local database/files state; it is neither Tool input nor a Tool result.
- **Trusted local CLI boundary** — contributes metadata-discovered `dcr:tool:telegram:authorize` in the `dcr:tool:telegram` namespace and resolves its command product only after explicit operator selection. It may collect phone, login-code, and 2FA values through TDLib's local interactive flow, but those values never enter a Tool request, a command argument, configuration, logs, or agent-visible output.
- **CLI lifecycle plugin** — participates in the TeqFW host lifecycle through `onStartup()` and `onShutdown()`. It owns no process status, signal handler, Container, or additional authority; shutdown closes the adapter and settles its pending work.
- **Test harness boundary** — keeps deterministic unit tests behind a fake TDLib boundary; runs real integration against Test DC with dedicated state; and, only for explicit Production acceptance, determines and verifies the authenticated Principal's Saved Messages target through trusted internal mechanics before invoking the public Tool operation. It is not a DCR transport and does not turn target discovery into a public Tool capability.
- **Shared DCR contract boundary** — supplies generic Operation ID, External Identity, protocol-neutral request, and Tool invocation contracts from `@flancer32/alarisa-dcr-contract`. The Tool must not define parallel versions or depend on `@flancer32/alarisa-dcr`, MCP, HTTP, CLI, or another transport implementation.

## Responsibility Boundaries

The Assistant selects an Operation ID and External Identity; DCR Runtime authorizes or rejects the complete request under the DCR Owner's policy before the Tool boundary. For this Tool, the DCR Owner is the represented Principal. The Telegram Tool trusted boundary resolves that External Identity as a Telegram Identity but never chooses or substitutes it. After authorization, it determines Telegram-specific compatibility and maps Telegram Identity → credential/session → adapter. In standalone development, the trusted local harness invokes the legacy facade directly; this does not define an authorization or integration protocol. A local operator may explicitly invoke `dcr:tool:telegram:authorize` only to prepare the current TDLib session; it is not an alternate operation-dispatch route.

## Remaining Non-Claims

The implementation fixes the legacy facade and DI component graph for this executable slice, but this document does not prescribe shared-contract DTOs, invocation method names, identity IDs, policy syntax, database beyond TDLib's local session persistence, or deployment topology.
