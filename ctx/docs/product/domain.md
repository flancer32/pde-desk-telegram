# Product Domain Model

- Path: `ctx/docs/product/domain.md`
- Changed: `20260820`

## Purpose

Defines the product-world concepts for permission-controlled Telegram representation. It does not define records, DTOs, API routes, policy syntax, identity registry storage, or source modules.

## Core Concepts

- **Principal** — person who controls one or more Telegram identities and is the source of delegated authority.
- **Assistant** — actor that reasons from the Principal's context and selects an operation, Telegram identity, target/resources, and arguments. It cannot self-authorize and owns no secrets.
- **Telegram Identity** — a concrete, non-secret digital representation context controlled by a Principal and suitable for a set of Telegram capabilities. Its use is subject to DCR authorization; it is not Authority / Grant.
- **Identity kind** — the form of a Telegram Identity, such as `user` or `bot`. Other Telegram-supported forms may be added without redefining the product model.
- **Credential / Session** — secret trusted-side technical material used to control an identity, such as a bot token, TDLib session/database, authorization key, or application secret. It is not an identity and is never selectable by the Assistant.
- **DCR / Tool Contour** — Principal-controlled boundary binding one Principal, one Assistant, the Principal's Telegram identities, their trusted-side credential/session mechanisms, and authority configuration. It is not a multi-tenant authorization service.
- **Available Capability** — Telegram operation technically possible through one stated Telegram Identity and its identity-specific Telegram integration.
- **Implemented Capability** — an Available Capability the Tool exposes for a stated identity kind or integration.
- **Authority / Grant** — explicit Principal-originated permission evaluated by the DCR Center. It is not a Tool capability or Tool execution concern.
- **Capability Request** — deterministic request for one operation through one explicit Telegram Identity, with a target/resources and arguments where relevant. It contains no reasoning, authority configuration, or secret material.
- **Execution Outcome** — factual, machine-readable result reporting execution, rejection, failure, or uncertainty.

## Capability, Implementation, and Authority

```text
Telegram Identity + identity-specific integration
    → Available Capability Surface
        ↓ Tool implementation coverage
Implemented Capability Surface
        ↓ DCR authorization for Assistant + request context
Permitted execution
```

Capability availability, Tool implementation, and authority are distinct. A user identity can have a Telegram User API / MTProto surface, while a bot identity can have a Telegram Bot API surface. The Tool may implement different subsets for each identity kind.

The current two-operation TDLib implementation is a single-user-identity milestone, not the final product boundary or a claim that bot or multi-identity execution exists today.

## Request Evaluation

```text
Assistant selects operation + identity + target/resources + arguments
    → DCR Center authorizes or rejects the complete request
    → Telegram Tool resolves the authorized identity inside the trusted boundary
    → declared operation and valid input?
    → appropriate adapter executes or returns a factual outcome
```

The DCR Center evaluates authority using its external policy model. It must be able to distinguish at least Assistant, operation, identity, target/resources, arguments, constraints, and relevant context. The Tool does not evaluate that authority and must not replace or correct the Assistant's identity selection.

## Ownership and Boundaries

- The Principal controls Telegram identities and defines delegated authority through the DCR Center.
- The Assistant selects the operation and identity but never a credential, session, token, database/files directory, authorization key, or authority configuration.
- The DCR Center establishes Assistant identity and authorizes the complete selected request before Tool invocation in the integrated model.
- The Tool declares operations, validates operation-specific input, resolves the selected identity only within its trusted boundary, selects the fitting technical adapter, executes, and returns factual outcomes.
- Telegram determines identity-specific technical capability and external outcome.

## Domain Invariants

- A selectable Telegram Identity is distinct from hidden Credential / Session material.
- One Principal may control multiple Telegram identities simultaneously, including user accounts and bots.
- The Assistant must have sufficient Principal-representation context to choose an appropriate identity; delivering that context is outside this package.
- The Tool exposes only declared operations and never provides arbitrary raw adapter access.
- The Tool does not infer intent, select an identity, broaden authority, or reinterpret a request.
- Authorization is deterministic DCR Center work and does not rely on LLM reasoning.
- Requests and outcomes are operation-specific; message-specific concepts belong only to message operations.
- Requests never carry credentials or reusable session secrets into Assistant-visible context.
- A message-send timeout after TDLib dispatch is uncertain and must not trigger an automatic duplicate send.
