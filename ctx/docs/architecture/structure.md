# Architecture Structure

- Path: `ctx/docs/architecture/structure.md`
- Changed: `20260817`

## Current Boundary

No runtime architectural blocks are implemented yet. The following are responsibility boundaries derived from the accepted product scope and must not be treated as source modules or final component names.

## First-Iteration Architectural Blocks

- **Tool-operation boundary** — exposes implemented operations and accepts one operation plus operation-specific input. It has no transport requirement and is independently runnable without DCR.
- **Telegram capability layer** — owns operation semantics: `telegram.account.getMe` and `telegram.message.send`, input validation, dispatch, and normalized outcomes.
- **TDLib adapter** — owns TDLib JSON commands and updates, client readiness, interactive authorization transitions, and conversion between TDLib structures and capability-layer values.
- **Trusted configuration/session boundary** — owns application credentials and TDLib's local database/files state; it is neither tool input nor a tool result.
- **Test harness boundary** — supplies explicit local configuration and controlled test data for opt-in real integration and acceptance execution. It is not a DCR transport.
- **Future DCR adapter boundary** — invokes the tool-operation boundary after future authorization; the current package does not define that protocol.

## Responsibility Boundaries

The Assistant selects an intended action; the standalone tool validates and executes the two exposed operations under the temporary allow-all rule; the Telegram execution boundary performs the external action; Telegram remains the owner of external account and message state. No block may acquire authority merely by being introduced.

## Current Non-Claims

This document does not choose exact JavaScript signatures, a class layout, DI component graph, public transport, database beyond TDLib's local session persistence, or deployment topology. Those choices must preserve the stated boundaries.
