# Product Role Model

- Path: `ctx/docs/product/roles.md`
- Changed: `20260820`

## DCR / Tool Boundary

The product participates in a DCR boundary where a request selects an External Identity specialized as a Telegram Identity, but not a Principal, authority profile, or secret mechanism. Caller authentication and Assistant topology are DCR concerns, not Tool-defined policy dimensions.

## Participants

### Principal

For this Tool, the Principal is the DCR Owner: both terms identify the same represented person. That person controls one or more Telegram identities, including user accounts and bots, and defines delegated authority through DCR.

### Assistant

The Assistant reasons about the Principal's intent and representation context. It selects an Operation ID, External Identity, target/resources, and arguments. It cannot select or access credentials, sessions, tokens, or authority configuration.

### DCR Runtime

DCR Runtime validates the generic request and authorizes or rejects it under the DCR Owner's policy before Tool invocation. It neither resolves Telegram credentials nor delegates enforcement to Tool reasoning; it does not decide Telegram capability compatibility.

### Telegram DCR Tool

The Tool declares Telegram operations, validates operation-specific input, resolves the DCR-authorized External Identity as a Telegram Identity inside the trusted boundary, selects the appropriate integration, determines compatibility, executes, and returns factual outcomes. It must not choose a more suitable Telegram Identity, correct the Assistant, expand authorization, or evaluate grants.

### Telegram

Telegram provides identity-specific technical capabilities and determines the external result. User identities may use User API / MTProto integrations; bot identities may use Bot API integrations.

## Telegram Tool Trusted Boundary

The Telegram Tool trusted boundary maps a DCR-authorized External Identity to a Telegram Identity, its configuration, credential/session material, and an appropriate adapter. The Assistant cannot retrieve, inspect, export, select, or use this material outside the Tool interface. DCR authorizes External Identity usage but is not a credential-bearing subsystem for Telegram.

## Role Invariants

- The Principal/DCR Owner remains the authority source while DCR Runtime enforces that person's policy.
- The Assistant chooses External Identity; DCR Runtime authorizes its use; the Tool determines Telegram compatibility and executes without authority reasoning.
- Telegram availability and Tool implementation never themselves grant permission.
- The current TDLib user-identity slice does not limit the durable role model.
