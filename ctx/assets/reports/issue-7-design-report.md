# Issue 7 Design Report

Date: 2026-11-16. Issue: https://github.com/flancer32/pde-desk-telegram/issues/7. Resolver: `flancer32/pde-desk-telegram`.

## Result

The issue belongs to this Telegram Browser Desk and requests architecture and implementation planning only. The proposal and phase plan are in [design](../../docs/architecture/proposals/telegram-agent-api.md) and [plan](../../docs/architecture/proposals/telegram-agent-plan.md). They are pending Person review; no new Operation, policy, runtime, dependency declaration, live deployment or Telegram action was introduced. The stale description of the current API execution context was corrected.

## Checklist evidence

- **Catalog and scenarios:** PASS — ten MVP Operations cover identity, discovery, dialog attention, history/thread, search, send/reply, edit, forward and read state; delete, media bytes and reactions are deferred. Each MVP row has inputs/results and permissions; shared pagination and outcome rules apply.
- **Domain and provider boundary:** PASS for design — typed canonical peer and scoped message IDs, sample JSON, model fields, bounded cursors, Client Port and version-specific SDK assessment are documented. Browser behavior and effect retry guarantees require the future proof; they are not claimed as verified.
- **Local policy:** PASS for design — verified Consumer tuple and Telegram account, deny-first read/write scopes, filtering and resolution, settings, account changes and action modes are specified. Delayed confirmation is explicitly blocked until Core can recheck current Policy after the Person decision.
- **Migration and authority:** PASS — all six existing Operations are mapped, default `get_me` and existing grants remain unchanged, new grants require deliberate decisions; the proposal is not accepted product authority. ExecutionContext was checked against installed `@flancer32/pde-desk-api/types.d.ts`, and the final pre-execution Core check against installed `@flancer32/pde-desk-core/src/Desk.mjs`.
- **Implementation, tests and usage documentation:** PASS for planning — separately executable slices specify context, focused controlled checks and user documentation; no tasks assigned. Human review and approval of decisions precede implementation.
- **Operation codes, migration coverage, local links:** PASS — focused script checked ten distinct code names against PDE syntax and length, all six old codes in the migration map and proposal-local links. `git diff --check` passes.
- **ADSM structural validation:** PARTIAL — new document header errors were fixed. `adsm-ctx adsm-ctx:validate` still reports three pre-existing project-wide errors: missing `ctx/docs/verification` and its `AGENTS.md`, and schema metadata `0.1.0` versus installed validator target `0.8`; zero warnings. Context schema migration is outside this issue and was not silently performed.
- **Runtime, typecheck, live acceptance:** NOT RUN — documentation-only issue prohibits executable implementation, deployment and live Telegram activity. These checks would not establish approval or feasibility of the proposed design. `npm install` only provided declared packages for source inspection; no package manifest was changed.

## Open findings and decisions

The published teleproto 1.233.0 package declares browser exports and its README claims browser support; its online FAQ says the opposite. Its declarations expose request retries and flood sleep, so single-attempt effect semantics need source-level validation and a bounded fixture before adoption. The Person must review the catalog, scope defaults, action modes, migration and future proof as listed in the plan. Confirmation UI is not safely implementable using only the current Resource context.
