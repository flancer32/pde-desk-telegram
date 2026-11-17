# Issue #17 — LIVE Deployment Preflight

- Date: 2026-11-17
- Outcome: blocked before deployment; issue remains open.
- Target: `https://telegram.the.desk.pde.network/`
- Deployment candidate: `2b17819804b4cfdf6fa704198091b33cd172424d`

## Preflight evidence

- `main` contains the #16 browser composition changes. The current candidate adds only the deployment preflight/configuration preservation fix and diagnostic mode.
- Required GitHub secret names (`PDE_PACKAGES_READ_TOKEN`, `SSH_KEY`) and deployment variables (`HOST`, `SSH_HOST_FINGERPRINT`) are present. Secret values were not read or printed.
- The live SSH host ED25519 fingerprint matched the configured value: `SHA256:9DK/gaY+SLe2F0Q6NeB9Q359co7KJWBB7gYMQdX6FTg`.
- The public origin returned HTTP 200 for `/pde/about` and `/.well-known/pde-release`. Its active release is `4c1f9eb78bbadc14b798302c80c6798c426bf2a2-43605056804-1`. The response identifies Apache as the public HTTPS server and the active CSP contains `frame-ancestors https://garage.gate.pde.network`.
- The active HTML still has the older import map, without the `@mtcute/web` mapping from #16. The candidate browser bundle and WASM paths are not present in that older release.
- The latest previous LIVE run `43605056804` succeeded for SHA `4c1f9eb78bbadc14b798302c80c6798c426bf2a2`; the prior successful run was `43590566171` for SHA `10cb644b04b246b6a49d0e4673ae967e56a2780e`.
- The current workflow's remote read-only preflight failed with: `The active release has no regular .env file to preserve.` It therefore could not establish the source of the effective runtime configuration or safely carry it forward.

## Runs and host state

- Initial authorized deployment attempt: [workflow run 44059485109](https://github.com/flancer32/pde-desk-telegram/actions/runs/44059485109). Build, web smoke checks and release assembly succeeded. The publish step stopped during read-only preflight, before staging or switching `current`.
- Diagnostic preflight-only run: [workflow run 44060206910](https://github.com/flancer32/pde-desk-telegram/actions/runs/44060206910). It confirmed the missing active release `.env` and exited before staging, deployment or restart.
- A post-run public check still reports the same active release ID. No host release, service, browser storage, Telegram account, trust, grants or Policies were changed.

## Blocker and recovery state

The active application is configured with a trusted Office origin, but the active release has no regular `.env` file. The existing source may be a systemd `EnvironmentFile`, system-level environment, or another host-managed configuration. Its exact source was not inspected because it may contain secrets. Copying `.env.example` would discard effective settings; copying or constructing configuration from an unknown source would be unsafe.

No rollback is needed: `current` remains on release `4c1f9eb78bbadc14b798302c80c6798c426bf2a2-43605056804-1`, and the public endpoint still reports it. The candidate deployment was not activated. The next step is to identify the authoritative host configuration source and decide how new releases should consume it while preserving private values. No deployment retry is appropriate until then.

## Limits

No live deployment or post-deployment smoke test occurred. The guest browser application on the candidate release, dependency bundle/WASM delivery, and non-disruption reachability of Echo/Echo2, Office and Gate remain unverified. No Telegram authorization or Telegram operation was attempted.
