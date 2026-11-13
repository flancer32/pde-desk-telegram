# Testing and Evidence

- Path: `ctx/docs/code/testing.md`
- Changed: `20261113`

Choose focused deterministic checks according to the changed slice and current package scripts. Verify application composition and delivery, assets and startup; controlled Session/client restoration; Operation validation and bounded projections; and confirmed, pre-dispatch refusal and uncertain send outcomes. Adapt useful v2 tests but do not treat their SDK v1/PRT assertions as v3 evidence. Test the real v3 Adapter composition for migrated Operations. Use controlled client and browser-storage substitutes; do not build a broad network or browser E2E framework.

For packaging, verify installation/build, release contents and controlled startup from the release. Browser installation readiness requires evidence from the supported Chromium profile and delivered manifest/assets, not a manifest alone. Record actual commands and results; passing local fixtures does not establish live Telegram authentication, live message sending, production deployment or uninterrupted background execution.

Never execute real Telegram authorization, send or live deployment without separate explicit permission. Documentation-only changes use context validation and `git diff --check`, without unrelated runtime suites. Report validator failures accurately. Re-run passing checks only after changes that could affect them.
