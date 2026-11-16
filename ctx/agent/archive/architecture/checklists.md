# Architecture Checklists

## Scope of This Retained Document

Retained version-specific contract/design for unchanged source. Read [package target architecture](../../../docs/architecture/overview.md) for the active target; browser PRT, Binding routing and host-owned Exposure here describe the retained profile only. This record does not certify target isolation or new APIs.

## Retained Content

- Path: `ctx/agent/archive/architecture/checklists.md`
- Changed: `20260821`

> Historical PDE v1 context, retained for migration evidence. Applies to `v0.x`, not the browser implementation in `main`. Current authority: `product/next-iteration.md` and `architecture/migration/overview.md` under `ctx/docs/`.

## PDE Boundary Review

- Is Owner consistently the only human principal?
- Is Client consistently external software, not a human/user/Actor?
- Does Runtime own Owner Session, OAuth, trusted Client identity, current Delegation evaluation, and audit?
- Does the Desk receive only Runtime-authorized deployment invocation?
- Is `resourceConnection` only an Owner Resource Connection, distinct from Client identity/token/Delegation/credential?
- Does no Desk, CLI, MCP projection, or local harness path become a Client-facing authorization bypass?
- Is implemented Telegram Capability distinguished from Runtime permission?
- Is an access token kept distinct from Delegation, with current Delegation evaluated by Runtime?

## Technical Drift Diagnosis

- Are credentials/session secrets confined to Desk trusted boundary?
- Is target explicit before any send and are Resource Connections never substituted?
- Does timeout/lost response remain uncertain without duplicate send?
- Does change add persistent state, integration, or external side effect requiring approval?
- Does package avoid Runtime implementation/transport dependency and preserve shared SDK contract boundary?

## Baseline Verification

- `teqfw-esm-validator src`
- `npm run typecheck`
- `npm test`
- `npm run test:plugin`
- `npm exec -- teq help`
- `git diff --check`
