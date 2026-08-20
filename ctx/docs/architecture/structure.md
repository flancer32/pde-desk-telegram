# Architecture Structure

- Path: `ctx/docs/architecture/structure.md`
- Changed: `20260820`

## Current Boundary

The first executable runtime slice implements the following responsibility boundaries. The names below describe responsibilities and public contracts; they are not a promise that every boundary maps to one source module.

## First-Iteration Architectural Blocks

- **Tool-operation boundary** — authoritatively declares machine-readable descriptors for implemented operations and accepts one declared operation plus validated operation-specific input. The target model includes selected non-secret identity context; the current slice has one fixed TDLib user identity. It has no transport requirement, is independently runnable without DCR, does not authorize callers, and is not a raw adapter gateway.
- **Telegram capability layer** — owns operation semantics: `telegram.account.getMe` and `telegram.message.send`, input validation, dispatch, and normalized outcomes. It does not authorize callers.
- **TDLib adapter** — owns TDLib JSON commands and updates, client readiness, interactive authorization transitions, pending-message correlation with success, failure, deletion/loss, or timeout, and conversion between TDLib structures and capability-layer values.
- **Trusted configuration/session boundary** — owns application credentials and TDLib's local database/files state; it is neither tool input nor a tool result.
- **Trusted local CLI boundary** — contributes metadata-discovered `dcr:tool:telegram:authorize` in the `dcr:tool:telegram` namespace and resolves its command product only after explicit operator selection. It may collect phone, login-code, and 2FA values through TDLib's local interactive flow, but those values never enter a Tool request, a command argument, configuration, logs, or agent-visible output.
- **CLI lifecycle plugin** — participates in the TeqFW host lifecycle through `onStartup()` and `onShutdown()`. It owns no process status, signal handler, Container, or additional authority; shutdown closes the adapter and settles its pending work.
- **Test harness boundary** — keeps deterministic unit tests behind a fake TDLib boundary; runs real integration against Test DC with dedicated state; and, only for explicit Production acceptance, determines and verifies the authenticated Principal's Saved Messages target through trusted internal mechanics before invoking the public Tool operation. It is not a DCR transport and does not turn target discovery into a public Tool capability.
- **Future DCR adapter boundary** — invokes the tool-operation boundary after future authorization; the current package does not define that protocol.

## Responsibility Boundaries

The Assistant selects an intended action and Telegram Identity; the DCR Center authorizes or rejects the complete request before the Tool boundary in the integrated model. The Tool resolves but never chooses or substitutes that identity. In standalone development, the trusted local harness invokes declared Tool operations directly because the package has no authorization layer. A local operator may explicitly invoke `dcr:tool:telegram:authorize` only to prepare the current TDLib session; it is not an alternate operation-dispatch route. The Telegram execution boundary performs the external action; Telegram remains the owner of external account and message state. No block may acquire authority merely by being introduced.

## Remaining Non-Claims

The implementation fixes the public Tool contract and DI component graph for this executable slice, but this document does not prescribe a future DCR transport, authorization protocol, database beyond TDLib's local session persistence, or deployment topology. Those future choices must preserve the stated boundaries.
