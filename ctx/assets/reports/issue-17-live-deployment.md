# Issue #17 — LIVE Deployment and Read-only Smoke

- Date: 2026-11-17
- Outcome: deployed successfully; guest browser smoke passed.
- Public origin: `https://telegram.the.desk.pde.network/`
- Commit: `072518ec97b46acd7e99c27988b9209628016fcd`
- Release: `072518ec97b46acd7e99c27988b9209628016fcd-44065609218-1`
- Deployment run: [44065609218](https://github.com/flancer32/pde-desk-telegram/actions/runs/44065609218)
- Read-only preflight: [44065399758](https://github.com/flancer32/pde-desk-telegram/actions/runs/44065399758)

## Configuration and recovery

The LIVE workflow connected to `telegram.the.desk.pde.network` using the repository `HOST` variable. The dedicated service is `pde-desk-telegram.service`, listening on `127.0.0.2:4062`, with releases under `/home/pde-desk/app/telegram`. Preflight confirmed that systemd uses `/home/pde-desk/private/telegram/app.env`; values were not printed. The release `.env` is generated from `.env.example`, mapping the existing host, port and trusted Office settings to TeqFW configuration keys.

Preflight confirmed the previous `current` target was the existing release `f07be4536020a675a7154ed3947780c8df66811a-44063465294-1` and that it was available as a rollback target. The workflow does not perform automatic rollback; an operator can restore that target and restart the dedicated service if needed.

## Deployment and smoke evidence

The deployment workflow completed successfully. The public `/.well-known/pde-release` endpoint reports the deployed release above. `/pde/about` returned HTTP 200. The HTML import map points `@mtcute/web` to `/own/vendor/Mtcute.mjs` and `@mtcute/wasm` to `/vendor/mtcute/index.js`; the CSP retains `frame-ancestors https://garage.gate.pde.network`.

All checked browser resources returned HTTP 200 with expected types: `/pde/desk/desk-entry.mjs`, `/pde/desk/desk.css`, `/own/application.mjs`, `/own/vendor/Mtcute.mjs`, `/vendor/mtcute/index.js`, `/vendor/mtcute/mtcute.wasm` and `/vendor/mtcute/mtcute-simd.wasm`.

Chromium loaded `/pde/about` in a new temporary profile with the Desk application mounted and no module/network errors. The profile had no saved Desk or Telegram state. No Telegram authorization or authenticated operation was attempted.

Read-only GET checks followed each site's normal redirect and returned HTTP 200: Echo (`echo.the.desk.pde.network/pde/about`), Echo2 (`echo2.the.desk.pde.network/pde/about`) and Gate/Office (`garage.gate.pde.network/office/`). No configuration, service or data on those installations was changed.

## Fix and local checks

The first post-deployment browser smoke exposed missing Desk browser JavaScript and CSS. Commit `072518e` registers the dependency-provided Desk asset inventory as TeqFW Web static sources and adds focused composition coverage for the entry module and stylesheet. It also removes an unused deployment check for `DELIVERY_ORIGIN`. `npm run typecheck`, `npm run test:composition`, and `node --test .github/deployment/release.test.mjs` passed; the LIVE workflow build and release checks also passed.

## Limits and handoff

This verifies deployment, public asset delivery and an unconnected guest view. It does not verify Telegram login, real Telegram operations, Office attachment or PDE invocation. The Person can open the deployed Desk in the intended browser profile and decide separately whether to configure Telegram and authorize a real account session. Existing browser profiles and their storage were not accessed or modified.
