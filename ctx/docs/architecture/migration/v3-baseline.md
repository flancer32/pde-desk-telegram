# PDE v3 Resource Integration

- Path: `ctx/docs/architecture/migration/v3-baseline.md`
- Changed: `20261125`

The [product scope](../../product/overview.md), [architecture](../overview.md), and [Resource contract](v3-resource-contract.md) define the current target. This integration route is required reading for migration work. The [historical migration audit](../../../agent/archive/architecture/migration/v3-baseline.md) records prior source and implementation evidence; it is not authority for the current target.

`@flancer32/pde-desk-api` defines `ResourceAdapter.operations`, each with a stable `code`, Definition and `execute(args, context)`. Execution context contains `invocationId` for correlation and immutable Consumer authority identity `{gateId, accountId, consumerId}` verified from Wire. `consumerId` is the stable Consumer UUID; these values are descriptive authority context, not credentials, an authorization grant or an idempotency key. Promise support alone does not coordinate delayed Person confirmation with a fresh Core Policy check.

Definitions use `urn:pde:definition:json-schema:1`, JSON Schema 2020-12, `description`, `inputSchema`, optional `outputSchema`, title, annotations and timeout. Executors validate inputs and return `execution-success`, `execution-error`, `not-executed` or `unknown-outcome` with explicit evidence. `not-executed` requires Desk origin and `effects: none`; unknown outcome cannot claim none. Exceptions do not establish nonexecution.

Compose the standalone application through Desk Web and the public Resource Adapter. Shared infrastructure owns Desk identity, attachment, trust, Consumer enrollment, Policies, Wire and routing. Telegram Resource owns client/session lifecycle, local setup, Operation definitions, validation and results. The current read-only catalog is `get_me`, `get_peer`, `find_peers`, `list_dialogs`, `list_messages`, `get_messages` and `search_messages`; Default Exposition remains `get_me`. This slice replaces the prior MVP catalog without aliases or migration. Historic Desk Policies are not migrated or transferred to the clean installation; new Consumer authority follows the current contract. Resource storage is independent and a full reinstall may require Telegram configuration and sign-in again. No per-chat Consumer filter or historical PDE replay subsystem is required by this target.

Use controlled checks for the affected behavior and respect the separate authorization required for real Telegram login, sending and live deployment. Browser suspension and uncertain effect outcomes must remain visible; no Resource-level automatic resend follows a lost acknowledgment.
