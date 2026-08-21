# Architecture Integration

- Path: `ctx/docs/architecture/integration.md`
- Changed: `20260821`

## Package Boundaries

- **`@flancer32/pde-sdk`** — shared type-only operation ID, descriptor Capability/Resource metadata, trusted Client context, Owner Resource Connection selector, and safe Desk Invocation contracts.
- **`@flancer32/pde-runtime`** — separate PDE Runtime that owns Owner authentication/Session, trusted Client identity, OAuth, current Delegation evaluation, and authorization. This Desk does not depend on Runtime implementation.
- **Telegram Desk** — resolves selected Owner Resource Connection, validates operation input, chooses technical adapter, executes, and returns safe outcome.
- **TDLib / Telegram User API** — user-connection integration and local session ownership.
- **Telegram Bot API** — bot-connection integration supplied through trusted configuration.
- **TeqFW CLI** — local `pde:desk:telegram:authorize` lifecycle only; it is not external Client protocol.

## Contract Rules

Shared SDK contracts must stay transport-neutral.
Desk must not duplicate generic access types or import Runtime source.
`resourceConnection` is passed separately from operation input and remains opaque to Client protocols.
Runtime must validate token, establish trusted Client context, and evaluate current Delegation before it forwards invocation to Desk; Desk receives only the safe authorization result and must not request/inspect an OAuth token or Owner Session.

## Current Integration Fact

Current package can be composed in a trusted test host without Runtime.
That fact proves DI/operation behavior only, not target Client authorization or OAuth interoperability.
