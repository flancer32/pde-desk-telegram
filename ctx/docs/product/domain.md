# Product Domain Model

- Path: `ctx/docs/product/domain.md`
- Changed: `20260820`

## Purpose

Defines the product-world concepts for permission-controlled Telegram representation. It does not define records, DTOs, API routes, policy syntax, identity registry storage, or source modules.

## Core Concepts

- **Principal / DCR Owner** — the same person in this Tool's DCR terms: the person who controls one or more Telegram identities and is the source of delegated authority. The names do not introduce separate authority subjects.
- **Assistant** — actor that reasons from the Principal's context and selects an Operation ID, External Identity, target/resources, and arguments. It cannot self-authorize and owns no secrets.
- **External Identity** — shared non-secret DCR identity contract selected for an operation; owned by `@flancer32/alarisa-dcr-contract`.
- **Telegram Identity** — Telegram-specific specialization of External Identity, controlled by a Principal and suitable for a set of Telegram capabilities. Its use is subject to DCR authorization; it is not Credential / Session, Authority / Grant, or Operation ID.
- **Identity kind** — the form of a Telegram Identity, such as `user` or `bot`. Other Telegram-supported forms may be added without redefining the product model.
- **Credential / Session** — secret Telegram Tool trusted-boundary material used to control a Telegram Identity, such as a bot token, TDLib session/database, authorization key, or application secret. It is not an External Identity and is never selectable by the Assistant.
- **DCR Runtime** — generic delegated-capability runtime that validates generic requests and evaluates the DCR Owner's policy before Tool invocation. For this Tool, that Owner is the represented Principal. It does not know Telegram identity kinds, TDLib, or Bot API.
- **Available Capability** — Telegram operation technically possible through one stated Telegram Identity and its identity-specific Telegram integration.
- **Implemented Capability** — an Available Capability the Tool exposes for a stated identity kind or integration.
- **Authority / Grant** — explicit Principal-originated permission evaluated by DCR Runtime. It is not a Tool capability or Tool execution concern.
- **Capability Request** — protocol-neutral shared request for one Operation ID through one explicit External Identity, with target/resources and arguments where relevant. Telegram semantics specialize it only after Tool invocation.
- **Execution Outcome** — factual, machine-readable result reporting execution, rejection, failure, or uncertainty.

## Capability, Implementation, and Authority

```text
Telegram Identity + identity-specific integration
    → Available Capability Surface
        ↓ Tool implementation coverage
Implemented Capability Surface
        ↓ DCR authorization for selected External Identity + request context
Permitted execution
```

Capability availability, Tool implementation, and authority are distinct. A user identity can have a Telegram User API / MTProto surface, while a bot identity can have a Telegram Bot API surface. The Tool may implement different subsets for each identity kind.

The current two-operation implementation covers a TDLib-backed user binding and a Bot API-backed bot binding. It remains a narrow milestone, not a claim that generic identity discovery, persistence, or broader Telegram capability surfaces exist.

## Request Evaluation

```text
Assistant selects Operation ID + External Identity + target/resources + arguments
    → DCR Runtime authorizes or rejects the complete request
    → Telegram Tool resolves the authorized External Identity as a Telegram Identity inside its trusted boundary
    → declared operation and valid input?
    → appropriate adapter executes or returns a factual outcome
```

DCR Runtime evaluates the DCR Owner's authority using its external policy model. The Tool does not define caller-authentication or Owner Policy dimensions, does not evaluate authority, and must not replace or correct the Assistant's External Identity selection.

## Ownership and Boundaries

- The Principal, who is the DCR Owner for this Tool, controls Telegram identities and defines delegated authority through DCR.
- The Assistant selects the Operation ID and External Identity but never a credential, session, token, database/files directory, authorization key, or authority configuration.
- DCR Runtime authorizes the complete selected request before Tool invocation in the integrated model.
- The Tool declares operations, validates operation-specific input, resolves the selected External Identity only within its trusted boundary, selects the fitting technical adapter, executes, and returns factual outcomes.
- Telegram determines identity-specific technical capability and external outcome.

## Domain Invariants

- A selectable Telegram Identity is distinct from hidden Credential / Session material.
- One Principal may control multiple Telegram identities simultaneously, including user accounts and bots.
- The Assistant must have sufficient Principal-representation context to choose an appropriate identity; delivering that context is outside this package.
- The Tool exposes only declared operations and never provides arbitrary raw adapter access.
- The Tool does not infer intent, select a Telegram Identity, broaden authority, or reinterpret a request.
- Authorization is deterministic DCR Runtime work and does not rely on LLM reasoning.
- Requests and outcomes are operation-specific; message-specific concepts belong only to message operations.
- Requests never carry credentials or reusable session secrets into Assistant-visible context.
- A message-send timeout after TDLib dispatch is uncertain and must not trigger an automatic duplicate send.
