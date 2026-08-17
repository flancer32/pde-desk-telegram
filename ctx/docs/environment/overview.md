# Environment Overview

- Path: `ctx/docs/environment/overview.md`
- Changed: `20260817`

## Runtime Model

The project is a Node.js `>=20` native-ESM TeqFW plugin. It is developed as a standalone Telegram integration component while the common DCR Runtime is unavailable. A future host owns process startup, composition, policy, and shutdown.

## External Dependencies

- `@teqfw/di@2.9.0` provides Object Container and namespace resolution.
- `@teqfw/cfg@2.0.0` provides the host-loaded raw configuration snapshot.
- `@teqfw/log@2.0.0` provides the source-bound logging contract.
- `tdl@8.1.0` provides Node.js bindings to TDLib JSON.
- `prebuilt-tdlib@0.1008066.0` supplies TDLib 1.8.66 `libtdjson` binaries; `TDJSON_PATH` can select a manually built library.
- A personal Telegram account and Telegram application credentials are required for real authorization.

## Configuration

The plugin reads the `ALARISA_DCR_TOOL_TELEGRAM` cfg namespace. Safe external keys are:

- `API_ID`, `API_HASH` — Telegram application credentials.
- `TDJSON_PATH` — optional path to `libtdjson`.
- `DATABASE_DIRECTORY`, `FILES_DIRECTORY` — persistent TDLib state roots.
- `USE_TEST_DC` — Test DC selection.
- `SEND_TIMEOUT_MS` — terminal send confirmation timeout.
- `TEST_CHAT_ID` — Test DC integration destination only.
- `PRODUCTION_ACCEPTANCE` — explicit acceptance opt-in; Production acceptance still determines Saved Messages internally.

The host loads `.env` and explicit process environment through `@teqfw/cfg`; the plugin does not read `process.env` directly. `api_hash`, login codes, 2FA passwords, authorization keys, and TDLib session state must remain local and unlogged.

## Authorization And State

Run `npm run telegram:authorize` after configuring one environment. TDLib handles the interactive phone/code/optional-2FA flow and persists ready authorization in the selected database/files roots. Normal Tool operations never perform interactive secret collection.

Test DC and Production use separate configuration values and physically separate roots. The repository's `var/` directory and `.env` are ignored by Git. Do not copy a Test DC session into Production or the reverse.

## Operational Constraints

- `npm test` and `npm run test:plugin` are local and side-effect free.
- `npm run test:integration` may create a Test DC message and is never a Production test.
- `npm run test:acceptance` may create one Production Saved Messages message only after explicit opt-in and a restored authorized session.
- The TeqFW lifecycle participant closes TDLib; the plugin never calls `process.exit()` or installs global signal handlers.
- Deployment topology, secret storage, process supervision, and network policy remain host decisions.
