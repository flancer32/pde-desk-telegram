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

The assessed teleproto package metadata and README claim browser support; its online FAQ says the opposite. Its declarations expose request retries and flood sleep, so single-attempt effect semantics need source-level validation and a bounded fixture before adoption. The Person must review the catalog, scope defaults, action modes, migration and future proof as listed in the plan. Confirmation UI is not safely implementable using only the current Resource context.


## Issue 8 follow-up — 2026-11-16

Resolver: `flancer32/pde-desk-telegram`. The refinement is documented in the [proposal](../../agent/proposals/telegram-agent-api.md) and [implementation plan](../../agent/proposals/telegram-agent-plan.md); the architecture paths remain pointers to those unapproved agent artifacts. Proposal status remains pending Person review.

- **Teleproto proof moved to first slice:** documented a bounded browser bundle/import, transport/session and effect-retry feasibility checklist with explicit fail conditions. Scope excludes real login, messages, deployment and production dependency changes. If unsuitable, mtcute remains primary and the provider-neutral Client Port stays.
- **Direct lookup restored:** the catalog has eleven distinct Operations and adds `get_peer({peerId})` for exact canonical IDs. It is distinct from discovery, applies read scope, resolves only account-accessible peers and avoids revealing denied-peer existence. Client Port, model, migration, plan and review checklist align.
- **Local access semantics clarified:** policy binds the verified Consumer tuple and Telegram account identity; missing policy and account mismatch deny new scoped Operations. Read/write allow and deny sets are distinct; wildcard grants are explicit and deny wins. Group/channel grants do not expose members' private dialogs; nested peer projections, participant metadata, search, forwards and reply targets stay within each referenced peer's scope. Person Settings can select available peers independently of Consumer permissions.
- **`get_me` migration preserved:** its current identity schema, Default Exposition and already-authorized behavior remain during introduction. Local policy storage alone does not revoke it; no old grant is translated or widened. The migration map keeps existing Operations until an explicitly reviewed migration.
- **Confirmation boundary retained:** `confirm` remains fail-closed until a separate accepted Desk Core mechanism can recheck current Operation Policy after delayed Person confirmation, alongside the current local scope. No Gate online revalidation or Resource-only substitute is proposed.
- **Contract consistency:** reviewed the current repository product, architecture and Resource contract, the installed public Desk API types, and canonical pde-skill Desk, Invocation/Execution and Consumer Access documents. The proposal keeps the verified ExecutionContext tuple descriptive, treats `invocationId` as correlation only, leaves Operation authorization with Desk Core, and preserves one-attempt/unknown-outcome semantics. The proposal remains unapproved and does not imply implementation or permission changes.
- **Focused checks:** proposal catalog count and unique code syntax, migration coverage, required terms and local Markdown links were checked; `npm update` completed with dependencies already up to date; package manifests and lockfile-free policy are unchanged; `git diff --check` passes. This is documentation evidence only, not a browser feasibility result or live acceptance.
