# Issue #15: Text Effect Corrections

Resolver: `flancer32/pde-desk-telegram`. Issue: https://github.com/flancer32/pde-desk-telegram/issues/15.

## Current v3 scope

This report records corrections in the Browser Desk Resource. Desk Core policies, its eleven Operation catalog, and the `get_me` Default Exposition are unchanged. The Resource continues to own Telegram behavior through the existing Session and mtcute client; no second transport or retrying Resource invocation was added.

## Changes

- `send_text` and `edit_message` now allow LF, CR/LF and TAB while rejecting other Unicode control characters, malformed Unicode, empty text and text longer than 4096 Unicode code points. The public JSON Schema matches the control-character allowance and rejects unpaired UTF-16 surrogates as well.
- Forward preflight now requires every inspected source to contain a non-empty string and have no media. Missing messages, `null` text, empty text, media and mixed batches fail before the single forwarding call.
- The existing browser client is wrapped with mtcute's supported `withParams({maxRetryCount: 2, floodSleepThreshold: 0})`. Installed mtcute source confirms that the shared `maxRetryCount` bounds internal-error retries to two retries after the initial request. A zero flood sleep threshold surfaces positive flood waits immediately instead of sleeping and retrying. Request-level parameters retain these defaults unless explicitly overridden; this Desk's current calls do not override them.
- The bound applies to authorization, reads and effects on the same client. Healthy requests are unchanged; on flood wait, the provider response is returned for the existing flow to surface. Random IDs are created before `client.call`, and middleware retries reuse the same request context and IDs. This preserves mtcute/Telegram duplicate protection for send and forward without claiming exactly-once transport or delivery.
- Installed `_normalizeInputText` source returns string input unchanged. The Resource's exact acknowledged-text comparison therefore remains appropriate for the supported string-only send/edit contract.
- Effect outcomes remain evidence-based: the Resource makes one invocation, and ambiguous post-dispatch failures or incomplete acknowledgments remain `unknown-outcome` without automatic resend.

## Focused verification

- Adapter and browser-connect checks cover multiline LF/CRLF/TAB, Unicode, forbidden controls, refusal before dispatch, text-only forwarding preflight and the retry policy passed to mtcute.
- `node --test test/unit/Adapter.test.mjs test/browser/connect.test.mjs test/unit/MtcuteClientPort.test.mjs` — passed, 27 tests.
- `npm test` — passed: 19 unit, 31 browser, 2 composition and 1 package test (53 total).
- `npm run typecheck` — passed.
- `npm run build:web` — passed.
- `git diff --check` — passed.
- `npm run check:context`, `npm run check:topology` and `npm run check:esm` are not defined in this repository's package scripts. A direct ADSM validation is recorded after the report was added.

No Telegram authorization, live message send, read-state change or deployment was performed. Synthetic tests establish local contracts only and do not establish live Telegram delivery or flood-wait behavior.
