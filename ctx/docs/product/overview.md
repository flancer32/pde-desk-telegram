# Product Overview

- Path: `ctx/docs/product/overview.md`
- Changed: `20260820`

## Purpose

Defines product identity, scope, authority boundaries, and durable invariants. It does not define DTOs, policy language, identity registry/storage, source structure, or testing procedures.

## Product Identity

`alarisa-dcr-tool-telegram` is a Telegram-specific capability provider. It lets an Assistant act through an explicitly selected External Identity specialized as a Telegram Identity, subject to authority defined by the Principal and enforced by DCR Runtime. For this Tool, the Principal is the DCR Owner: both terms name the same represented person, not separate authority subjects.

One Principal may control several Telegram identities at once, including user accounts and bots. `External Identity` is a shared DCR contract owned by `@flancer32/alarisa-dcr-contract`; Telegram Identity adds Telegram-specific kinds and execution semantics. Neither is a Credential / Session, Authority / Grant, or Operation ID. The Tool is neither an intelligent agent nor DCR Runtime.

## Capability Direction

Telegram determines identity-specific Available Capability Surfaces. The Tool determines which operations a Telegram Identity can technically perform. DCR Runtime determines whether the selected External Identity is authorized for an operation in a request context.

```text
Implemented Capability Surface for an identity kind
    ⊆ Available Capability Surface for that identity kind
```

Telegram User API / MTProto and Telegram Bot API are valid capability sources for their corresponding identity kinds. They are not competing definitions of the product.

## Capability Request and Authority

The Assistant selects an Operation ID, External Identity, target/resources, and arguments. A shared protocol-neutral Operation Request must identify the intended identity without prescribing Telegram-specific DTOs or policy syntax. Caller authentication context is not External Identity and is not defined by this Tool.

```text
Assistant selects Operation ID + External Identity + target/resources + arguments
DCR Runtime validates the generic request and evaluates the DCR Owner's policy
ALLOW → Telegram Tool resolves Telegram Identity → credential/session → adapter
Telegram Tool determines compatibility and executes
```

If DCR Runtime authorizes an External Identity that cannot technically perform an operation, the Tool returns a Telegram capability/execution failure, not a DCR DENY. The Tool must not silently substitute a Telegram Identity, make authorization decisions, or reason about the Assistant's intent.

The request never selects, carries, reads, or exports a credential, bot token, API secret, TDLib session/database/files directory, authorization key, credential profile, or equivalent secret.

## Current Delivery Iteration

The current executable slice is deliberately narrower than the product model:

- a TDLib-backed personal Telegram **user** binding;
- a Bot API-backed **bot** binding supplied by trusted composition;
- `telegram.account.getMe` and `telegram.message.send` only;
- explicit shared Tool Invocation with External Identity outside operation input;
- existing Test DC, Bot API acceptance, and Production acceptance boundaries.

`telegram.account.getMe` identifies the selected user or bot. `telegram.message.send` sends plain text to an explicit stable `chatId` through the selected identity. This does not define a canonical External Identity ID format or imply generic identity discovery/storage.

## Current Iteration Non-Goals

- Broader Bot API coverage, incoming bot updates, and persistent identity configuration/discovery.
- Changes to DCR Runtime implementation, policy language, or transport.
- Identity registry/storage, DTO/API schema, and credential-profile design.
- Permission configuration or evaluation in this package.
- Natural-language interpretation, recipient resolution, and additional Telegram operations.

## Durable Invariants

- **Implemented is not authorized.** The Tool declares implementation; DCR Runtime separately decides permission.
- Generic DCR↔Tool contracts belong to `@flancer32/alarisa-dcr-contract`; the Tool neither duplicates them nor depends on DCR Runtime implementation, MCP, HTTP, CLI, or another DCR transport.
- External Identity selection belongs to Assistant reasoning; External Identity authorization belongs to DCR enforcement.
- The Telegram Tool trusted boundary resolves an authorized selected External Identity as a Telegram Identity, then uses the appropriate credential/session and adapter.
- The Tool does not create, store, evaluate, or interpret authority; it does not expose raw TDLib or raw Bot API access.
- The Principal, as the DCR Owner for this Tool, configures authority through DCR; an Assistant cannot manage, select, reinterpret, or bypass it through Tool operations.
- Credentials and reusable session material remain Tool-side only and never become Assistant-visible material.
- The Tool must not silently create unintended duplicate external effects when retry semantics can be controlled.

## Documentation Map

- [`domain.md`](domain.md) — product-world concepts and relations.
- [`roles.md`](roles.md) — authority and responsibility boundaries.
- [`use-cases.md`](use-cases.md) — product goals and factual outcomes.
- [`glossary.md`](glossary.md) — stable terminology.
