# Issue #19: Mobile QR Login Recursion and LIVE Deployment

## Result

Issue: [flancer32/pde-desk-telegram#19](https://github.com/flancer32/pde-desk-telegram/issues/19)

The issue applies to this repository. The reported stack matched `web/app/authorization.mjs` wrapping mtcute's private `client._client.call`. The installed SDK's public `signInQr` implementation dispatches its Telegram requests through that client call path, so the diagnostic wrapper could re-enter dispatch and overflow the stack.

Commit [`34b62a1`](https://github.com/flancer32/pde-desk-telegram/commit/34b62a11596d2f8033b4cd1ea736562618fc4278) was pushed to `main` and deployed to LIVE. The Person's real Telegram authorization and mobile interaction remain unverified and are the only outstanding acceptance step.

## Plan and changes

1. Remove interception and restoration of private mtcute `call` and SRP methods. Retain diagnostics at the public `signInQr` boundary and documented callbacks, with bounded phase/category/error-class fields.
2. Add deterministic tests for successful QR token delivery through an SDK-like private call path, sanitized failure diagnostics, QR/phone switching, cancellation and existing-session restoration.
3. Make QR expiry, rendering, rate-limit and generic failure feedback accurately offer retry or phone login after the canvas is cleared.
4. Replace stale single-origin LIVE checks with the exact current HTTPS allowlist for Garage and Star. Continue copying values from the host-owned EnvironmentFile without modifying it.
5. Update ADSM code/environment context, README and consumer skill. Run focused checks, read-only preflight, deployment and read-only production endpoint checks.

## Verification checklist

| Check | Result | Evidence / limits |
| --- | --- | --- |
| QR happy path issues a token through SDK-like private dispatch without method interception | Pass | `test/browser/authorization.test.mjs`; original private `call` function remains unchanged |
| QR failure diagnostics are bounded and omit raw provider details and token text | Pass | Focused authorization regression |
| QR expiry, rate limit and generic failure avoid instructions to scan a cleared canvas | Pass | Focused authorization tests check actionable retry/phone guidance |
| Phone switch, cancellation and saved-session restoration remain intact | Pass | Existing browser authorization/connect tests |
| Browser test suite | Pass, 33/33 | `npm run test:browser` |
| Browser assets build | Pass | `npm run build:web` |
| Release archive contents | Pass | `node --test .github/deployment/release.test.mjs` |
| Whitespace and exact-origin workflow assertions | Pass | `git diff --check`; both exact-list assertions present |
| ADSM Context validation | Pass, 0 errors / 0 warnings | `adsm-ctx validate` for this repository; schema 0.8 |
| General typecheck | Omitted per Person's instruction | An attempted `npm run typecheck` reported missing `teleproto` modules in unrelated `test/proof/teleproto/*`; no changes were made for that optional check |
| Read-only LIVE preflight | Pass | [Workflow run 45021344785](https://github.com/flancer32/pde-desk-telegram/actions/runs/45021344785); verified current release, service, allowlist and rollback target; no staging/deploy |
| LIVE deployment | Pass | [Workflow run 45021438605](https://github.com/flancer32/pde-desk-telegram/actions/runs/45021438605) |
| LIVE release endpoint | Pass, HTTP 200 | `/.well-known/pde-release` reports `34b62a11596d2f8033b4cd1ea736562618fc4278-45021438605-1` |
| LIVE Desk config | Pass, HTTP 200 | `/pde/desk/desk-config.mjs` contains both exact trusted origins |
| LIVE CSP | Pass | `frame-ancestors https://garage.gate.pde.network https://star.gate.pde.network` |
| QR module delivery | Pass, HTTP 200 | `/own/app/authorization.mjs` and `/own/vendor/QrCode.mjs` served as JavaScript |
| Real Telegram login or message send | Not performed | No credentials, QR scan, login or messaging used |
| Interactive mobile Chrome verification | Pending Person | Confirm QR appears on POCO Chrome, completes login, and phone fallback remains usable if needed |

## Context and integrity

Updated `ctx/docs/code/overview.md` with the public `signInQr` diagnostics boundary and `ctx/docs/environment/deployment.md` with the currently accepted host allowlist and release mapping. Updated README and the consumer skill with QR/phone setup guidance and deployment status. The host EnvironmentFile, Telegram browser storage, existing sessions, Desk identity, Gate Trust and Policies were not changed by the deployment workflow.
