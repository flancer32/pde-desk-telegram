# Architecture Integration

- Path: `ctx/docs/architecture/integration.md`
- Changed: `20261016`

## Package Boundaries

- **`@flancer32/pde-sdk`** — shared type-only operation ID, descriptor Capability/Resource metadata, trusted Client context, Owner Resource Connection selector, and safe Desk Invocation contracts.
- **`@flancer32/pde-runtime`** — separate PDE Runtime that owns Owner authentication/Session, trusted Client identity, OAuth, current Delegation evaluation, and authorization. This Desk does not depend on Runtime implementation.
- **Telegram Desk** — resolves selected Owner Resource Connection, validates operation input, chooses technical adapter, executes, and returns safe outcome.
- **TDLib / Telegram User API** — user-connection integration; TDLib is the authority for Telegram protocol communication, authorization, synchronization, and local Telegram state.
- **Telegram Bot API** — bot-connection integration supplied through trusted configuration.
- **Runtime web boundary** — protects the package-owned Desk page and private setup API; it is not external Client protocol.

## Contract Rules

Shared SDK contracts must stay transport-neutral.
Desk must not duplicate generic access types or import Runtime source.
`resourceConnection` is passed separately from operation input and remains opaque to Client protocols.
Runtime must validate token, establish trusted Client context, and evaluate current Delegation before it forwards invocation to Desk; Desk receives only the safe authorization result and must not request/inspect an OAuth token or Owner Session.

Runtime protects `/desk/**` static resources and `/api/v1/desk/**` through its
resource-aware `DeskGuard`. The Telegram setup page and setup API remain
Principal-only; the Desk contributes the package-owned static source, QR/SSE
snapshot, and 2FA endpoints. Delegation editor resources, when registered by
the lifecycle, may also be loaded by an active Trusted Person through the
Runtime's actor-bound editor flow. The QR link is consumed only by a
server-side encoder; the browser receives an opaque revision and an image,
never the link/token.

The Telegram setup handlers order themselves after
`Pde_Runtime_Web_Handler_DeskGuard` and use only the opaque
`context.data.ownerSessionKey` for Principal setup APIs. They do not resolve or
implement a human guard, check session storage, or enforce CSRF. Runtime must
not name the Telegram handlers; the same ordering contract applies to future
Desk handlers.

For bounded `telegram.messages.send`, the lifecycle registers a same-origin ES web component with Runtime's protected editor registry. Runtime validates the target Desk Capability and loads the component into the Dashboard modal after creating an opaque, one-shot configuration session. The component receives no Client or Capability identifier. Its protected API validates the opaque session against the Runtime-provided Person-session key, lists safe chat labels, and submits selected stable chat IDs to Runtime's narrow completion service. Runtime owns the resulting Delegation replacement and audit record.

## Current Integration Fact

Current package can be composed in a trusted test host without Runtime.
That fact proves DI/operation behavior only, not target Client authorization or OAuth interoperability.

## Telegram Desk–TDLib Boundary

The Desk owns trusted typed configuration parsing and validation, selecting the Telegram profile, deriving TDLib filesystem paths, client creation, readiness, QR-only authorization-flow orchestration, server-side QR rendering, and lifecycle shutdown through its adapter boundary.
It validates Desk operation input and returns normalized safe outcomes.
It must not put storage paths, Telegram credentials, authorization keys, or reusable session material in public operation contracts or normal logs.

TDLib owns its persistent database format and schema, Telegram authorization keys and reusable session state, cached users/chats/messages and related internal state, downloaded and uploaded file state, locking and consistency, and protocol communication/synchronization with Telegram servers.
The Desk must not read, modify, migrate, interpret, or expose TDLib's internal database schema or filesystem layout.
The TDLib database and files directories are opaque trusted TDLib state, not application-managed database connections.

For `telegram.chat.list`, the adapter asks TDLib to load the main chat list and derives a bounded in-process view from `updateNewChat`, title, and position updates. This view is not a second source of truth or durable registry: TDLib remains authoritative and the view is discarded on close. Search uses TDLib `searchChats` over known chats; it is not a public-directory lookup.
History uses successive TDLib `getChatHistory` calls to assemble one normalized reverse-chronological page up to the requested limit.
A short non-empty provider batch is not exhaustion.
The next internal request uses the oldest accepted message as an exclusive cursor; an empty batch ends the available history.
Duplicate/cursor/newer messages are excluded, and unordered or non-advancing batches fail the whole read instead of looping or returning misleading partial success.
Every non-terminal batch must contribute at least one message, bounding the call count to the public limit plus one exhaustion probe.
No persistent Desk history cache is introduced.

PostgreSQL, `@teqfw/db` with any of its possible database backends, or another RDBMS may independently serve future host or application metadata, audit, or resource-registry needs.
They are outside the TDLib storage contract and must never be presented to TDLib as, adapted into, or used to replace its `databaseDirectory` or `filesDirectory` filesystem paths.

## Canonical TDLib Storage Contract

The plugin uses one trusted configuration key, `PDE_DESK_TELEGRAM__TDLIB_DIRECTORY`.
The plugin will derive an active profile from `USE_TEST_DC`, then pass two distinct paths to TDLib:

```text
TDLIB_DIRECTORY/
├── test-dc/
│   ├── database/
│   └── files/
└── production/
    ├── database/
    └── files/
```

`USE_TEST_DC=true` selects `<root>/test-dc/database` and `<root>/test-dc/files`.
`USE_TEST_DC=false` selects `<root>/production/database` and `<root>/production/files`.
`TDLIB_DIRECTORY` is a logical trusted root, not a value passed as both TDLib path options.
Test DC and Production never resolve to the same profile path or reuse/copy state across profiles. The plugin creates the selected database/files subtree lazily with private directory permissions. Migration from prior layouts is destructive and explicit; startup does not delete or merge arbitrary old state.

The host may realize these paths through local disks, persistent volumes, symlinks, bind mounts, or container volume mappings.
That deployment topology remains outside the Desk; the host must provision writable paths and preserve profile separation.

QR links/tokens, API credentials, login codes, 2FA passwords, Owner-session
data, and private storage paths are secrets. They must not appear in browser
assets, URLs, browser storage, logs, audit records, JSON, SSE, fixtures, or
documentation examples. Telegram QR lifetime is an acceptance measurement,
not a guaranteed product property.
