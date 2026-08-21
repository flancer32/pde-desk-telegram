# Architecture Decisions

- Path: `ctx/docs/architecture/decisions.md`
- Changed: `20260821`

## Telegram Desk is an execution module

- Decision: package represents Owner Telegram Resources and executes declared Telegram Capabilities.
- Rejected: making it Runtime, global authorization service, OAuth component, AI assistant, or MCP tool.
- Consequence: Runtime stays the source of Owner Session, Client access, Delegation, and audit decisions.

## Runtime authorization precedes Desk execution

- Decision: deployed Runtime validates access token, establishes trusted Client context, and evaluates current Owner Delegation before Desk invocation.
- Rejected: Desk-local permission evaluation, allow-all facade, or direct external protocol path.
- Consequence: Telegram compatibility remains an execution concern after authorization.

## Owner Resource selector remains non-secret and non-authorizing

- Decision: shared `resourceConnection` identifies Owner Resource Connection through Desk Invocation.
- Rejected: treating it as Client identity, access token, Delegation, credential profile, or implicit default/fallback.
- Consequence: Resource execution selection cannot grant or broaden access.

## Current direct facade is compatibility scaffolding

- Decision: preserve two-argument direct facade only for trusted local harness compatibility.
- Consequence: it does not become target Runtime transport/access contract.

## Send outcomes remain evidence-based

- Decision: TDLib send succeeds only after correlated terminal evidence; timeout is uncertain.
- Consequence: package never automatically resends ambiguous external effects.

## Real verification remains explicit

- Decision: deterministic unit tests use fake boundaries; Test DC integration and Production acceptance are opt-in and separate.
- Consequence: skipped real Telegram checks are recorded as unexecuted, not passing.
