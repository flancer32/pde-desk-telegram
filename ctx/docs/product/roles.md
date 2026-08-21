# Product Role Model

- Path: `ctx/docs/product/roles.md`
- Changed: `20260820`

## PDE / Desk Boundary

The product participates in a PDE boundary where a request selects an External Identity specialized as a Telegram Identity, but not a Principal, authority profile, or secret mechanism. Caller authentication and Assistant topology are PDE concerns, not Desk-defined policy dimensions.

## Participants

### Principal

For this Desk, the Principal is the PDE Owner: both terms identify the same represented person. That person controls one or more Telegram identities, including user accounts and bots, and defines delegated authority through PDE.

### Assistant

The Assistant reasons about the Principal's intent and representation context. It selects an Operation ID, External Identity, target/resources, and arguments. It cannot select or access credentials, sessions, tokens, or authority configuration.

### PDE Runtime

PDE Runtime validates the generic request and authorizes or rejects it under the PDE Owner's policy before Desk invocation. It neither resolves Telegram credentials nor delegates enforcement to Desk reasoning; it does not decide Telegram capability compatibility.

### Telegram PDE Desk

The Desk declares Telegram operations, validates operation-specific input, resolves the PDE-authorized External Identity as a Telegram Identity inside the trusted boundary, selects the appropriate integration, determines compatibility, executes, and returns factual outcomes. It must not choose a more suitable Telegram Identity, correct the Assistant, expand authorization, or evaluate grants.

### Telegram

Telegram provides identity-specific technical capabilities and determines the external result. User identities may use User API / MTProto integrations; bot identities may use Bot API integrations.

## Telegram Desk Trusted Boundary

The Telegram Desk trusted boundary maps a PDE-authorized External Identity to a Telegram Identity, its configuration, credential/session material, and an appropriate adapter. The Assistant cannot retrieve, inspect, export, select, or use this material outside the Desk interface. PDE authorizes External Identity usage but is not a credential-bearing subsystem for Telegram.

## Role Invariants

- The Principal/PDE Owner remains the authority source while PDE Runtime enforces that person's policy.
- The Assistant chooses External Identity; PDE Runtime authorizes its use; the Desk determines Telegram compatibility and executes without authority reasoning.
- Telegram availability and Desk implementation never themselves grant permission.
- The current TDLib user-identity slice does not limit the durable role model.
