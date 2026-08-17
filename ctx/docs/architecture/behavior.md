# Architecture Behavior

- Path: `ctx/docs/architecture/behavior.md`
- Changed: `20260817`

## Current State

There is no implemented runtime flow: `src/` contains only a directory marker. The behavior below is the accepted product flow that future architecture must realize; it is not a description of existing code.

## Required Request Flow

1. A trusted caller supplies a normalized request for a granted capability.
2. The execution boundary verifies that the request has an explicit target, final content, and request identity.
3. Recipient information is resolved without guessing.
4. Telegram-specific validation completes before the external side effect.
5. The tool performs the action through the Principal's personal Telegram session.
6. The tool returns an explicit structured success or failure outcome.

The exact ingress and adapter steps are open because the DCR Runtime contract does not yet exist.

## Failure And Recovery

- Missing or ambiguous recipient: stop before sending and return failure.
- Missing final content or invalid request identity: stop before sending and return failure.
- Credential or session exposure risk: never log, return, or persist the sensitive value in an agent-visible area.
- Confirmed success followed by retry: return or reuse the known outcome without silently sending another message.
- Uncertain external outcome: recovery behavior must be decided with explicit replay semantics before implementation.

## Product Dependency

These flows refine the product lifecycle in `ctx/docs/product/use-cases.md`; they do not create new product behavior. Any new flow, durable state owner, or external boundary must be documented and approved first.
