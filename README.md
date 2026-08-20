# Alarisa DCR Tool — Telegram

`@flancer32/alarisa-dcr-tool-telegram` is a TeqFW plugin that exposes a narrow, credential-isolated Telegram Tool for the Principal's personal account.

The long-term product follows the Telegram User API capability surface. This first executable slice implements only:

- `telegram.account.getMe`
- `telegram.message.send`

The package does not implement the DCR Center, authorization policy, a transport server, or Assistant reasoning.

## TeqFW integration

The plugin publishes the `Alarisa_Dcr_Tool_Telegram_` DI namespace. A TeqFW host can resolve `Alarisa_Dcr_Tool_Telegram_Api_Tool$` and call:

```js
const operations = tool.operations();
const outcome = await tool.execute('telegram.message.send', {
    chatId: '-1001234567890',
    text: 'plain text',
});
```

The Tool service validates declared operations and inputs, isolates TDLib behind an adapter, and never exposes arbitrary TDLib execution or session material. A CLI lifecycle participant closes the native client when a TeqFW CLI host shuts down.

## TDLib bridge

The implementation uses DI-resolved `tdl@8.1.0` with `prebuilt-tdlib@0.1008066.0` (TDLib 1.8.66) on Ubuntu. `prebuilt-tdlib` supplies `libtdjson`; set `ALARISA_DCR_TOOL_TELEGRAM__TDJSON_PATH` when using a locally built TDLib instead.

TDLib application credentials and its persistent database/files directories are trusted-side configuration. They never appear in Tool operation input/output or normal logs.

## Local Ubuntu setup

Prerequisites are Node.js `>=20`, npm, a Telegram application `api_id`/`api_hash` from `my.telegram.org`, and the repository's native dependencies.

```sh
npm install
cp .env.example .env
# edit .env with API_ID, API_HASH, and separate state directories
npm exec -- teq dcr:tool:telegram:authorize
```

`dcr:tool:telegram:authorize` is a trusted local setup command in the `dcr:tool:telegram` CLI namespace. TeqFW CLI treats the command id as an opaque value; the namespace parts use `:` by convention. The command may interactively request the phone number, Telegram login code, and 2FA password through `tdl`, then persists authorization in the configured TDLib database/files directories. It does not expose those values to the Tool.

For a manually built Ubuntu TDLib, build `tdjson` according to the [official TDLib build instructions](https://tdlib.github.io/td/build.html), then set `TDJSON_PATH` to the resulting `libtdjson.so`. The prebuilt package is the default runtime for the pinned x86_64/arm64 supported platforms.

Use physically separate directories for Test DC and Production. Change `USE_TEST_DC`, `DATABASE_DIRECTORY`, and `FILES_DIRECTORY` together when switching environments. Keep `.env` and all `var/` state local; neither belongs in Git.

`ALARISA_DCR_TOOL_TELEGRAM__TEST_BOT_TOKEN` is an optional BotFather-issued secret for future live Bot API integration/acceptance tests. It is a test credential only, not a bot identity, chat ID, or Tool input. `ALARISA_DCR_TOOL_TELEGRAM__TEST_CHAT_ID` is separately reserved as the target chat for those future `sendMessage` tests. Bot API support is not implemented in this package yet.

## Verification commands

| Command | Scope | External side effects |
| --- | --- | --- |
| `npm test` | deterministic unit tests with fake TDLib | none |
| `npm run test:plugin` | actual TeqFW namespace registry and DI resolution | none |
| `npm run test:integration` | real TDLib and Telegram Test DC, when configured | Test DC message |
| `npm run test:acceptance` | explicit Production host → plugin → Tool smoke test | Production Saved Messages message |
| `npm run typecheck` | JavaScript/JSDoc checks | none |
| `teqfw-esm-validator src` | TeqFW ESM structure | none |

The real integration and acceptance tests skip as `not executed` when their required environment is unavailable. A skipped test is not a passing Telegram verification. Production acceptance requires `PRODUCTION_ACCEPTANCE=true`, `USE_TEST_DC=false`, separate Production state, and a restored authorized session. It determines and verifies the authenticated Principal's Saved Messages chat internally; it does not accept an arbitrary configured acceptance destination and never resends an uncertain message.

## Security boundary

Telegram application credentials, login codes, 2FA passwords, authorization keys, and reusable TDLib session state remain on the trusted side. The Tool accepts only explicit operation data (`chatId` and plain `text` for sending). DCR authorization remains the responsibility of the future DCR Center; implemented capability is not permission.

## Product direction

This repository is an experimental private MVP and a reusable Telegram execution plugin. The two-operation slice is a delivery milestone toward a broader programmable personal Telegram representation, not a permanent restriction to message sending.

## License

Apache-2.0.
