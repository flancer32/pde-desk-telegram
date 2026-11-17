# Issue #16: Telegram Browser Resource Verification

Resolver: `flancer32/pde-desk-telegram`. Issue: https://github.com/flancer32/pde-desk-telegram/issues/16.

## Scope

This report verifies the current PDE v3 Browser Desk. The host uses TeqFW Web and Desk Web/Core; no PRT is part of the current target. Checks stay on the Resource happy path and the schema fail-fast boundary. Existing deterministic tests remain responsible for other operation and failure contracts.

## Changes

- Replaced multiline-unsafe text/query schema patterns with patterns over valid Unicode scalar values. Message text allows LF, CR, TAB and valid Unicode while excluding other C0/C1 controls and unpaired UTF-16 surrogates.
- Published `MtPeerNotFoundError` from the existing mtcute browser bundle and mapped `@mtcute/web` to that bundle in the TeqCMS template's import map. The Resource's runtime import previously had no browser mapping and prevented its module graph from loading.
- Updated the consumer skill with explicit grants, empty-source forwarding behavior, retry limits, flood-wait behavior and browser suspension limits.

## Evidence

- `node test/proof/telegram-browser/proof.mjs` — passed in headless Chromium 157.0.8103.38 (Snap) using a fresh temporary profile. The browser loaded the real Browser Resource modules, passed the Desk Web Resource-composition validator, found exactly one adapter with eleven Operations and `get_me` as the sole Default Exposition, refused a call before Session attachment, then completed synthetic `get_me`, `get_peer` and one matching `send_text` acknowledgment. The effect crossed the Resource once. The fake mtcute client made no Telegram requests.
- Draft 2020-12 validation using the environment's existing Python `jsonschema` validator — passed for eight `send_text`/`edit_message` cases compared with the real Adapter: multiline success; forbidden controls after LF/CRLF; empty and overlong text; closed-object rejection. Adapter tests separately cover astral text and unpaired surrogates after line breaks using JavaScript's ECMAScript regular-expression semantics.
- `npm test` — passed: 20 unit, 31 browser, 2 composition and 1 package test (54 total). The composition test also confirms the TeqCMS template maps `@mtcute/web` and TeqFW Web serves the bundle and mtcute WASM loader.
- `npm run typecheck` — passed.
- `npm run build:web` — passed.
- `git diff --check` — passed.
- `adsm-ctx validate .` — ADSM schema 0.8, zero errors and one existing warning: the `ctx/docs/filesystem.md` anchor `code/overview.md#browser-resources-and-delivery` was not validated.

## Limits

No Telegram authorization, credentials, live API calls, effect against a real account, deployment or clean installation was used. The Chromium run proves the local synthetic Resource path and host definition validation; it does not prove live Telegram behavior, full Desk installation/owner recovery or uninterrupted background execution. Browser suspension may interrupt operations. mtcute's shared client applies `maxRetryCount: 2` and `floodSleepThreshold: 0`; internal retries are bounded but a lost acknowledgment can still leave an unknown outcome. Effects are not automatically resent by the Resource.
