# Architecture State

- Path: `ctx/docs/architecture/state.md`
- Changed: `20261018`

## Package-Owned State

- **Typed configuration** — Telegram connection settings projected from `PDE_DESK_TELEGRAM`; configuration values themselves are not a durable package store.
- **TDLib client and pending correlation** — client references, authorization/readiness coordination, and pending-send correlation are package-managed ephemeral process state.
- **Known-chat view** — ephemeral TDLib-update-derived chat DTOs and main-list positions, rebuilt from TDLib updates/load requests and discarded on adapter close.
- **Explicit Resource-connection bindings** — in-memory mapping from opaque `resourceConnection` to user/bot adapter capability; no discovery, persistence, default, or fallback.
- **Execution outcome** — safe normalized account/message result, failure, or uncertainty.
- **Pending send correlation** — ephemeral chat/temporary-message mapping removed on success, failure, deletion/loss, timeout, or close.
- **Acceptance evidence** — trusted harness account, verified Saved Messages chat, unique marker, final message identity, and cleanup diagnostic.
- **Owner QR transaction** — one active Owner-bound ephemeral flow with TTL, current private QR link, monotonic revision, safe state, SSE listeners, and terminal cleanup.

## Ownership Boundaries

Runtime owns PDE Owner Session, Client/OAuth access, Delegation, and audit truth.
`@flancer32/pde-sdk` owns generic Resource Connection and invocation types.
Telegram Desk owns Telegram Resource Connection resolution, credential/session use, compatibility, and execution.
Telegram owns external account/message state.

## State Authority

Telegram owns actual message/reaction state. TDLib owns the durable Telegram authorization/session and its local message state; its cached reaction aggregates are not a completeness or freshness guarantee. Reaction facts exposed to consumers come only from the explicit reaction operation, with unknown failures distinguished from confirmed counts.
Its opaque trusted filesystem state includes its internal database/schema, authorization keys and reusable session material, Telegram caches, media/file state, and locking/consistency data.
The Desk neither interprets nor exposes this state.
The Runtime Owner Session is authoritative for the opaque Owner key used to
bind the web transaction; the Desk never receives session storage or a raw
session ID.
Package-owned state is typed configuration and ephemeral runtime coordination only.
There is no package-owned Resource registry, token store, Delegation store, or audit store.

`PDE_DESK_TELEGRAM__TDLIB_DIRECTORY` makes TDLib's durable state deterministically profile-scoped under `test-dc/{database,files}` or `production/{database,files}`. The selected subtree is created lazily by the plugin with private directory permissions; old state is not merged or deleted automatically.
No database selected through `@teqfw/db`, nor any other package-owned or host database, can own or back this TDLib state.

## Change Discipline

Adding a package-owned durable database, durable request record, Resource registry, session store beyond TDLib, recipient mapping, or audit store is a new architecture decision requiring human approval; it is not an implementation detail of TDLib integration.
