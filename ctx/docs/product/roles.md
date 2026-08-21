# Product Role Model

- Path: `ctx/docs/product/roles.md`
- Changed: `20260821`

## PDE / Desk Boundary

PDE Runtime owns the complete access decision.
The Desk receives only a Runtime-authorized invocation and does not define Owner authentication, Client identity, OAuth, Delegation, or policy dimensions.

## Participants

### Owner

The Owner is the one human represented by PDE.
Through an Owner Session, the Owner controls Telegram Resource connections and approves/revokes Delegations in Runtime.

### Client

Client is external software, for example an MCP client or custom application.
It may use a Telegram Capability only after Runtime establishes trusted access and active Owner Delegation/policy permits the requested Resource/Capability.

### PDE Runtime

Runtime establishes Owner Session, manages trusted Client/OAuth access, validates tokens, evaluates Delegation/policy, and invokes the Desk only on allow.
It does not resolve Telegram credentials or decide Telegram API compatibility.

### Telegram Desk

The Desk declares operations, validates operation-specific input, resolves authorized `External Identity` as Telegram Identity inside trusted boundary, selects appropriate integration, determines compatibility, executes, and returns factual outcome.
It must not choose a different Resource connection, expand authorization, or evaluate Delegation.

### Telegram

Telegram supplies identity-specific technical Capabilities and determines external results.
User connections use User API/MTProto via TDLib; bot connections use Bot API.

## Role Invariants

- Owner is the only modeled human principal.
- Client is software, not a third-party user.
- Runtime authorization precedes deployed Desk execution.
- Telegram availability and Desk implementation never themselves authorize access.
- Current TDLib user slice does not limit durable Owner Resource model.
