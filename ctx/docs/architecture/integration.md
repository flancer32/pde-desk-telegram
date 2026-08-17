# Architecture Integration

- Path: `ctx/docs/architecture/integration.md`
- Changed: `20260817`

## External Integrations

- **Telegram** — the external personal-account system operated through TDLib.
- **DCR Center** — a future trusted component that reads Tool declarations, evaluates Principal-defined authority, and dispatches authorized requests. It is not implemented here.
- **Alarisa or another authorized agent** — the requester of granted capabilities, not a credential-bearing integration peer.

## Accepted Telegram Integration

The normative capability source is the Telegram User API / MTProto capability surface, never the Bot API. The implementation selects `tdl@8.1.0` as the Node.js bridge and pins `prebuilt-tdlib@0.1008066.0`, which supplies TDLib 1.8.66 `libtdjson` binaries for supported Ubuntu architectures. A locally built library can be selected with `TDJSON_PATH`.

The bridge is isolated in `src/Bridge/Tdl.mjs`; the Tool and capability services never import TDLib. `tdl` is configured lazily before the first client, with low native verbosity, and the adapter owns the client lifecycle.

## Internal Contracts

The public DI-resolved component is `Alarisa_Dcr_Tool_Telegram_Api_Tool$` and provides `operations()` and `execute(operation, input)`. The authoritative current declarations are:

- `telegram.account.getMe` — no ordinary input; returns normalized identity for the restored Principal account.
- `telegram.message.send` — requires a stable integer `chatId` and non-empty final plain-text `text`; returns success only after correlated terminal TDLib confirmation.

The Tool rejects unknown operations, invalid fields, arbitrary raw TDLib calls, credentials, and session selectors. It returns safe normalized failure or uncertainty outcomes.

## Configuration and Lifecycle

`@teqfw/cfg` supplies the `ALARISA_DCR_TOOL_TELEGRAM` fragment. The plugin converts it to typed configuration and does not read `process.env` directly. `@teqfw/log` supplies the source-bound logger; credentials, codes, passwords, authorization keys, and session state are never logged.

The CLI lifecycle extension point resolves `Alarisa_Dcr_Tool_Telegram_Lifecycle$`. Initialization is lazy so a host can resolve the plugin without requiring a native TDLib client; deactivation/disposal close the adapter and settle pending work.

## Send Correlation

TDLib's temporary message ID and target chat identify one pending send. The adapter matches `updateMessageSendSucceeded`, `updateMessageSendFailed`, and `updateDeleteMessages` against that pair. Unrelated updates and concurrent sends are isolated. The final Tool success contains the final message ID, target chat, sender user ID, and exact text.

## Test Integration

Unit tests use fake TDLib client events. Plugin tests use `NamespaceRegistry` and the real Object Container with a fake adapter. Test DC and Production use physically separate configured TDLib state. Production acceptance finds the authenticated Principal's private self-chat through trusted adapter mechanics, then sends only through the public Tool.
