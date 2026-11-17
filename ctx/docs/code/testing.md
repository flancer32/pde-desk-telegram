# Testing and Evidence

- Path: `ctx/docs/code/testing.md`
- Changed: `20261117`

Choose focused deterministic checks according to the changed slice and current package scripts. Verify application composition and delivery, assets and startup; controlled Session/client restoration; Operation validation and bounded projections; and confirmed, pre-dispatch refusal and uncertain send outcomes. Adapt useful v2 tests but do not treat their SDK v1/PRT assertions as v3 evidence. Test the real v3 Adapter composition for migrated Operations. Use controlled client and browser-storage substitutes; do not build a broad network or browser E2E framework.

The Telegram slice uses focused Adapter, Session and mtcute port unit tests plus `test/plugin/Resolution.test.mjs` for Desk Web composition and evidence-bearing results. Checks cover all eleven Operation Codes, the sole `get_me` Default Exposition, canonical projections, bounded read cursors, effect acknowledgments, text-only forwarding preflight, uncertain outcomes and one Resource-level dispatch. Pair them with `npm run typecheck`; no live Telegram request is part of the check. Source-level retry evidence and its limits are recorded in the [text-effects report](../../assets/reports/issue-14-telegram-text-effects.md).

`node test/proof/telegram-browser/proof.mjs` runs the focused synthetic Chromium path for delivered Browser Resource modules, Desk Web composition validation, one identity/peer read and one acknowledged text effect. It is not full installation or live-provider acceptance; see the [issue #16 report](../../assets/reports/issue-16-telegram-browser-verification.md).

For packaging, verify installation/build, release contents and controlled startup from the release. Browser installation readiness requires evidence from the supported Chromium profile and delivered manifest/assets, not a manifest alone. Record actual commands and results; passing local fixtures does not establish live Telegram authentication, live message sending, production deployment or uninterrupted background execution.

Never execute real Telegram authorization, send or live deployment without separate explicit permission. Documentation-only changes use context validation and `git diff --check`, without unrelated runtime suites. Report validator failures accurately. Re-run passing checks only after changes that could affect them.

Project testing checks engineering health and conventions. The cross-cutting [Verification Layer](../verification/AGENTS.md) holds durable specifications for bounded product observations; it is not evidence or an additional authority level. No product verification coverage follows from the presence of that boundary. Keep observations and reports separate, and state the reach and limitations of each check.
