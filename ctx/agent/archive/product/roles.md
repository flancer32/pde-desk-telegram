# Product Role Model

## Scope of This Retained Document

Retained version-specific contract/design for unchanged source. Read [package target architecture](../../../docs/architecture/overview.md) for the active target; browser PRT, Binding routing and host-owned Exposure here describe the retained profile only. This record does not certify target isolation or new APIs.

## Retained Content

- Path: `ctx/agent/archive/product/roles.md`
- Changed: `20260821`

> Historical PDE v1 context, retained for migration evidence. Applies to `v0.x`, not the browser implementation in `main`. Current authority: `product/next-iteration.md` and `architecture/migration/overview.md` under `ctx/docs/`.

## PDE / Desk Boundary

PDE Runtime owns the complete access decision.
The Desk receives only a Runtime-authorized invocation and does not define Owner authentication, Client identity, OAuth, Delegation, or global authorization dimensions.

## Participants

### Owner

The Owner is the one human represented by PDE.
Through an Owner Session, the Owner controls Telegram Resource Connections and approves/revokes Delegations in Runtime.

### Client

Client is external software, for example an MCP client or custom application.
It may use a Telegram Capability only after Runtime establishes trusted Client context and current Owner Delegation permits the requested Resource/Capability.
The Desk does not require or define one Client-registration mechanism.

### PDE Runtime

Runtime establishes Owner Session, establishes trusted Client identity where required, validates tokens, evaluates current Delegation, and invokes the Desk only on allow.
It does not resolve Telegram credentials or decide Telegram API compatibility.

### Telegram Desk

The Desk declares operations, validates operation-specific input, resolves authorized `resourceConnection` as a Telegram Resource Connection inside trusted boundary, selects appropriate integration, determines compatibility, executes, and returns factual outcome.
It must not choose a different Resource Connection, expand authorization, or evaluate Delegation.

### Telegram

Telegram supplies Resource Connection-specific technical Capabilities and determines external results.
User connections use User API/MTProto via TDLib; bot connections use Bot API.

## Role Invariants

- Owner is the only modeled human principal.
- Client is software, not a third-party user.
- Runtime authorization precedes deployed Desk execution.
- Telegram availability and Desk implementation never themselves authorize access.
- Current TDLib user slice does not limit durable Owner Resource model.
