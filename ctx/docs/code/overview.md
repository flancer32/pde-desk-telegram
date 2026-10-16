# Code Overview

- Path: `ctx/docs/code/overview.md`
- Changed: `20261016`

## Current Code Boundary

The package contains native ESM TeqFW components and Runtime-hosted web setup under `src/` and `web/`, with separate Node.js tests under `test/`. `types.d.ts` owns Telegram-specific public/component types only; shared PDE↔Desk types belong to `@flancer32/pde-sdk`.

The source package does not implement PDE Owner authentication/Session, trusted Client identity, OAuth, Delegation, or audit.
In deployed integration Runtime validates token, establishes trusted Client context, and evaluates current Delegation before calling the Desk; direct local facade use is trusted setup/test scaffolding only.

## Source Structure

- `src/Api/Desk.mjs` — public DI-resolved Desk facade.
- `src/Service/Desk.mjs` — operation descriptors, validation, dispatch, and outcome wrapping.
- `src/Service/Telegram.mjs` — Telegram adapter normalization and private connection selection.
- `src/Service/ResourceConnectionRouter.mjs` — ephemeral Resource Connection binding and capability routing; the configured TDLib user adapter is registered as the default `telegram:primary` connection and is selected when an invocation omits `resourceConnection`.
- `src/Adapter/BotApi.mjs` — minimal Bot API `getMe`/`sendMessage` adapter over built-in `fetch`; contact/chat reads are not supported by Bot API bindings.
- `src/Adapter/Tdlib.mjs` — TDLib client creation, authorization readiness, known-chat update view, command calls, update correlation, and cleanup.
- `src/Bridge/Tdl.mjs` — lazy Node.js bridge configuration for `tdl` and `prebuilt-tdlib`.
- `src/Config.mjs` — typed `@teqfw/cfg` namespace projection.
- `src/Lifecycle.mjs` — registers the shared Desk contribution, package-owned `/desk/telegram/` static source, protected handlers, bounded-editor component, and shutdown cleanup.
- `src/Service/Authorization.mjs` — one Owner-bound QR transaction, safe snapshots/revisions, server-side QR rendering, TTL, cancellation, and one-time 2FA forwarding.
- `src/Web/Handler/Authorization.mjs` — protected API/SSE/image delivery; Runtime's Owner guard runs before it.
- `src/Web/Handler/Delegation.mjs` — protected selected-chat editor API; Runtime owns Client binding and Delegation persistence.
- `web/` — package-owned native HTML/ES module/CSS UI; it contains no QR link/token or browser storage.

All DI-managed source modules use explicit canonical `__deps__`, default factory exports, native `.mjs`, and English comments. No custom container, global Telegram client, arbitrary TDLib gateway, or package-owned executable bootstrap exists.

## Code Invariants

- Runtime selects active Delegations by the descriptor's Capability coverage and passes them with public operation input to this Desk's `authorize` callback. Private Telegram connection selection remains a Desk concern and never becomes Runtime authorization input. The two-argument legacy facade is transitional only.
- The Desk declares five Capabilities: `telegram.account.read`, `telegram.contacts.read`, `telegram.chats.read`, `telegram.history.read`, and `telegram.messages.send`. Only the send Capability has bounded Permission data; its `chatIds` remain opaque to Runtime.
- `telegram.message.send` requires a stable integer chat identifier and non-empty text, with existing optional `parseMode` or UTF-16 `entities` formatting. Optional boolean `disableLinkPreview` is independent of formatting: only `true` adds provider link-preview suppression options; `false` and omission preserve existing payloads. Invalid types are rejected at the public input boundary. The public descriptor schema feeds PDE/MCP discovery; the Telegram service forwards the flag to the selected TDLib or Bot API adapter unchanged.
- `telegram.contact.list` accepts no input, uses `telegram:contacts`, and is supported only by TDLib user connections. It returns normalized public user profiles, not raw TDLib objects.
- Chat list/search use `telegram:chat:*`; chat get/history use exact `telegram:chat:<chatId>`. List/search/history limits are 1–100 with default 50. Chats normalize to required `chatId`, `type`, and `title`; history is newest first and emits only normalized message fields plus optional cursor/sender/text values that TDLib actually provided.
- A normalized Telegram identity always contains string `userId`. `username`, `firstName`, `lastName`, and `isBot` are optional typed fields: when Telegram does not provide one, the Desk omits its key rather than returning `undefined` or `null`. This keeps Desk output valid against the shared descriptor schema and its MCP projection.
- JavaScript-safe lossless Telegram identifiers are normalized to strings.
- Public success requires final message identity, target chat, sender user ID, and exact text from correlated TDLib evidence.
- Unknown operations, invalid input, malformed adapter results, and unready sessions are deterministic failures.
- A timeout is `uncertain` and never automatically retries.
- There is no interactive CLI authorization command. Telegram setup is a Runtime Owner web function and is not an operation, OAuth flow, or delegated Capability.
- QR links/tokens and 2FA passwords are server-side secrets. Safe JSON/SSE contain only state, opaque monotonic QR revision, safe error code, and safe identity fields.
- Lifecycle cleanup is idempotent at the adapter boundary and is requested from `onShutdown()` only; web handlers do not close the adapter independently.
- `testBotToken` is an optional secret credential used only by the explicit Bot API acceptance composition. It is neither a Resource Connection nor public Desk input; Bot API adapter errors redact it and never expose it.
