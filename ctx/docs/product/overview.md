# Product Overview

- Path: `ctx/docs/product/overview.md`
- Changed: `20260817`

## Purpose

Defines product identity, mission, scope, boundaries, lifecycle, and durable invariants. It does not define concrete APIs, DTOs, policy language, storage, source structure, deployment, or testing procedures.

## Product Identity

`alarisa-dcr-tool-telegram` is a permission-controlled programmable representation of a Principal through their personal Telegram account. It exposes Telegram operations available through the applicable Telegram user API / MTProto interface, subject to authority explicitly defined by the Principal.

It acts as the Principal's personal Telegram identity, not as a Telegram Bot API identity. It is neither an intelligent agent nor the DCR Runtime.

## Mission and Capability Direction

Telegram determines what is technically possible: the **Available Capability Surface**. The Tool determines which of those operations it currently exposes: the **Implemented Capability Surface**. The DCR Center, outside Tool execution, determines whether a caller may use an implemented operation.

```text
Implemented Capability Surface ⊆ Available Capability Surface
```

The strategic direction is:

```text
Implemented Capability Surface progressively approaches Available Telegram User Capability Surface
```

Incomplete implementation is a temporary delivery state, never a durable product boundary.

## Product Scope

The intended Capability Surface follows the applicable Telegram user API for the Principal's account. Wherever supported by that API, it includes messages and history, dialogs, contacts and peers, media and files, reactions and other message operations, groups and channels, account-related operations, and other Telegram capabilities. This list is illustrative, not exhaustive.

The current initial public operation surface is `telegram.account.getMe` and `telegram.message.send`; those stable identifiers do not define the final product scope.

The Tool receives a deterministic Capability Request for a specific Telegram operation:

```text
Assistant
    → DCR Center: authorize or reject
    → Telegram Tool: implemented?
                     valid?
                     execute or reject
```

A request states what to execute, not why. The Tool does not infer intent, plan, interpret natural language, choose an action, broaden authority, or reinterpret a request.

## Current Delivery Iteration

The first executable slice proves the execution side of the model with two implemented operations:

- `telegram.account.getMe` identifies the authorized personal Telegram account for infrastructure and verification.
- `telegram.message.send` sends plain text to an explicit stable Telegram `chatId` from that account.

This is an intentionally small implementation milestone toward the full User API capability surface, not a redefinition of the product as a message-sending tool.
Human-friendly recipient resolution, media, history, incoming updates, administration, workflow automation, and other User API operations are deferred only for this iteration.

The DCR / Tool Contour remains bound to one Principal and one Assistant, but Tool operation requests never select a Principal, Assistant, credential set, authority profile, or session.
In standalone development, a trusted local test harness may invoke any operation the Tool declares. There is no authorization layer in the current package execution path.
When DCR integration is introduced, the DCR Center authorizes or rejects requests before they reach the Tool; this does not permit credential or session selection or exposure.

## Current Iteration Non-Goals

- DCR server/runtime implementation or any HTTP/remote DCR transport.
- Permission configuration or permission evaluation.
- Multiple Principals, multiple Assistants, or Assistant identity in operation requests.
- Natural-language interpretation or recipient resolution from human names.
- Autonomous Telegram workflows or additional Telegram capabilities beyond the current two operations.
- Media handling and group/channel administration.
- Generalized retry/orchestration or DCR-level idempotency.
- Exposing incoming updates to the Assistant or production deployment.

These are iteration exclusions, not permanent product exclusions. Later spiral iterations may add a capability only after documenting its authority, inputs, side effects, failure behavior, and verification.

## Responsibility Boundary

```text
Telegram API
    determines what is technically possible

Telegram DCR Tool
    determines what is currently implemented
    validates its operation input and executes deterministically

DCR Center
    determines whether an Assistant may invoke an implemented operation

Principal
    configures authority through the DCR Center

Assistant
    determines what operation it wants to request
```

The Assistant may reason, plan, interpret natural language, and select an operation before making a request. Authorization must not depend on that reasoning, and the Assistant cannot grant or expand its own authority.

A future DCR Center authenticates callers as needed, reads Tool operation declarations, evaluates Principal-defined authority, and authorizes or rejects requests before invoking the Tool. The Tool never evaluates grants or determines which implemented operations an Assistant is permitted to use.

## DCR / Tool Contour

A DCR / Tool Contour is a Principal-controlled authority boundary bound to one Principal, one Assistant, the corresponding personal Telegram account, its credentials, and its authority configuration.
It is not a multi-tenant authorization service.

A request reaching the trusted Assistant-facing interface is treated as coming from the Assistant already bound to that contour.
It must not select or declare a Principal, Assistant, authority profile, policy, credential set, Telegram account, or session.
Authority configuration and credential administration remain outside the Assistant-facing capability interface.

## Product Lifecycle

1. The Principal configures Assistant authority in the DCR Center and establishes the personal Telegram identity on the trusted side.
2. The Assistant selects an operation and submits a deterministic request to the DCR Center; the request does not identify or select a Telegram account, credential set, or session.
3. The DCR Center authorizes the request or returns its authorization result without invoking the Tool.
4. The Tool verifies that the authorized operation is declared, validates its operation-specific input, and executes through the Telegram user session or returns a factual Tool error.
5. The Tool returns a factual, machine-readable Execution Outcome; the DCR Center may relay that outcome without changing it.

Tool outcomes distinguish success, unsupported operation, invalid input, unavailable client/session, Telegram send failure, and uncertain external outcome where applicable. Authorization rejection is a DCR Center outcome, not a Tool outcome.

## Permanent Boundaries

The product is not a Telegram Bot API identity, intelligent agent, natural-language interpreter, planner, autonomous workflow engine, collection of predefined Telegram automations, or the DCR Runtime.

The product does not prescribe the DCR Center's authority storage, expression, transport, or evaluation mechanisms. The Tool's durable boundary is that it exposes only declared operations and keeps Telegram credentials and reusable session state inside its trusted execution boundary.

## Durable Invariants

- **Implemented is not authorized.** The Tool declares implementation; the DCR Center separately decides permission.
- Authority may constrain an Assistant, operation, resource or target, arguments, constraints, and relevant context in the DCR Center's external model.
- The Tool neither creates, stores, evaluates, nor interprets authority. It executes only declared Tool operations with validated operation-specific input and does not expose raw TDLib access.
- The Principal configures authority through the DCR Center; an Assistant cannot manage, select, reinterpret, or bypass it through Tool operations.
- Protocol plumbing, credentials, sessions, authorization keys, and equivalent implementation mechanisms are not Assistant capabilities merely because Telegram exposes related mechanisms.
- Generic requests use operation, resource or target where relevant, arguments, and request identity where required; they never universally require a recipient, message text, message ID, or recipient alias.
- Credentials and reusable Telegram user-session secrets remain on the trusted side and never become Assistant-visible material.
- The Assistant interacts with Telegram exclusively through the controlled Tool interface and has no alternative path to credentials or unrestricted Telegram API authority.
- The Tool must not silently create unintended duplicate external effects when retry semantics can be controlled. Retry semantics may differ by operation.

## Documentation Map

- [`domain.md`](domain.md) — product-world concepts and relations.
- [`roles.md`](roles.md) — authority and responsibility boundaries.
- [`use-cases.md`](use-cases.md) — product goals and factual outcomes.
- [`glossary.md`](glossary.md) — stable terminology.
