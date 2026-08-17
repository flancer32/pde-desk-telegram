# Product Domain Model

- Path: `ctx/docs/product/domain.md`
- Changed: `20260817`

## Purpose

Defines the product-world concepts for permission-controlled Telegram representation. It does not define records, DTOs, API routes, policy syntax, or source modules.

## Core Concepts

- **Principal** — person whose personal Telegram identity is represented and who is the source of delegated authority.
- **Assistant** — actor that selects an operation and submits a Capability Request. It may reason outside the Tool but owns neither Telegram credentials nor authority to self-authorize.
- **Personal Telegram identity/account** — the Principal's account through which the Tool acts using the applicable Telegram user API / MTProto interface.
- **Telegram user session** — sensitive trusted-side state permitting use of that identity.
- **Available Capability** — Telegram operation technically possible for the Principal's account through the applicable Telegram user API.
- **Implemented Capability** — an Available Capability currently exposed by the Tool for deterministic request handling.
- **Capability Surface** — a set of capabilities, such as the Available or Implemented Capability Surface.
- **Authority / Grant** — explicit Principal-originated permission allowing an Assistant to use an Implemented Capability under defined conditions. A grant is not the capability itself.
- **Authority Surface** — Telegram operations delegated to an Assistant, including restrictions on callers, operations, targets or resources, arguments, constraints, and relevant context.
- **Capability Request** — deterministic request for one specific Telegram operation. It states the operation, resource or target where relevant, arguments, and identity where required; it contains no reasoning about why the operation was selected.
- **Telegram operation** — requested API-level action or query, independent of message-send semantics.
- **Resource / target** — Telegram entity or scope an operation concerns, when applicable. It is not universally a message recipient.
- **Arguments / constraints** — operation-specific inputs and conditions. Authority constraints are distinct from request arguments.
- **Execution Outcome** — factual, machine-readable result reporting execution, rejection, failure, or uncertainty.

## Capability and Authority Relations

```text
Available Capability
    technical possibility supplied by Telegram
        ↓ implementation coverage
Implemented Capability
    operation exposed by this Tool
        ↓ Principal-defined authority
Executable Capability Request
    specific implemented operation permitted for this Assistant and request
```

```text
Authority Surface ⊆ Implemented Capability Surface ⊆ Available Capability Surface
```

Authority is evaluated for a specific request, not inferred from the existence of an operation. Therefore, supported does not mean permitted.

## Request Evaluation

```text
requested operation
    → implemented?
    → authorized for this request?
    → valid and unambiguous?
    → execute through Telegram or reject
```

An executable request is in both the Implemented Capability Surface and applicable Principal-defined Authority Surface. Telegram may then accept, reject, fail to complete, or leave the external result uncertain.

## Ownership and Boundaries

- The Principal owns the personal Telegram identity and is the sole source of delegated authority.
- The Assistant owns operation selection and request submission, but not authority definition or session material.
- The Tool owns deterministic support checks, authorization enforcement, operation-specific validation, Telegram execution, and factual outcomes.
- Telegram owns the external API capability surface and account state.
- A future DCR Runtime may contribute authentication, routing, orchestration, or common policy enforcement, but does not replace the Tool's execution-safety boundary.

## Domain Invariants

- Available Capability, Implemented Capability, and Authority / Grant are separate concepts.
- No operation executes merely because it is technically available, implemented, or forwarded by another component.
- The Tool does not perform Assistant intelligence: it neither infers intent nor selects, broadens, or reinterprets operations.
- Authorization is deterministic and does not rely on LLM reasoning.
- Requests and outcomes are operation-specific; message-specific concepts belong only to message operations.
- Requests must not carry credentials or reusable session secrets into Assistant-visible context.
- Where retry semantics can be controlled, the Tool must avoid silently creating unintended duplicate external effects; mechanisms and applicability vary by operation.
