# Issue #20: Current Desk API and Desk Web Integration

## Result

Issue: [flancer32/pde-desk-telegram#20](https://github.com/flancer32/pde-desk-telegram/issues/20)

The ticket applies to this repository. Its accepted target was already represented in the Resource catalog and most of the application boundary. The installed package graph had fallen behind the upstream Desk API and Desk Web defaults, and the active migration context did not describe the current `consumerId` contract. The Resource did not serialize concurrent Operations, but no regression exercised independent progress through the current Desk Core.

## Plan and changes

1. Refresh the first-party Desk packages and the declared npm dependency graph from their default branches; keep the repository's lockfile-free policy.
2. Compare the latest public API and host composition with the accepted Resource contract. Preserve the eleven Operation codes, existing Definitions and effects, `get_me` Default Exposition, Telegram auth/session behavior, and Desk-owned Consumer Policy authorization.
3. Add a deterministic integration check through the installed Desk Core DI namespace and public Wire/API contracts. Verify `consumerId`, default enrollment Policy, an explicit Policy grant and refusal, and progress of an unrelated request while a controlled Telegram request is unresolved.
4. Update active integration context, consumer instructions and the focused test map. Adapt the synthetic browser fixture to the current Desk Core Policy methods and enrollment model.
5. Run the focused and package checks, inspect persistence compatibility, and record limits without exercising live Telegram or deployment.

The Resource API and composition already matched the latest eleven-Operation contract, so no Telegram execution or authentication implementation change was needed. The integration test is `test/integration/consumer-execution.test.mjs`; it is part of `npm test` through `test:composition`.

## Refreshed dependency revisions

`npm update` completed with no tracked lockfile. The installed first-party graph was:

| Package | Installed revision |
| --- | --- |
| `@flancer32/pde-desk-api` | `71feda94a207acacfb8696024d4b0dd967b53251` |
| `@flancer32/pde-desk-app-web` | `12f0241faee97a368854f9be56a431fb1ba63489` |
| `@flancer32/pde-desk-core` | `639dd13e3201a1eb1b7fb3713ba7d6a56133eaa3` |
| `@flancer32/pde-wire` | `9d447fd8dfb7c491bea0c3eee2a082dd2833875b` |

## Verification checklist

| Check | Result | Evidence and limits |
| --- | --- | --- |
| All eleven existing Operations and JSON Schema Definitions remain present | Pass | `npm test`; Adapter unit suite and Resource composition checks |
| `get_me` is the only Default Exposition | Pass | Composition tests and Desk Core enrollment in `consumer-execution.test.mjs` |
| Current Desk Core passes frozen `{gateId, accountId, consumerId}` to the Resource | Pass | Signed synthetic Wire requests through installed Desk Core `receive()` and the actual Telegram adapter composition |
| Default enrollment, explicit `get_peer` grant and ungranted `send_text` refusal | Pass | The same current-Core integration test; denied send provider call count remains zero |
| Independent processing while one Telegram identity request remains pending | Pass | `get_peer` completes through current Desk Core while controlled `get_me` is unresolved |
| Existing Resource regressions: projections, paging, forwarding preflight, effect acknowledgments and uncertainty | Pass | Full Adapter, Session and mtcute port suites in `npm test` |
| Authentication, session lifecycle, cancellation, storage and secure setup regressions | Pass | Browser unit suite in `npm test`; these use controlled clients and browser storage |
| Installed Desk Web shared Policy editor and delivered Browser Resource smoke | Pass | `node test/proof/telegram-browser/proof.mjs` with Chromium 157; synthetic client and owner/viewer documents, no Telegram network |
| Browser bundle build | Pass | `npm run build:web` |
| Type checking | Pass | `npm run typecheck` |
| ADSM context structure | Pass with one warning | `adsm-ctx validate`: schema 0.8, zero errors; one existing unresolved local link anchor in `ctx/docs/filesystem.md` |
| ESM convention check | Pass | `teqfw-esm-validator src --profile type-regular` |
| TeqFW topology check | Existing violations | `teqfw-platform .` reports five `unit-test.orphan-mapping` violations: current unit tests target browser modules under `web/`, while this validator rule expects matching modules under `src/`. No topology change was needed for this issue. |
| Whitespace check | Pass | `git diff --check` |

## Persistence and downstream handoff

The refreshed Desk Core accepts persisted state version 4. Its current validator rejects other state versions; the package documentation says version-3 state is not migrated or reset automatically and requires an explicit compatible migration before that state can use the current Core. This change does not inspect, reset or migrate browser storage. Existing installations must retain their state and follow the owning Desk Core migration path before upgrading across that state boundary.

The active host now resolves current Desk API, Desk Web, Desk Core and Wire default branches. Desk Web/Core continue to own attachment, Consumer enrollment, Policy synchronization, verification and invocation routing. Telegram remains a Resource with no per-chat restriction, queue, retry subsystem or separate authorization transport. No upstream code or deployment was changed.

## Limits

The Core integration uses actual installed Desk Core, Wire and Resource code with synthetic signed Gate identity and a controlled Telegram client. Browser checks use synthetic browser documents and responses. They do not establish live Gate/Office interoperability, live Telegram authorization or messaging, use of existing browser sessions, or deployment acceptance.
