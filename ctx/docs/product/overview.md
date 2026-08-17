# Product Overview

- Path: `ctx/docs/product/overview.md`
- Changed: `20260817`

## Purpose

Defines product identity, mission, scope, boundaries, lifecycle, and durable invariants. It does not define concrete APIs, DTOs, policy language, storage, source structure, deployment, or testing procedures.

## Product Identity

`alarisa-dcr-tool-telegram` is a permission-controlled programmable representation of a Principal through their personal Telegram account. It exposes Telegram operations available through the applicable Telegram user API / MTProto interface, subject to authority explicitly defined by the Principal.

It acts as the Principal's personal Telegram identity, not as a Telegram Bot API identity. It is neither an intelligent agent nor the DCR Runtime.

## Mission and Capability Direction

Telegram determines what is technically possible: the **Available Capability Surface**. The Tool determines which of those operations it currently exposes: the **Implemented Capability Surface**. The Principal determines which implemented operations an Assistant may use under what constraints: the **Authority Surface**.

```text
Authority Surface ⊆ Implemented Capability Surface ⊆ Available Capability Surface
```

The strategic direction is:

```text
Implemented Capability Surface → Available Capability Surface
```

Incomplete implementation is a temporary delivery state, never a durable product boundary.

## Product Scope

The intended Capability Surface follows the applicable Telegram user API for the Principal's account. Wherever supported by that API, it includes messages and history, dialogs, contacts and peers, media and files, reactions and other message operations, groups and channels, account-related operations, and other Telegram capabilities. This list is illustrative, not exhaustive.

`telegram.sendMessage` may be an example or initial implementation slice; it does not define product scope.

The Tool receives a deterministic Capability Request for a specific Telegram operation:

```text
request
    → supported?
    → authorized?
    → valid?
    → execute or reject
```

A request states what to execute, not why. The Tool does not infer intent, plan, interpret natural language, choose an action, broaden authority, or reinterpret a request.

## Current Delivery Iteration

The first executable slice proves the execution side of the model with two implemented operations:

- `telegram.account.getMe` identifies the authorized personal Telegram account for infrastructure and verification.
- `telegram.message.send` sends plain text to an explicit stable Telegram `chatId` from that account.

This is a narrow milestone toward the full User API capability surface, not a redefinition of the product as a message-sending tool.
Human-friendly recipient resolution, media, history, incoming updates, administration, workflow automation, and other User API operations are deferred only for this iteration.

The DCR / Tool Contour remains bound to one Principal and one Assistant, and access to its trusted interface establishes that caller context.
For this proof iteration, authorization evaluation is deliberately out of implementation scope: every operation exposed by the package is treated as permitted.
This temporary allow-all rule is not a Principal grant, not a future policy design, and not permission to expose or select credentials, sessions, authority profiles, Principals, or Assistants.

## Current Iteration Non-Goals

- DCR server/runtime implementation or any HTTP/remote DCR transport.
- Permission configuration or permission evaluation.
- Multiple Principals, multiple Assistants, or Assistant identity in operation requests.
- Natural-language interpretation or recipient resolution from human names.
- Autonomous Telegram workflows or broad Telegram capability coverage.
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
    and deterministically enforces execution requirements

Principal
    determines what the Assistant is permitted to do

Assistant
    determines what operation it wants to request
```

The Assistant may reason, plan, interpret natural language, and select an operation before making a request. Authorization must not depend on that reasoning, and the Assistant cannot grant or expand its own authority.

A future DCR Runtime may authenticate, authorize, route, orchestrate, or pre-filter requests. It neither changes Principal-defined authority nor makes the Tool a blindly trusted execution endpoint: the Tool must establish sufficient authority before executing a Telegram operation.

## DCR / Tool Contour

A DCR / Tool Contour is a Principal-controlled authority boundary bound to one Principal, one Assistant, the corresponding personal Telegram account, its credentials, and its authority configuration.
It is not a multi-tenant authorization service.

A request reaching the trusted Assistant-facing interface is treated as coming from the Assistant already bound to that contour.
It must not select or declare a Principal, Assistant, authority profile, policy, credential set, Telegram account, or session.
Authority configuration and credential administration remain outside the Assistant-facing capability interface.

## Product Lifecycle

1. The Principal establishes access to the personal Telegram identity on the trusted side and defines authority for an Assistant.
2. The Assistant selects a specific operation and submits a deterministic Capability Request through its bound contour. The request does not identify or select a Principal, Assistant, authority context, policy, credential set, or Telegram session.
3. The Tool determines whether the operation is implemented and valid; in the current iteration it treats an exposed operation as permitted. A later iteration also evaluates sufficient Principal-defined authority.
4. The Tool executes through the Telegram user session or rejects the request.
5. The Tool returns a factual, machine-readable Execution Outcome.

Outcomes distinguish successful execution, unauthorized use, unsupported operations, invalid or ambiguous requests, Telegram rejection, execution failure, and uncertain external outcome where applicable. They report what happened without judging its meaning or desirability.

## Permanent Boundaries

The product is not a Telegram Bot API identity, intelligent agent, natural-language interpreter, planner, autonomous workflow engine, collection of predefined Telegram automations, or the DCR Runtime.

The product does not prescribe authority storage, expression, transport, or evaluation mechanisms. Outside the explicitly temporary allow-all proof iteration, its durable invariant is that no requested Telegram operation executes unless sufficient Principal-defined authority for that exact request can be established.

## Durable Invariants

- **Supported is not permitted.** This remains the product rule; the first implementation slice is an explicit, temporary allow-all execution proof before authorization is implemented.
- Authority may constrain the Assistant, operation, resource or target, arguments, constraints, and relevant context.
- The Tool neither creates authority nor treats upstream forwarding as sufficient authority by itself.
- The Principal configures authority outside the Assistant-facing capability interface; an Assistant cannot manage, select, reinterpret, or bypass it.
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
