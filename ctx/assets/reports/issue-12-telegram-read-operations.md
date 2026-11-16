# Issue #12: Telegram Read and Discovery Operations

- Resolver: `flancer32/pde-desk-telegram`
- Status: implementation complete; commits and live issue confirmation are recorded in GitHub.

## Delivered

Replaced the prior public catalog with exactly seven read-only Resource Operations: `get_me`, `get_peer`, `find_peers`, `list_dialogs`, `list_messages`, `get_messages` and `search_messages`. `get_me` remains the only Default Exposition. Removed the prior codes and schemas without aliases or migration behavior.

The mtcute port now resolves canonical peers, discovers contact/name/username matches, returns bounded dialogs and history, retrieves messages by ID, and uses peer or global search. Results are SDK-independent projections; messages preserve text and signal non-text content with `hasNonText`. PDE execution outcomes distinguish pre-dispatch refusal, successful reads and sanitized provider failures, all with `effects: none`.

Pagination uses opaque, one-use in-memory cursors bound to operation, parameters, account and Session revision. Cursors expire after 15 minutes, clear on detach, and never expose provider offsets or peer access context. Dialog filtering bounds each provider page and may return an empty page with a continuation.

## Verification

- `node --test test/unit/Adapter.test.mjs test/unit/MtcuteClientPort.test.mjs test/unit/Session.test.mjs test/unit/application.test.mjs` — passed.
- `node --test test/plugin/Resolution.test.mjs` — passed; exercises Desk Web Resource composition and evidence-bearing execution.
- `npm run typecheck` — passed.
- `npm run build:web` — passed.
- `adsm-ctx validate` — passed; context schema 0.8, zero errors and warnings.
- The global `teqfw-esm-validator` was also attempted. It reports rule violations in the changed modules; the unmodified `Models.mjs` and `Cli/Plugin.mjs` also fail its existing header/JSDoc checks. This validator is not wired into package scripts, and the package currently defines no `check:esm` or `check:topology` scripts.
- No live Telegram account, real login, message action or deployment was used.

## Limits and migration

Contact discovery is limited to mtcute's account contacts plus exact public username resolution. Telegram global search is provider-dependent and may be capped around 10,000 results; it is not an exhaustive archive. Unavailable peers or provider errors fail visibly rather than returning empty results.

No Telegram Resource-local allow/deny policy, Core protocol change, write Operation, storage reset or migration was added. Existing Desk Operation Policies may not match the replacement catalog; the Person owns the later clean installation. No dependencies were added or updated.

Implementation commit: [35e2299](https://github.com/flancer32/pde-desk-telegram/commit/35e2299).
