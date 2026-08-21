# Architecture Integration

- Path: `ctx/docs/architecture/integration.md`
- Changed: `20260820`

## External Integrations

- **Telegram** — the external identity-specific system. User bindings operate through TDLib and bot bindings through the Bot API.
- **`@flancer32/pde-sdk`** — canonical shared PDE↔Desk contract package. It owns generic Operation ID, External Identity, protocol-neutral Operation Request, and shared Desk registration/invocation boundaries.
- **`@flancer32/pde-runtime`** — existing generic PDE Runtime. It evaluates the PDE Owner's policy and orchestrates authorized execution; for this Desk, the PDE Owner is the represented Principal. This Desk must not depend on the runtime implementation.
- **Assistant/caller** — selects an intended operation and External Identity. Caller authentication context is distinct from External Identity and is not defined here.

## Accepted Telegram Integration

Capability sources are identity-specific: Telegram User API / MTProto for user identities and Bot API for bot identities. The current implementation selects `tdl@8.1.0` as the Node.js bridge and pins `prebuilt-tdlib@0.1008066.0`, which supplies TDLib 1.8.66 `libtdjson` binaries for supported Ubuntu architectures. A locally built library can be selected with `TDJSON_PATH`. The Bot API adapter uses built-in `fetch` and implements only `getMe` and `sendMessage`.

The bridge is isolated in `src/Bridge/Tdl.mjs`; the Desk and capability services never import TDLib. `tdl` is configured lazily before the first client, with low native verbosity, and the adapter owns the client lifecycle.

## Internal Contracts

The public DI-resolved component is `Pde_Desk_Telegram_Api_Desk$`. Its `operations()` returns shared `Operation Descriptor` values with `operationId`, schemas, and `handler(input, invocation)`, and `invoke`/`execute(..., invocation)` provide canonical Desk execution. The two-argument `execute(operation, input)` is an explicitly transitional local-harness facade. The authoritative declarations are:

- `telegram.account.getMe` — no ordinary input; returns normalized identity for the restored current TDLib user account.
- `telegram.message.send` — requires a stable integer `chatId` and non-empty final plain-text `text`; returns success only after correlated terminal TDLib confirmation.

The Desk rejects unknown operations, invalid fields, arbitrary raw adapter calls, credentials, and session selectors. External Identity is required on the canonical path and is resolved only by the Desk-internal binding seam; unknown or incompatible bindings fail explicitly. PDE authorization does not decide Telegram `user`/`bot` compatibility: after `ALLOW`, that is Desk-owned capability/execution behavior.

## TeqFW CLI, Configuration, and Lifecycle

`@teqfw/cli` is the process host for local administrative commands. The package declares static command descriptors under `teqfw.fw.cli.commands` and one optional lifecycle component identifier under `teqfw.fw.cli.plugin`. Discovery reads metadata only; command products are resolved only after an explicit command selection.

`@teqfw/cfg` supplies the `PDE_DESK_TELEGRAM` fragment. The CLI loads any host defaults, the selected application-root dotenv file, and `process.env` once before resolving plugins or commands; later sources take precedence. The package converts cfg to typed configuration and does not read `process.env` directly. `@teqfw/log` supplies the source-bound logger; credentials, codes, passwords, authorization keys, and session state are never logged.

`Pde_Desk_Telegram_Lifecycle$` implements only `onStartup()` and `onShutdown()`. Startup remains lazy and must not create a native TDLib client. Shutdown closes the adapter and settles pending work. The component does not receive a Container, Bootstrap resolver, Host run, command context, or responsibility for process exit status.

## Send Correlation

TDLib's temporary message ID and target chat identify one pending send. The adapter matches `updateMessageSendSucceeded`, `updateMessageSendFailed`, and `updateDeleteMessages` against that pair. Unrelated updates and concurrent sends are isolated. The final Desk success contains the final message ID, target chat, sender user ID, and exact text.

## Test Integration

Unit tests use fake TDLib events, fake Bot API fetch, and fake identity bindings. Plugin tests use `NamespaceRegistry` and the real Object Container with a fake adapter. Test DC and Production use physically separate configured TDLib state. Explicit Bot API chat acceptance sends exactly one message to `TEST_CHAT_ID`; separate channel acceptance sends exactly one message to `TEST_CHANNEL_ID` and handles Telegram's `sender_chat` response through the public Desk.
