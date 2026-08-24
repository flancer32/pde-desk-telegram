# Environment Overview

- Path: `ctx/docs/environment/overview.md`
- Changed: `20260824`

## Runtime Model

The project is a Node.js `>=20` native-ESM TeqFW package. It contributes a DI plugin and a Runtime-hosted Owner web setup surface. `@flancer32/pde-runtime` owns Owner authentication, the protected web boundary, central authorization, and authorized Desk execution.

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
- `TDLIB_DIRECTORY` — trusted logical TDLib storage root. Relative values resolve from the application root; absolute values remain absolute. The plugin lazily creates private `test-dc` or `production` database/files children.
- `USE_TEST_DC` — Test DC selection.
- `SEND_TIMEOUT_MS` — terminal send confirmation timeout.
- `AUTHORIZATION_TTL_SECONDS` — bounded lifetime of one Owner QR setup flow.
- `TEST_BOT_TOKEN` — optional BotFather-issued secret credential used only by explicit Bot API acceptance composition; it is not a Resource Connection, bot ID, chat ID, or Operation ID.
- `TEST_CHAT_ID` — target chat for the Bot API acceptance `sendMessage`; it is not a credential.
- `TEST_CHANNEL_ID` — optional target channel for separate Bot API channel acceptance; it is not a credential.
- `PRODUCTION_ACCEPTANCE` — explicit acceptance opt-in; Production acceptance still determines Saved Messages internally.

The CLI loads host-default cfg sources, the application-root dotenv file, and explicit process environment once; later sources take precedence. Use `--dotenv-file` only to choose a dotenv file relative to the application root. The plugin does not read `process.env` directly. `api_hash`, `TEST_BOT_TOKEN`, login codes, 2FA passwords, authorization keys, and TDLib session state must remain local and unlogged.

## TDLib Storage Root

The canonical key is `PDE_DESK_TELEGRAM__TDLIB_DIRECTORY`.
It is a trusted logical filesystem root, not a Desk operation value and not a TDLib database connection string.
`USE_TEST_DC` chooses exactly one profile:

```text
PDE_DESK_TELEGRAM__TDLIB_DIRECTORY/
├── test-dc/
│   ├── database/
│   └── files/
└── production/
    ├── database/
    └── files/
```

`USE_TEST_DC=true` derives `<root>/test-dc/database` and `<root>/test-dc/files`; false derives the production equivalents. The adapter creates those directories and passes them distinctly to TDLib; it never passes the root for both roles.
Test DC and Production must never resolve to the same root, and their state must never be copied or reused across profiles.

The host/deployment owns physical placement, provisioning, ownership, permissions, writability, encryption at rest, backup/restore, and retention of TDLib state.
Symlinks, bind mounts, persistent/container volumes, and separate volumes are valid host choices, so the plugin must not infer their backing topology.
TDLib state includes reusable Telegram session material and must remain on the trusted host side.
A backup policy must explicitly follow symlink targets or mounted volumes when needed; backing up only a logical root can preserve a link while omitting its target contents.
The design does not claim TDLib state is encrypted unless an actual configured TDLib database-encryption key is supported and used.
PostgreSQL, `@teqfw/db` with any possible database backend, and every other database are excluded from the TDLib storage contract: none can replace, proxy, or back TDLib's filesystem storage.
A host/application may independently use a database for its own metadata, audit, or registry, but it remains a separate host/application concern.

The current package does not provide a competing Container or Owner security
boundary. The Runtime host supplies the web pipeline and Owner guard. Tests
that need hermetic configuration use generated ephemeral values rather than
production secrets or a developer's `.env`.

## Authorization And State

Open the Runtime-hosted `/desk/telegram/` page after configuring the current
TDLib user-identity environment. TDLib handles QR confirmation and optional
2FA continuation, then persists ready authorization in the trusted storage
selected by the host. Phone, login-code, email, and registration collection is
not supported by this Desk setup flow.

The QR link/token and 2FA password are authentication secrets. They remain
server-side and never appear in browser code/markup, URLs, storage, logs,
audit, JSON, SSE, fixtures, or docs examples. QR lifetime is not guaranteed
before real acceptance measurement.

The repository's `var/` directory and `.env` are ignored by Git. Do not copy a Test DC session into Production or the reverse. Old layouts may be removed only by an explicitly scoped destructive migration; ordinary startup does not delete arbitrary paths.

## Operational Constraints

- `npm test` and `npm run test:plugin` are local and side-effect free.
- `npm run test:integration` may create a Test DC message and is never a Production test.
- `npm run test:acceptance` may create exactly one configured Bot API test-chat message when both test variables exist, and one Production Saved Messages message only after explicit opt-in and a restored authorized session.
- The TeqFW lifecycle plugin closes TDLib from `onShutdown()`; commands and plugins never call `process.exit()`, set `process.exitCode`, or install global signal handlers.
- Deployment topology, secret storage, process supervision, and network policy remain host decisions.
