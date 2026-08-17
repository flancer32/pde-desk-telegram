# Code Overview

- Path: `ctx/docs/code/overview.md`
- Changed: `20260817`

## Current Code Boundary

The package contains native ESM TeqFW components under `src/`, a local host authorization command under `bin/`, and separate Node.js tests under `test/`. `types.d.ts` is the package ambient map for public component and outcome contracts.

## Source Structure

- `src/Api/Tool.mjs` — public DI-resolved Tool facade.
- `src/Service/Tool.mjs` — operation descriptors, validation, dispatch, and outcome wrapping.
- `src/Service/Telegram.mjs` — capability-level normalization.
- `src/Adapter/Tdlib.mjs` — TDLib client creation, authorization readiness, command calls, update correlation, and cleanup.
- `src/Bridge/Tdl.mjs` — lazy Node.js bridge configuration for `tdl` and `prebuilt-tdlib`.
- `src/Config.mjs` — typed `@teqfw/cfg` namespace projection.
- `src/Lifecycle.mjs` — TeqFW CLI lifecycle participant for adapter cleanup.
- `bin/telegram-authorize.mjs` — trusted local interactive authorization host; not a production server or a Tool operation.

All DI-managed source modules use explicit canonical `__deps__`, default factory exports, native `.mjs`, and English comments. No custom container, global Telegram client, or arbitrary TDLib gateway exists.

## Code Invariants

- Public Tool input contains no credentials, session paths, account selector, or Principal selector.
- `telegram.message.send` accepts only a stable integer chat identifier and non-empty plain text.
- JavaScript-safe lossless Telegram identifiers are normalized to strings.
- Public success requires final message identity, target chat, sender user ID, and exact text from correlated TDLib evidence.
- Unknown operations, invalid input, malformed adapter results, and unready sessions are deterministic failures.
- A timeout is `uncertain` and never automatically retries.
