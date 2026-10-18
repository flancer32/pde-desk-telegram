# TDLib Adapter Mapping

- Path: `ctx/docs/code/tdlib-adapter.md`
- Changed: `20261018`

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

## History Page Assembly (v1)

`getChatHistory` fills the public `limit` (1–100, default 50) from successive TDLib batches, with each request limited to the remaining capacity and `only_local: false`.
A short non-empty batch must be followed; only an empty batch proves exhaustion for this read.
The provider is TDLib 1.8.66 (`prebuilt-tdlib@0.1008066.0`, commit `022d60202e446ad1287b9fb68e687c8a0760788b`). Its [OrderedMessages::get_history implementation](https://github.com/tdlib/td/blob/022d60202e446ad1287b9fb68e687c8a0760788b/td/telegram/OrderedMessage.cpp#L346-L445) skips an existing anchor at `offset: 0`; `offset: -1` can include it. Preserve this version-specific fact despite the schema's ambiguous “exactly the message” wording. Do not subtract from IDs: TDLib message identifiers have an internal format.

`beforeMessageId` and each internal cursor are exclusive bounds. Compare IDs with `BigInt`; suppress overlapping IDs and enforce strictly decreasing accepted IDs. The output preserves normalized content and reply metadata and deliberately excludes reactions.
A non-empty batch with no accepted older messages, invalid IDs, malformed message data, or out-of-order accepted messages fails the operation. A later TDLib error also fails the entire operation; do not publish an incomplete successful result.
Each non-terminal batch contributes at least one message, so assembly makes at most `limit + 1` TDLib calls, including a possible final empty probe. It stops immediately when the limit is filled.
`nextBeforeMessageId` remains the oldest returned ID for every non-empty page, including a final short page; an empty page omits it. It is a continuation position, not proof that older messages exist. The next operation may therefore return an empty page.
Diagnostics contain the last TDLib request, `tdlibRequestCount`, cumulative raw `responseMessageCount`, safe cursor IDs, and elapsed time; message text and raw reaction containers remain redacted.

Regression tests in `test/unit/Adapter/Tdlib.test.mjs` model exclusive provider cursors independently, cover an initial one-message batch followed by more data, deleted anchors, final short/empty pages, one-message batches at limit 100, overlaps/duplicates, unordered/stalled batches, and failures during assembly.

## Separate Reaction Read Contract (v1)

`normalizeHistoryMessage` deliberately ignores TDLib reaction snapshots for both `getChatHistory` and `getMessage`, whether aggregates are populated, absent, empty or malformed. `Pde_Desk_Telegram_History_Message` and both descriptor output schemas contain no reaction field. The Telegram service rejects an adapter message that includes unsupported fields, including `reactions`, rather than leaking them through a spread.

TDLib 1.8.66 can omit `interaction_info` for a message whose separate server list contains reactions. `only_local: false` permits missing history to load; it does not force cached reaction refresh. The decision and bounded live evidence are in [architecture decisions](../architecture/decisions.md). Do not infer a negative reaction-presence flag from history.

`getMessageReactions` implements `telegram.message.reactions` under the separate `telegram.reactions.read` Capability, accepting 1–100 unique IDs per chat. Default totals-only mode requests `limit: 1`; `includeBreakdown: true` collects complete pages of 100, at most 100 pages per message. At most four messages run concurrently, and results preserve input order. Missing cached metadata must not prevent a list query.

Each successful item has a non-negative safe integer `totalCount`; a successful empty list is zero. Each failed item has `status: failed`, `totalCount: -1` and a safe `error`, with no `reactions`. This sentinel is mandatory and means unknown; it is not a count and must never participate in ranking or sums. Reject missing/other negative failure sentinels and negative success counts at the service boundary. Whole-operation errors retain the existing outer outcome envelope and do not fabricate per-message results.

`MSG_ID_INVALID`, unavailable lists, tags, duplicate entries/cursors, malformed/incomplete pages, changing totals and page-bound failures remain unknown. Paid reactions are unsupported and `paidReactionsIncluded` remains false. Raw list entries contain reactor identities; identities and opaque offsets must not escape normalization or diagnostics. No read/view-state changes, sends, reaction mutations, cache-refresh barrier, background polling or new store are introduced.

A full-period ranking must explicitly check all period messages and report unresolved failures. Its completeness is not proved merely by requesting every ID. The consumer, not the adapter, sorts positive successful totals and includes the entire fifth-message tie group. A batch MTProto aggregate method exists below the TDLib JSON API; this contract change does not add an extension or a new provider.
