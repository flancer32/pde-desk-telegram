# Architecture Structure

- Path: `ctx/docs/architecture/structure.md`
- Changed: `20260817`

## Current Boundary

No runtime architectural blocks are implemented yet. The following are responsibility boundaries derived from the accepted product scope and must not be treated as source modules or final component names.

## Candidate Architectural Blocks

- **Request boundary** — receives a normalized request that already has an explicit target, final text, request identity, and granted capability context.
- **Capability execution boundary** — coordinates Telegram-specific validation and execution without interpreting natural-language intent.
- **Recipient mapping boundary** — resolves configured aliases or peer references without guessing or silently substituting a target.
- **Session boundary** — keeps the personal Telegram user session and credentials inside the trusted execution side.
- **Outcome and replay boundary** — returns structured results and protects confirmed successful requests from silent duplication.
- **DCR adapter boundary** — future integration point for a common DCR Runtime contract.

## Responsibility Boundaries

The agent selects an intended action; the trusted runtime or standalone tool verifies that the request is allowed; the Telegram execution boundary performs the external action; Telegram remains the owner of external account and message state. No block may acquire authority merely by being introduced.

## Current Non-Claims

This document does not choose a transport, database, class layout, DI component graph, or deployment topology. Those are open until the relevant product and architecture decisions are approved.
