# Architecture Supervision

## Scope of This Retained Document

Retained version-specific contract/design for unchanged source. Read [package target architecture](../../../docs/architecture/overview.md) for the active target; browser PRT, Binding routing and host-owned Exposure here describe the retained profile only. This record does not certify target isolation or new APIs.

## Retained Content

- Path: `ctx/agent/archive/architecture/supervision.md`
- Changed: `20260821`

> Historical PDE v1 context, retained for migration evidence. Applies to `v0.x`, not the browser implementation in `main`. Current authority: `product/next-iteration.md` and `architecture/migration/overview.md` under `ctx/docs/`.

## Human-Agent Supervision Principle

Humans own architecture direction, authority boundaries, and unresolved security decisions.
Agents may refine documents/implementation inside accepted boundaries but must surface drift rather than silently alter the access model.

## Mandatory Approval Cases

Approval is required for new authority boundary, persistent state, external integration, public contract, Capability expansion, or any attempt to move Owner Session, OAuth, Client access, Delegation, or audit into this Desk.

## Drift Signals

- Desk is described as Runtime, OAuth server, authorization service, AI assistant, or MCP tool.
- Documentation introduces Actor, external-human-user, or Principal model.
- Direct facade, web setup, MCP projection, or adapter is treated as Runtime authorization bypass unless the deployed host proves the Runtime boundary.
- `resourceConnection` becomes Client identity, a token, Delegation, credential, or implicit default.
- A token is treated as current Delegation or as authorization to call this Desk without Runtime evaluation.
- Credentials/session material appears in AI-visible outputs, logs, fixtures, or source control.
- Desk selects/substitutes Resource Connection/recipient or retries an uncertain send automatically.
- Code introduces state/integration absent from product/architecture docs.

## Pre-Code Check Order

```text
product
  → architecture
  → environment
  → code
```
