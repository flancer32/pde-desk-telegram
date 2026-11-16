# Issue #10: Teleproto Browser Feasibility

Date: 2026-11-16. Issue: https://github.com/flancer32/pde-desk-telegram/issues/10. Resolver: `flancer32/pde-desk-telegram`.

## Decision

**Overall: INCONCLUSIVE — teleproto is not yet proven eligible for driver work.** Keep mtcute as the primary driver and follow the existing plan's mtcute slice when that work is separately authorized. This proof changes no production dependency, adapter, operation, session or Desk state.

## Evidence

| Question | Result | Evidence |
| --- | --- | --- |
| Browser bundle, import and initialization | **PASS** | Project esbuild produced an unminified 2,707,817-byte bundle from 199 inputs. Headless Chromium imported it, initialized the browser crypto path, created `StoreSession` over a fake `localStorage`, and constructed `TelegramClient`. No Telegram transport was opened. |
| Browser transport and session dependencies | **PASS, bounded** | The browser package path selected WebSocket transport support and browser storage; a synthetic persistent session write succeeded. The bundle includes the `buffer` compatibility polyfill and `cifrante` crypto code. No separate WASM or other binary asset was emitted. Browser TCP, SOCKS and HTTP CONNECT transports are unavailable; use WebSocket or a relay. Live WebSocket connectivity was not attempted. |
| Synthetic models | **PASS** | `get_me` identity, typed user/channel peer IDs, one dialog and history items mapped to the proposal's shapes. IDs were strings or `BigInt` and remained decimal strings. A message retained text and set `hasNonText` for synthetic media. |
| Retry control | **PASS, invocation layer** | A stubbed `CONNECTION_NOT_INITED` error caused the configured invocation retry. `maxRetryCount: 0` limited the request loop to one queue dispatch. A generic post-dispatch acknowledgment error surfaced to the caller and the proof boundary represented it as `unknown-outcome`. The current source defaults to five total invocation attempts and sleeps through flood waits at or below its default threshold; call options can set `maxRetryCount: 0` and `floodSleepThreshold: 0`. |
| Duplicate-effect safety and transport acknowledgment | **INCONCLUSIVE** | Source inspection found that reconnect/session-state logic can requeue pending requests and that the invocation loop retries selected Telegram/network conditions. The controlled fake sender does not reproduce MTProto delivery, server-state probes, reconnects, or loss of an acknowledgment after a Telegram effect. Therefore this proof does not establish that a send can never produce a second effect attempt under transport recovery. |

The current proof package resolves `teleproto` through the unpinned npm dependency graph (`"teleproto": "*"`) and records no package-version number or lockfile, in line with Rapid Evolution. Its current direct dependency names include `big-integer`, `buffer`, `cifrante`, `mime`, `node-localstorage` and `socks`. The browser bundle did not include Node-specific storage and proxy modules matched by the proof; conditional browser implementations were bundled instead. It did include `buffer` as a compatibility polyfill.

## Smallest remaining proof

The unresolved point is transport-level effect behavior when delivery or acknowledgment is uncertain. Proving that requires a controlled MTProto link/session fixture capable of injecting server-state responses and reconnects around one effect request. The current bounded stub reaches the invocation boundary but not that protocol boundary. Do not add a broad network harness or claim an at-most-once guarantee from these results.

## Reproduction

See [the isolated proof README](../../../test/proof/teleproto/README.md). Run:

```sh
npm install --prefix test/proof/teleproto --no-package-lock
npm run --prefix test/proof/teleproto proof
```

The proof contains only synthetic data and fake transport/session state. It performs no Telegram authentication, messaging, LIVE deployment or production integration.
