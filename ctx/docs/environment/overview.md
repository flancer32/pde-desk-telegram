# Environment Overview

- Path: `ctx/docs/environment/overview.md`
- Changed: `20260824`

## Runtime Model

The project is a Node.js `>=20` native-ESM TeqFW package. It contributes a DI plugin and one trusted local command. `@teqfw/cli` is the process host for that local command; `@flancer32/pde-runtime` is the separate PDE Runtime that owns central authorization and authorized Desk execution. The Desk must not require that runtime implementation or its transport at runtime.

## External Dependencies

- `@teqfw/di@2.9.0` provides Object Container and namespace resolution.
- `@teqfw/cfg@2.0.0` provides the host-loaded raw configuration snapshot.
- `@teqfw/log@2.0.0` provides the source-bound logging contract.
- `@flancer32/pde-sdk` provides the shared PDE↔Desk descriptor and invocation contracts used by the executable Desk boundary.
- `@teqfw/cli@2.2.0` provides the package-local `teq` executable, metadata-driven command selection, and lifecycle shutdown.
- `tdl@8.1.0` provides Node.js bindings to TDLib JSON.
- `prebuilt-tdlib@0.1008066.0` supplies TDLib 1.8.66 `libtdjson` binaries; `TDJSON_PATH` can select a manually built library.
- The TDLib user path requires a personal Telegram account and Telegram application credentials for real authorization. The Bot API path requires a BotFather token only in the explicit acceptance composition; future Telegram Resource Connection kinds may require different trusted-boundary mechanisms.

## Configuration

The plugin reads the `PDE_DESK_TELEGRAM` cfg namespace. Safe external keys are:

- `API_ID`, `API_HASH` — Telegram application credentials.
- `TDJSON_PATH` — optional path to `libtdjson`.
- `DATABASE_DIRECTORY`, `FILES_DIRECTORY` — current, independent persistent TDLib filesystem paths. They remain current behavior until a separately approved implementation changes code and fixtures.
- `USE_TEST_DC` — Test DC selection.
- `SEND_TIMEOUT_MS` — terminal send confirmation timeout.
- `TEST_BOT_TOKEN` — optional BotFather-issued secret credential used only by explicit Bot API acceptance composition; it is not a Resource Connection, bot ID, chat ID, or Operation ID.
- `TEST_CHAT_ID` — target chat for the Bot API acceptance `sendMessage`; it is not a credential.
- `TEST_CHANNEL_ID` — optional target channel for separate Bot API channel acceptance; it is not a credential.
- `PRODUCTION_ACCEPTANCE` — explicit acceptance opt-in; Production acceptance still determines Saved Messages internally.

The CLI loads host-default cfg sources, the application-root dotenv file, and explicit process environment once; later sources take precedence. Use `--dotenv-file` only to choose a dotenv file relative to the application root. The plugin does not read `process.env` directly. `api_hash`, `TEST_BOT_TOKEN`, login codes, 2FA passwords, authorization keys, and TDLib session state must remain local and unlogged.

## Proposed TDLib Storage Root — Not Implemented

The proposed future canonical key is `PDE_DESK_TELEGRAM__TDLIB_DIRECTORY`.
It is a trusted logical filesystem root, not a Desk operation value and not a TDLib database connection string.
When separately implemented, `USE_TEST_DC` will choose exactly one profile:

```text
PDE_DESK_TELEGRAM__TDLIB_DIRECTORY/
├── test-dc/
│   ├── database/
│   └── files/
└── production/
    ├── database/
    └── files/
```

`USE_TEST_DC=true` will derive `<root>/test-dc/database` and `<root>/test-dc/files`.
`USE_TEST_DC=false` will derive `<root>/production/database` and `<root>/production/files`.
The future adapter must pass those distinct derived paths as TDLib's `databaseDirectory` and `filesDirectory`; it must not pass the root for both roles.
Test DC and Production must never resolve to the same root, and their state must never be copied or reused across profiles.

The host/deployment owns physical placement, provisioning, ownership, permissions, writability, encryption at rest, backup/restore, and retention of TDLib state.
Symlinks, bind mounts, persistent/container volumes, and separate volumes are valid host choices, so the plugin must not infer their backing topology.
TDLib state includes reusable Telegram session material and must remain on the trusted host side.
A backup policy must explicitly follow symlink targets or mounted volumes when needed; backing up only a logical root can preserve a link while omitting its target contents.
The design does not claim TDLib state is encrypted unless an actual configured TDLib database-encryption key is supported and used.
PostgreSQL, `@teqfw/db` with any possible database backend, and every other database are excluded from the TDLib storage contract: none can replace, proxy, or back TDLib's filesystem storage.
A host/application may independently use a database for its own metadata, audit, or registry, but it remains a separate host/application concern.

The current package does not require a Container configurator. If a future root host needs one, only that host may provide `bootstrap/di-config.mjs`; it may add low-precedence default cfg sources but must not create a Container or replace the CLI lifecycle. Tests that need hermetic configuration should use a dedicated test host/configuration fixture rather than production secrets or a developer's `.env`.

## Authorization And State

Run `npm exec -- teq pde:desk:telegram:authorize` after configuring the current TDLib user-identity environment. This command belongs to the `pde:desk:telegram` namespace; TeqFW CLI uses `:` as the project convention between opaque command-id parts. TDLib handles the interactive phone/code/optional-2FA flow and persists ready authorization in the selected database/files roots. Normal Desk operations never perform interactive secret collection.

Under the current two-key implementation, deployments must configure physically separate Test DC and Production roots. The repository's `var/` directory and `.env` are ignored by Git. Do not copy a Test DC session into Production or the reverse.

## Operational Constraints

- `npm test` and `npm run test:plugin` are local and side-effect free.
- `npm run test:integration` may create a Test DC message and is never a Production test.
- `npm run test:acceptance` may create exactly one configured Bot API test-chat message when both test variables exist, and one Production Saved Messages message only after explicit opt-in and a restored authorized session.
- The TeqFW lifecycle plugin closes TDLib from `onShutdown()`; commands and plugins never call `process.exit()`, set `process.exitCode`, or install global signal handlers.
- Deployment topology, secret storage, process supervision, and network policy remain host decisions.
