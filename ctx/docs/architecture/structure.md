# Architecture Structure

- Path: `ctx/docs/architecture/structure.md`
- Changed: `20260817`

## Current Boundary

No runtime architectural blocks are implemented yet. The following are responsibility boundaries derived from the accepted product scope and must not be treated as source modules or final component names.

## First-Iteration Architectural Blocks

- **Tool-operation boundary** — authoritatively declares machine-readable descriptors for implemented operations and accepts one declared operation plus validated operation-specific input. It has no transport requirement, is independently runnable without DCR, does not authorize callers, and is not a raw TDLib gateway.
- **Telegram capability layer** — owns operation semantics: `telegram.account.getMe` and `telegram.message.send`, input validation, dispatch, and normalized outcomes. It does not authorize callers.
- **TDLib adapter** — owns TDLib JSON commands and updates, client readiness, interactive authorization transitions, pending-message correlation with success, failure, deletion/loss, or timeout, and conversion between TDLib structures and capability-layer values.
- **Trusted configuration/session boundary** — owns application credentials and TDLib's local database/files state; it is neither tool input nor a tool result.
- **Test harness boundary** — keeps deterministic unit tests behind a fake TDLib boundary; runs real integration against Test DC with dedicated state; and, only for explicit Production acceptance, determines and verifies the authenticated Principal's Saved Messages target through trusted internal mechanics before invoking the public Tool operation. It is not a DCR transport and does not turn target discovery into a public Tool capability.
- **Future DCR adapter boundary** — invokes the tool-operation boundary after future authorization; the current package does not define that protocol.

## Responsibility Boundaries

The Assistant selects an intended action; the DCR Center authorizes or rejects it before the Tool boundary in the integrated model. In standalone development, the trusted local harness invokes declared Tool operations directly because the package has no authorization layer. The Telegram execution boundary performs the external action; Telegram remains the owner of external account and message state. No block may acquire authority merely by being introduced.

## Current Non-Claims

This document does not choose exact JavaScript signatures, a class layout, DI component graph, public transport, database beyond TDLib's local session persistence, or deployment topology. Those choices must preserve the stated boundaries.
