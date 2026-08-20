# Product Role Model

- Path: `ctx/docs/product/roles.md`
- Changed: `20260820`

## DCR / Tool Contour

The product participates in a Principal-controlled contour binding one Principal, one Assistant, that Principal's Telegram identities, trusted-side credentials/sessions, and authority configuration. A request selects an identity, but not a Principal, Assistant, authority profile, or secret mechanism.

## Participants

### Principal

The Principal controls one or more Telegram identities, including user accounts and bots, and defines delegated authority through the DCR Center.

### Assistant

The Assistant reasons about the Principal's intent and representation context. It selects operation, suitable Telegram Identity, target/resources, and arguments. It cannot select or access credentials, sessions, tokens, or authority configuration.

### DCR Center

The DCR Center authorizes or rejects the complete request before Tool invocation. Its authority model can distinguish Assistant, operation, identity, target/resources, arguments, constraints, and context. It neither exposes secrets nor delegates enforcement to Tool reasoning.

### Telegram DCR Tool

The Tool declares implemented operations, validates operation-specific input, resolves the DCR-authorized selected identity inside the trusted boundary, selects the appropriate integration, executes, and returns factual outcomes. It must not choose a more suitable identity, correct the Assistant, or evaluate grants.

### Telegram

Telegram provides identity-specific technical capabilities and determines the external result. User identities may use User API / MTProto integrations; bot identities may use Bot API integrations.

## Trusted Side

The trusted side maps an authorized identity to configuration, credential/session material, and an appropriate adapter. The Assistant cannot retrieve, inspect, export, select, or use this material outside the Tool interface.

## Role Invariants

- The Principal remains the authority source while the DCR Center enforces it.
- The Assistant chooses identity; the DCR Center authorizes its use; the Tool executes without authority reasoning.
- Telegram availability and Tool implementation never themselves grant permission.
- The current TDLib user-identity slice does not limit the durable role model.
