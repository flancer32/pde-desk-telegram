# Code Overview

- Path: `ctx/docs/code/overview.md`
- Changed: `20260821`

## Current Code Boundary

The package contains native ESM TeqFW components and CLI command products under `src/`, with separate Node.js tests under `test/`. `types.d.ts` owns Telegram-specific public/component types only; shared PDE↔Desk types belong to `@flancer32/pde-sdk`.

The source package does not implement PDE Owner authentication/Session, trusted Client identity, OAuth, Delegation, or audit.
In deployed integration Runtime validates token, establishes trusted Client context, and evaluates current Delegation before calling the Desk; direct local facade use is trusted setup/test scaffolding only.

## Source Structure

- `src/Api/Desk.mjs` — public DI-resolved Desk facade.
- `src/Service/Desk.mjs` — operation descriptors, validation, dispatch, and outcome wrapping.
- `src/Service/Telegram.mjs` — Resource Connection-aware capability normalization.
- `src/Service/ResourceConnectionRouter.mjs` — ephemeral explicit Resource Connection binding and capability routing.
- `src/Adapter/BotApi.mjs` — minimal Bot API `getMe`/`sendMessage` adapter over built-in `fetch`.
- `src/Adapter/Tdlib.mjs` — TDLib client creation, authorization readiness, command calls, update correlation, and cleanup.
- `src/Bridge/Tdl.mjs` — lazy Node.js bridge configuration for `tdl` and `prebuilt-tdlib`.
- `src/Config.mjs` — typed `@teqfw/cfg` namespace projection.
- `src/Lifecycle.mjs` — TeqFW CLI plugin with `onStartup()`/`onShutdown()` adapter cleanup.
- `src/Cli/Command/Telegram/Authorize.mjs` — finite `pde:desk:telegram:authorize` command product in the `pde:desk:telegram` namespace; trusted local interactive authorization, not a Desk operation.

All DI-managed source modules use explicit canonical `__deps__`, default factory exports, native `.mjs`, and English comments. No custom container, global Telegram client, arbitrary TDLib gateway, or package-owned executable bootstrap exists. CLI modules are addressed through DI; source code must not import `@teqfw/cli/src/**`.

## Code Invariants

- Canonical Desk Invocation contains selected non-secret Owner Resource Connection (`resourceConnection`) and Runtime-created safe authorization result separately from public operation input. Neither is a raw access token, credential, Owner Session, or Client-supplied Delegation. The two-argument legacy facade is transitional only.
- Every descriptor supplies stable Capability/Resource metadata: account identity maps to `telegram:account`; a send maps to the exact normalized `telegram:chat:<chatId>` Resource. Runtime evaluates that metadata before calling the handler.
- `telegram.message.send` accepts only a stable integer chat identifier and non-empty plain text.
- JavaScript-safe lossless Telegram identifiers are normalized to strings.
- Public success requires final message identity, target chat, sender user ID, and exact text from correlated TDLib evidence.
- Unknown operations, invalid input, malformed adapter results, and unready sessions are deterministic failures.
- A timeout is `uncertain` and never automatically retries.
- CLI command descriptors live only in `package.json` metadata. The command product repeats its descriptor identity/input shape, uses the colon-separated `pde:desk:telegram` namespace, has finite `async execute(context)`, and delegates process status and shutdown to TeqFW CLI.
- Lifecycle cleanup is idempotent at the adapter boundary and is requested from `onShutdown()` only; command code does not close the adapter independently.
- A CLI component that needs application-root, working-directory, argv, or dotenv facts depends on immutable `TeqFw_Cli_Config$`; it does not introduce duplicate cfg keys for those runtime facts.
- `testBotToken` is an optional secret credential used only by the explicit Bot API acceptance composition. It is neither a Resource Connection nor public Desk input; Bot API adapter errors redact it and never expose it.
