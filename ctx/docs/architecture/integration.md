# Architecture Integration

- Path: `ctx/docs/architecture/integration.md`
- Changed: `20260820`

## External Integrations

- **Telegram** — the external identity-specific system. The current user-identity slice operates through TDLib.
- **`@flancer32/alarisa-dcr-contract`** — canonical shared DCR↔Tool contract package. It owns generic Operation ID, External Identity, protocol-neutral Operation Request, and shared Tool registration/invocation boundaries.
- **`@flancer32/alarisa-dcr`** — existing generic DCR Runtime. It evaluates the DCR Owner's policy and orchestrates authorized execution; for this Tool, the DCR Owner is the represented Principal. This Tool must not depend on the runtime implementation.
- **Assistant/caller** — selects an intended operation and External Identity. Caller authentication context is distinct from External Identity and is not defined here.

## Accepted Telegram Integration

Capability sources are identity-specific: Telegram User API / MTProto for user identities and Bot API for bot identities. The current implementation selects `tdl@8.1.0` as the Node.js bridge and pins `prebuilt-tdlib@0.1008066.0`, which supplies TDLib 1.8.66 `libtdjson` binaries for supported Ubuntu architectures. A locally built library can be selected with `TDJSON_PATH`. Bot API is not implemented in this slice.

The bridge is isolated in `src/Bridge/Tdl.mjs`; the Tool and capability services never import TDLib. `tdl` is configured lazily before the first client, with low native verbosity, and the adapter owns the client lifecycle.

## Internal Contracts

The public DI-resolved component is `Alarisa_Dcr_Tool_Telegram_Api_Tool$` and currently provides `operations()` and `execute(operation, input)`. This is the executable legacy facade, not the target shared DCR↔Tool API. The authoritative current declarations are:

- `telegram.account.getMe` — no ordinary input; returns normalized identity for the restored current TDLib user account.
- `telegram.message.send` — requires a stable integer `chatId` and non-empty final plain-text `text`; returns success only after correlated terminal TDLib confirmation.

The Tool rejects unknown operations, invalid fields, arbitrary raw adapter calls, credentials, and session selectors. The target model uses shared contracts and a non-secret External Identity; the current slice has no multi-identity routing. DCR authorization does not decide Telegram `user`/`bot` compatibility: after `ALLOW`, that is Tool-owned capability/execution behavior.

## TeqFW CLI, Configuration, and Lifecycle

`@teqfw/cli` is the process host for local administrative commands. The package declares static command descriptors under `teqfw.fw.cli.commands` and one optional lifecycle component identifier under `teqfw.fw.cli.plugin`. Discovery reads metadata only; command products are resolved only after an explicit command selection.

`@teqfw/cfg` supplies the `ALARISA_DCR_TOOL_TELEGRAM` fragment. The CLI loads any host defaults, the selected application-root dotenv file, and `process.env` once before resolving plugins or commands; later sources take precedence. The package converts cfg to typed configuration and does not read `process.env` directly. `@teqfw/log` supplies the source-bound logger; credentials, codes, passwords, authorization keys, and session state are never logged.

`Alarisa_Dcr_Tool_Telegram_Lifecycle$` implements only `onStartup()` and `onShutdown()`. Startup remains lazy and must not create a native TDLib client. Shutdown closes the adapter and settles pending work. The component does not receive a Container, Bootstrap resolver, Host run, command context, or responsibility for process exit status.

## Send Correlation

TDLib's temporary message ID and target chat identify one pending send. The adapter matches `updateMessageSendSucceeded`, `updateMessageSendFailed`, and `updateDeleteMessages` against that pair. Unrelated updates and concurrent sends are isolated. The final Tool success contains the final message ID, target chat, sender user ID, and exact text.

## Test Integration

Unit tests use fake TDLib client events. Plugin tests use `NamespaceRegistry` and the real Object Container with a fake adapter. Test DC and Production use physically separate configured TDLib state. Production acceptance finds the authenticated Principal's private self-chat through trusted adapter mechanics, then sends only through the public Tool.
