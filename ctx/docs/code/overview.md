# Code Overview

## Scope of This Retained Document

Retained version-specific contract/design for unchanged source. Read [package target architecture](../architecture/overview.md) for the active target; browser PRT, Binding routing and host-owned Exposure here describe the retained profile only. This record does not certify target isolation or new APIs.

## Retained Content

- Path: `ctx/docs/code/overview.md`
- Changed: `20261018`

`src/Adapter.mjs` implements the public SDK Desk contract. `src/Session.mjs` owns the private client seam,
availability, safe identity/contact/chat/history projection, private cursors and bounded send tracking. `src/Cli/Plugin.mjs` mounts only allowlisted browser modules.
`web/init.mjs` is declarative. `web/authorization.mjs` adapts the POC's callback flow; `web/connect.mjs`
creates the mtcute client lazily inside the origin lock and destroys it before lock release.

`types.d.ts` owns Telegram aliases; public SDK types come from installed SDK Core/Desk. Explicit frozen
`__deps__` and canonical package namespaces wire DI. No PRT implementation import is needed.

Attach is trusted local setup after authorization, not an external access decision. Stale in-flight results
reject after detach/replacement. Optional identity keys are omitted; only safe integer IDs are stringified.
Unknown/expired/aborted invocations refuse before execution; expired completion is not returned as success.
Unexpected mtcute errors become fixed codes/messages, without raw error payloads. Read results reject after detach/replacement. Send dispatch uses one mtcute call with an abort signal;
post-dispatch failure/malformed acknowledgment becomes uncertain. A 250ms reserve precedes host deadline,
but suspended browsers or lost transport can still produce host timeout: delivery remains uncertain.
Send acknowledgment requires matching chat/text and a valid message ID. Session teardown cancels pending
sends. Up to 128 accepted invocation IDs remain in memory without eviction until teardown; replay and
capacity overflow refuse new effects. This is not durable cross-restart deduplication.

mtcute 0.32.3 `highlevel/methods/messages/send-text.js` generates randomId once and passes abortSignal
to `client.call`. Network manager migration retries reuse the request; session-connection re-enqueues
the same pending serialized RPC data. Transport retry is distinct from starting another sendText call.
RPC cancellation removes pending/queued work and may ask Telegram to cancel, without proving no effect.

`web/preferences.mjs` owns validated IndexedDB reconnect parameters (`pde-telegram-preferences`).
Setup retains one origin-lock-owned client, retries failed restoration with 1–60 second delay, and
preserves intent across pagehide/pageshow. Explicit close clears preferences before releasing the
client; logout clears preferences and requests revocation. Transient get_me errors no longer detach
the client. Only fixed revoked/invalid authorization reasons detach. Optional platform setup logs
contain fixed event/reason fields only, with writer-failure isolation.

`search_contacts` uses `getContacts()` inside the existing revision-checked read helper. It validates
trimmed 2–100-code-point queries and limits (default 10, max 20), normalizes NFKC/case for matching,
and explicitly projects positive safe IDs and optional 256-code-point names/username. No contact cache,
raw structures or search diagnostics are retained. SDK v1 lacks trimmed-length/pattern schema support;
local domain validation supplements public shape/bounds validation without a new SDK contract.

## Message Projection Invariant (2026-10-18)

For the current browser implementation, `src/Session.mjs#getHistory` explicitly projects `{messageId, chatId, date, text}` and never reads/spreads reaction metadata. `src/Adapter.mjs` publishes the same content-only schema with `additionalProperties: false`; `types.d.ts` includes no history reactions. Provider reactions may be populated, absent, malformed or unreadable without changing message content output. The [reaction separation decision](../architecture/overview.md) applies to the active package target as well as this retained browser execution profile.
No reaction-read method is currently implemented in main. Do not copy v1 method names, failure sentinels or TDLib state into browser history. Migration applicability is explained in the [published notes](../../../skills/pde-desk-telegram/references/reactions-migration.md).
