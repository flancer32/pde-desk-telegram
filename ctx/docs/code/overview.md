# Code Overview

- Path: `ctx/docs/code/overview.md`
- Changed: `20260820`

## Current Code Boundary

The package contains native ESM TeqFW components and CLI command products under `src/`, with separate Node.js tests under `test/`. `types.d.ts` owns Telegram-specific public/component types only; shared DCR↔Tool types belong to `@flancer32/alarisa-dcr-contract`.

## Source Structure

- `src/Api/Tool.mjs` — public DI-resolved Tool facade.
- `src/Service/Tool.mjs` — operation descriptors, validation, dispatch, and outcome wrapping.
- `src/Service/Telegram.mjs` — capability-level normalization.
- `src/Adapter/Tdlib.mjs` — TDLib client creation, authorization readiness, command calls, update correlation, and cleanup.
- `src/Bridge/Tdl.mjs` — lazy Node.js bridge configuration for `tdl` and `prebuilt-tdlib`.
- `src/Config.mjs` — typed `@teqfw/cfg` namespace projection.
- `src/Lifecycle.mjs` — TeqFW CLI plugin with `onStartup()`/`onShutdown()` adapter cleanup.
- `src/Cli/Command/Telegram/Authorize.mjs` — finite `dcr:tool:telegram:authorize` command product in the `dcr:tool:telegram` namespace; trusted local interactive authorization, not a Tool operation.

All DI-managed source modules use explicit canonical `__deps__`, default factory exports, native `.mjs`, and English comments. No custom container, global Telegram client, arbitrary TDLib gateway, or package-owned executable bootstrap exists. CLI modules are addressed through DI; source code must not import `@teqfw/cli/src/**`.

## Code Invariants

- Public Tool input contains no credentials, session paths, tokens, or Principal selector. The current executable legacy contract has no identity selector because it supports one TDLib user identity. A shared-contract External Identity is non-secret and DCR-authorized; Telegram-specific identity mapping remains Tool-owned.
- `telegram.message.send` accepts only a stable integer chat identifier and non-empty plain text.
- JavaScript-safe lossless Telegram identifiers are normalized to strings.
- Public success requires final message identity, target chat, sender user ID, and exact text from correlated TDLib evidence.
- Unknown operations, invalid input, malformed adapter results, and unready sessions are deterministic failures.
- A timeout is `uncertain` and never automatically retries.
- CLI command descriptors live only in `package.json` metadata. The command product repeats its descriptor identity/input shape, uses the colon-separated `dcr:tool:telegram` namespace, has finite `async execute(context)`, and delegates process status and shutdown to TeqFW CLI.
- Lifecycle cleanup is idempotent at the adapter boundary and is requested from `onShutdown()` only; command code does not close the adapter independently.
- A CLI component that needs application-root, working-directory, argv, or dotenv facts depends on immutable `TeqFw_Cli_Config$`; it does not introduce duplicate cfg keys for those runtime facts.
- `testBotToken` is an optional secret test credential read only through the typed configuration projection. It is neither an External Identity nor public Tool input, and no current source uses it for Bot API calls.
