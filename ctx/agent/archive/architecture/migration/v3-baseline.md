# PDE v3 Migration Baseline

- Path: `ctx/agent/archive/architecture/migration/v3-baseline.md`
- Changed: `20261113`

## Authority and observed baseline

The accepted product and architecture overviews govern this migration. This record is a source map, not a claim of completed v3 implementation. On inspection, `main` and `origin/v2` both point to `d10931b`; `origin/v1` points to `4fd382a` and `origin/v0.x` to `73ab307`. Preserve those branches. The existing migration overview records the prior v2 audit; its SDK/PRT/Hub authority model and its implementation plan are historical, not v3 authority.

At baseline, `package.json` used `@flancer32/pde-sdk-core`, `@flancer32/pde-sdk-desk`, `@mtcute/web@0.32.3`, TeqFW DI and Web. README, package skill, types, tests and several context documents then described v2; consult current source and reports for subsequent progress.

## Implementation map

| Source | Treatment | Practical boundary |
| --- | --- | --- |
| `src/Session.mjs` | Adapt | Retain bounded ID/name/chat/message projection, validation, cursor lifecycle and session fencing. Replace send's SDK v1 `deadline`/`signal` assumptions and review mtcute retry behavior before effects work. Do not add PDE replay protection. |
| `src/Adapter.mjs` | Replace contract; reuse schemas and validators | Six current codes are useful. Replace `describe`/`subscribe`/`isAvailable`/`invoke`, SDK policy and chatId membership restrictions with v3 Operations, JSON Schema Definitions and explicit results. Code permissions do not filter chat IDs. |
| `web/connect.mjs`, `web/authorization.mjs` | Adapt | Reuse mtcute setup, local callbacks and exclusive client lifetime where justified; keep setup secrets out of shared infrastructure and diagnostics. |
| `web/preferences.mjs`, `web/setup.mjs` | Adapt | Reuse local storage and setup controls, but initialize restoration from Resource application lifecycle independently of route visits. Preserve meaningful distinction between close, reconnect intent and logout. Reassess old retry policy against simple fail-fast behavior. |
| `web/init.mjs`, `src/Cli/Plugin.mjs`, `types.d.ts` | Replace or adapt | Remove PRT bootstrap and SDK v1 surface. Compose and deliver the standalone app and its needed ESM/WASM assets. |
| `test/unit`, `test/browser`, `test/plugin`, `test/package` | Adapt selectively | Keep controlled Telegram, normalization and lifecycle fixtures; replace SDK v1 and PRT assumptions. Use focused composition, asset, outcome and release checks. No broad E2E or live Telegram. |
| README, package skill, context | Update in slices | Clearly distinguish observed behavior and accepted target. Remove stale active PRT/Hub and chat restriction instructions as their consumers migrate. |

## Current v3 integration

`pde-desk-api/types.d.ts` defines `ResourceAdapter.operations`, each containing a stable `code`, a Definition and `execute(args, context)`. Context contains `invocationId` for correlation and immutable `consumer` identity `{gateId, accountId, consumerAccessId}` verified from Wire; neither is an independent authorization grant or idempotency key. Promise support alone does not coordinate delayed Person confirmation with a fresh Core Policy check. Definitions use `urn:pde:definition:json-schema:1`, JSON Schema 2020-12, `description`, `inputSchema`, optional `outputSchema`, title, annotations and timeout. Executors validate inputs and return `execution-success`, `execution-error`, `not-executed` or `unknown-outcome` with explicit evidence. `not-executed` requires Desk origin and `effects: none`; unknown outcome cannot claim none. Exceptions do not establish nonexecution.

Echo `web/application.mjs` exports `adapters`, `defaultExposition` and `presentation`; its `web/resource.mjs` and `web/definition.mjs` provide operations and definitions. The app supplies `presentation.mount` and a route renderer with bounded Desk capabilities and readiness; its delivery layer serves the Desk Web template and resource application mapping. Follow the five routes About, Dashboard, Connect, Settings and Monitor, adapting content rather than copying Echo-specific behavior. Reference `pde-desk-echo/src/Server/Delivery.mjs`, CLI and DI composition, manifest and delivery tests. Desk Web/Core own attachment, Policy and related administrative infrastructure.

## Slice boundaries and deployment

First create a standalone Desk that starts without Telegram or Office; then adapt the client/session lifecycle; then migrate `get_me`, four read operations and finally send. `get_me` is the sole Default Exposition. Preserve canonical string IDs, bounded pagination, locally scoped cursors, safe projections and text-only history. Search and list descriptions must identify account-wide discovery. Validate arguments before provider interaction. For sending, a single Resource dispatch with confirmed provider acknowledgment may produce success; pre-dispatch refusal may be `not-executed`; ambiguous effects are `unknown-outcome`, with no automatic retry, queue or restart replay. Reassess the existing 128-invocation tracking and mtcute internals against these requirements rather than assuming they are v3 replay protection.

Prepare, but do not run, a manually dispatched deployment workflow for `https://telegram.the.desk.pde.network/` on Echo's server using an independent installation, service, origin, storage and configuration. Do not assume an available port or existing service; make unknown listener and host setup explicit. No server, DNS, proxy, Echo installation or data changes are authorized. Real Telegram login, sending and live deployment require separate explicit permission. Controlled checks establish only their tested local behavior.
## mtcute source evidence

The npm `@mtcute/core@0.32.3` archive's `highlevel/methods/messages/send-text.js` generates one `randomId` per `sendText` call and includes it in `messages.sendMessage`. `network/network-manager.js` can repeat the same message on data-center migration or auth re-export; this is provider transport behavior, not a second Resource `sendText` call. `sendText` can fail during preparation, provider request or later response processing, so a generic rejection cannot prove no send. The source inspection does not prove Telegram's live behavior or exactly-once delivery. Recheck this evidence when changing mtcute versions.
