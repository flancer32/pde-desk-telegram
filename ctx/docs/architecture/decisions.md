# Architecture Decisions

- Path: `ctx/docs/architecture/decisions.md`
- Changed: `20261018`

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

## TDLib root uses deterministic profile subtrees

- Decision: one trusted `PDE_DESK_TELEGRAM__TDLIB_DIRECTORY` logical root derives `test-dc/database`, `test-dc/files`, `production/database`, and `production/files` from `USE_TEST_DC`.
- Rejected: two independent public `DATABASE_DIRECTORY` and `FILES_DIRECTORY` keys, because they can accidentally mix profiles or assign the wrong storage role.
- Consequence: the adapter creates the selected subtree and passes the two derived, distinct filesystem paths to TDLib. Test DC and Production remain separate. Migration is destructive and requires an explicit operator or migration action; ordinary startup does not remove arbitrary paths.

## TDLib storage remains filesystem-backed opaque state

- Decision: TDLib owns its database/files state and receives filesystem paths; the Desk does not inspect, migrate, or expose TDLib internals.
- Rejected: replacing, adapting, or proxying TDLib `databaseDirectory` or `filesDirectory` through PostgreSQL, `@teqfw/db` with any database backend, or another RDBMS.
- Consequence: a database may be an independent future host/application store for its own metadata, audit, or registry, but it is never a TDLib storage backend.

## Owner QR setup belongs to the Desk, authentication belongs to Runtime

- Decision: Runtime protects `/desk/**` and `/api/v1/desk/**` with the Owner Session and CSRF boundary; Telegram Desk owns the TDLib QR/2FA state machine and private QR rendering.
- Rejected: exposing Telegram setup through OAuth, delegated MCP operations, Owner authentication internals, a CLI fallback, or an external QR service.
- Consequence: the Desk handler orders itself after the Runtime Owner guard and receives only an opaque Owner-session key, safe request decisions, and no session storage, OAuth token, Client identity, Delegation policy, or credential. Neither side names or resolves the other side's guard component.

## One active QR transaction

- Decision: one active Owner-bound QR transaction owns a bounded TTL, monotonic opaque QR revision, SSE subscribers, and terminal cleanup.
- Consequence: replacement, expiry, cancellation, shutdown, failure, and success clear the QR link and private input; reconnect receives only a safe snapshot.

## Reactions require a separate explicit read (2026-10-18)

- Decision: `telegram.chat.history` and `telegram.message.get` exclude reaction fields even when TDLib provides snapshot aggregates. Only `telegram.message.reactions` returns non-paid reaction counts and optional emoji/custom emoji breakdowns under its existing separate Capability.
- Reason: TDLib history/message reads can omit reaction metadata despite existing server reactions; allowing network loading does not force a refresh of cached aggregates. In a live 24-hour scan, separate reads found 39 reacted messages while the initial history exposed reaction metadata for only one. The exact cache/update event behind that initial state remains unproven.
- Rejected: retaining optional snapshot reactions or a presence flag as a candidate filter, silently refreshing all reactions during ordinary message reads, or translating provider failures into zeros.
- Consequence: this changes the public output contract. Per-message failures retain `status: failed` and `error`, with `totalCount: -1` as an unknown sentinel; successful counts are non-negative. Consumers exclude failures from ranking and report incomplete coverage. Checking all message IDs is necessary but does not guarantee success: the live scan also returned 154 `MSG_ID_INVALID` list errors. Paid reactions remain excluded and no atomic snapshot is promised.
- Authority/security: existing Runtime enforcement and `telegram.reactions.read` remain unchanged. Reads do not send messages or alter read/view state or reactions. No additional store, background work or credentials are exposed.
- Evidence: [investigation and superseded candidate workflow](../../../investigations/reactions-v1.md). Migration obligations are recorded in [migration overview](migration/overview.md).
