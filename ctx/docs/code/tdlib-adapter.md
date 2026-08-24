# TDLib Adapter Mapping

- Path: `ctx/docs/code/tdlib-adapter.md`
- Changed: `20260824`

## Current Source Mapping

- `src/Config.mjs` reads the trusted `PDE_DESK_TELEGRAM` namespace, normalizes current configuration, and exposes `databaseDirectory`, `filesDirectory`, and `useTestDc` to the adapter.
- `src/Adapter/Tdlib.mjs` validates presence of Telegram application credentials, obtains the bridge, creates the client, orchestrates readiness and Telegram authorization, normalizes outcomes, redacts sensitive diagnostics, and closes the client.
- `src/Bridge/Tdl.mjs` receives `tdl` and `prebuilt-tdlib` through DI, chooses `TDJSON_PATH` or the prebuilt library, configures `tdl` once, and returns the configured bridge.
- `src/Lifecycle.mjs` registers Desk operation descriptors at startup and delegates TDLib shutdown to the adapter at TeqFW host shutdown.

The current adapter builds `tdl.createClient()` options from `apiId`, `apiHash`, and `useTestDc`; when current configuration provides them, it passes `databaseDirectory` and `filesDirectory` as separate filesystem options.
This is the existing two-key behavior, not an implemented `TDLIB_DIRECTORY` contract.

## Proposed Derivation — Not Implemented

After separate approval, `src/Config.mjs` would parse and validate trusted `PDE_DESK_TELEGRAM__TDLIB_DIRECTORY`, then select `test-dc` when `USE_TEST_DC=true` and `production` otherwise.
The future configuration/adapter boundary would derive:

```text
root = TDLIB_DIRECTORY
profile = USE_TEST_DC ? "test-dc" : "production"
databaseDirectory = <root>/<profile>/database
filesDirectory = <root>/<profile>/files
```

`src/Adapter/Tdlib.mjs` would still call `tdl.createClient()` with two distinct derived filesystem paths:

```js
tdl.createClient({
    apiId,
    apiHash,
    useTestDc,
    databaseDirectory,
    filesDirectory,
});
```

The logical root must never be supplied as both path options.
The implementation must guarantee that Test DC and Production resolve to different profile paths, while allowing each derived path to be a symlink, bind mount, or mounted volume selected by the trusted host.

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
- `test/integration/tdlib-test-dc.test.mjs` is the opt-in real TDLib Test DC path and currently requires the existing separate configuration directories.
- `test/acceptance/production.test.mjs` is the opt-in real Production TDLib acceptance path and currently requires the existing separate configuration directories.

No listed test currently verifies the proposed root derivation, because this documentation task deliberately does not implement or test that future configuration contract.
