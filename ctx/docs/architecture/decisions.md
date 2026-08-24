# Architecture Decisions

- Path: `ctx/docs/architecture/decisions.md`
- Changed: `20260824`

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

## Proposed TDLib root uses deterministic profile subtrees

- Decision: a future approved configuration change will use one trusted `PDE_DESK_TELEGRAM__TDLIB_DIRECTORY` logical root and derive `test-dc/database`, `test-dc/files`, `production/database`, and `production/files` from `USE_TEST_DC`.
- Rejected: two independent public `DATABASE_DIRECTORY` and `FILES_DIRECTORY` keys, because they can accidentally mix profiles or assign the wrong storage role.
- Consequence: the future adapter must pass the two derived, distinct filesystem paths to TDLib and ensure Test DC and Production do not resolve to a shared profile path.
- Status: proposed only; the current implementation still uses the existing two-key configuration.

## TDLib storage remains filesystem-backed opaque state

- Decision: TDLib owns its database/files state and receives filesystem paths; the Desk does not inspect, migrate, or expose TDLib internals.
- Rejected: replacing, adapting, or proxying TDLib `databaseDirectory` or `filesDirectory` through PostgreSQL, `@teqfw/db` with any database backend, or another RDBMS.
- Consequence: a database may be an independent future host/application store for its own metadata, audit, or registry, but it is never a TDLib storage backend.
