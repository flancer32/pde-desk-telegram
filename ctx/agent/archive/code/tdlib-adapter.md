# TDLib Adapter Mapping

## Scope of This Retained Document

Retained version-specific contract/design for unchanged source. Read [package target architecture](../../../docs/architecture/overview.md) for the active target; browser PRT, Binding routing and host-owned Exposure here describe the retained profile only. This record does not certify target isolation or new APIs.

## Retained Content

- Path: `ctx/agent/archive/code/tdlib-adapter.md`
- Changed: `20260824`

> Historical PDE v1 context, retained for migration evidence. Applies to `v0.x`, not the browser implementation in `main`. Current authority: `product/next-iteration.md` and `architecture/migration/overview.md` under `ctx/docs/`.

## Current Source Mapping

- `src/Config.mjs` reads the trusted `PDE_DESK_TELEGRAM` namespace, resolves `TDLIB_DIRECTORY` relative to `TeqFw_Cli_Config$.applicationRoot` (or preserves an absolute path), selects `test-dc`/`production`, and exposes the two derived children.
- `src/Adapter/Tdlib.mjs` validates credentials and storage, creates and hardens the selected directories, obtains the bridge, passes distinct `databaseDirectory`/`filesDirectory` paths to TDLib, orchestrates readiness and QR-only authorization/2FA continuation, derives an ephemeral known-chat view from TDLib updates, normalizes outcomes, redacts diagnostics, and closes the client.
- `src/Bridge/Tdl.mjs` receives `tdl` and `prebuilt-tdlib` through DI, chooses `TDJSON_PATH` or the prebuilt library, configures `tdl` once, and returns the configured bridge.
- `src/Service/Authorization.mjs` owns the one active Owner-bound flow, TTL, safe snapshots, opaque QR revisions, server-side image rendering, and cleanup.
- `src/Web/Handler/Authorization.mjs` maps the Runtime-protected API, SSE, and QR image endpoints.
- `src/Lifecycle.mjs` registers Desk operation descriptors and web contributions at startup and delegates authorization/TDLib shutdown to the adapter at TeqFW host shutdown.

The adapter derives:

```text
root = TDLIB_DIRECTORY
profile = USE_TEST_DC ? "test-dc" : "production"
databaseDirectory = <root>/<profile>/database
filesDirectory = <root>/<profile>/files
```

`src/Adapter/Tdlib.mjs` calls `tdl.createClient()` with two distinct derived filesystem paths:

```js
tdl.createClient({
    apiId,
    apiHash,
    useTestDc,
    databaseDirectory,
    filesDirectory,
});
```

The logical root is never supplied as either path option. Test DC and Production resolve to different profile paths. Host-selected symlinks, bind mounts, and volumes remain valid because the plugin treats the derived values as ordinary filesystem paths. Migration from old layouts is explicit and destructive; startup does not delete or merge state.

## Deliberately Excluded From TDLib Calls

TDLib client-creation options do not receive PostgreSQL/RDBMS connection details, `@teqfw/db` configuration or a connection, host audit or resource-registry data, a replacement database backend, or public Desk operation data as storage configuration.
They also do not receive Client identity, OAuth tokens, Delegations, Owner Sessions, arbitrary operation-supplied paths, or secret material exposed through a public contract.
TDLib's own database schema, authorization/session material, cache, and file layout remain opaque trusted host state.
No `@teqfw/db` backend, nor any other database, may be inserted as a TDLib storage adapter, proxy, or replacement.

## Relevant Verification

- `test/unit/config.test.mjs` covers DI-loaded configuration normalization and non-exposure of a configured test bot token.
- `test/unit/tdlib-adapter.test.mjs` covers client initialization through a fake TDLib boundary, authorization/readiness, normalized outcomes, and safe diagnostics.
- `test/unit/bridge-tdl.test.mjs` covers DI-provided `tdl`/prebuilt TDLib loading and one-library-path configuration.
- `test/unit/lifecycle.test.mjs` covers registration at startup and adapter shutdown delegation.
- `test/integration/tdlib-test-dc.test.mjs` is the opt-in real TDLib Test DC path and requires the canonical root.
- `test/acceptance/production.test.mjs` is the opt-in real Production TDLib acceptance path and requires the canonical root.

Unit and plugin verification cover configuration projection, root/profile derivation, lazy private directory creation, distinct fake-TDLib paths, invalid storage handling, known-chat loading/update normalization, search, and cursor-based message history.
