# Product Overview

- Path: `ctx/docs/product/overview.md`
- Changed: `20260820`

## Purpose

Defines product identity, scope, authority boundaries, and durable invariants. It does not define DTOs, policy language, identity registry/storage, source structure, or testing procedures.

## Product Identity

`alarisa-dcr-tool-telegram` is a permission-controlled Telegram-specific capability provider. It lets an Assistant act through explicitly selected Telegram identities controlled by a Principal, subject to authority defined by that Principal and enforced by the DCR Center.

One Principal may control several Telegram identities at once, including user accounts and bots. A Telegram Identity is selectable, non-secret representation context and an explicit dimension of DCR authorization; it is not Authority / Grant. Its credential or session is hidden technical material. The Tool is neither an intelligent agent nor the DCR Runtime.

## Capability Direction

Telegram determines identity-specific Available Capability Surfaces. The Tool determines which operations it implements for an identity kind or integration. The DCR Center determines whether an Assistant may use a selected identity for an operation in a request context.

```text
Implemented Capability Surface for an identity kind
    ⊆ Available Capability Surface for that identity kind
```

Telegram User API / MTProto and Telegram Bot API are valid capability sources for their corresponding identity kinds. They are not competing definitions of the product.

## Capability Request and Authority

The Assistant reasons from Principal-representation context and selects operation, Telegram Identity, target/resources, and arguments. A Capability Request must identify the intended identity semantically, without prescribing a concrete DTO or policy syntax.

```text
Principal controls identities and defines authority
Assistant selects operation + identity + target/resources + arguments
DCR Center authorizes or rejects the complete request
Telegram Tool resolves the selected identity inside the trusted boundary and executes
Telegram determines technical capability and external outcome
```

If the Assistant selects the wrong identity, the DCR Center must be able to reject it before Telegram execution. The Tool must not silently substitute an identity, make authorization decisions, or reason about the Assistant's intent.

The request never selects, carries, reads, or exports a credential, bot token, API secret, TDLib session/database/files directory, authorization key, credential profile, or equivalent secret.

## Current Delivery Iteration

The current executable slice is deliberately narrower than the product model:

- one personal Telegram **user** identity;
- TDLib as its trusted adapter mechanism;
- one restored TDLib session;
- `telegram.account.getMe` and `telegram.message.send` only;
- existing Test DC and Production acceptance boundaries.

`telegram.account.getMe` identifies that currently configured user identity for infrastructure and verification. `telegram.message.send` sends plain text to an explicit stable `chatId` through it. This does not mean the whole Tool has one permanent identity, that identity selection is forbidden in the target model, or that Bot API and multi-identity routing are implemented.

## Current Iteration Non-Goals

- Bot adapter implementation, multi-identity configuration, and runtime identity routing.
- DCR server/runtime implementation, policy language, or remote DCR transport.
- Identity registry/storage, DTO/API schema, and credential-profile design.
- Permission configuration or evaluation in this package.
- Natural-language interpretation, recipient resolution, and additional Telegram operations.

## Durable Invariants

- **Implemented is not authorized.** The Tool declares implementation; the DCR Center separately decides permission.
- Authority may constrain Assistant, operation, Telegram Identity, resource/target, arguments, constraints, and relevant context.
- Identity selection belongs to Assistant reasoning; identity authorization belongs to DCR enforcement.
- The Tool resolves an authorized selected identity only inside the trusted boundary, using the appropriate adapter and hidden credential/session mechanism.
- The Tool does not create, store, evaluate, or interpret authority; it does not expose raw TDLib or raw Bot API access.
- The Principal configures authority through the DCR Center; an Assistant cannot manage, select, reinterpret, or bypass it through Tool operations.
- Credentials and reusable session material remain trusted-side only and never become Assistant-visible material.
- The Tool must not silently create unintended duplicate external effects when retry semantics can be controlled.

## Documentation Map

- [`domain.md`](domain.md) — product-world concepts and relations.
- [`roles.md`](roles.md) — authority and responsibility boundaries.
- [`use-cases.md`](use-cases.md) — product goals and factual outcomes.
- [`glossary.md`](glossary.md) — stable terminology.
