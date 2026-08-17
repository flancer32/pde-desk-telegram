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
- **DCR / Tool Contour** — Principal-controlled boundary binding one Principal, one Assistant, the personal Telegram account, credentials, and authority configuration. Its trusted Assistant-facing interface establishes the Assistant identity; it is not supplied by a request.
- **Available Capability** — Telegram operation technically possible for the Principal's account through the applicable Telegram user API.
- **Implemented Capability** — an Available Capability currently exposed by the Tool for deterministic request handling.
- **Capability Surface** — a set of capabilities, such as the Available or Implemented Capability Surface.
- **Authority / Grant** — explicit Principal-originated permission managed and evaluated by the DCR Center. It is not a Tool capability or Tool execution concern.
- **Authority Surface** — DCR Center policy over authorization decisions. It is external to the Tool's Implemented Capability Surface and is not modeled as a set of Tool operation identifiers.
- **Capability Request** — deterministic request for one specific Telegram operation. It states the operation, resource or target where relevant, arguments, and request identity where required; it contains no reasoning about why the operation was selected. It does not select the Principal, Assistant, authority configuration, credential set, account, or session.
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
    operation declared and exposed by this Tool
```

```text
Implemented Capability Surface ⊆ Available Capability Surface
```

The Implemented Capability Surface progressively approaches the Available Telegram User Capability Surface. The current two-operation iteration is an implementation milestone, not the Tool's final functional boundary.

The DCR Center evaluates authority for a particular request using its external policy model. Tool implementation is not authorization, and the Tool has no Authority Surface to evaluate.

## Request Evaluation

```text
authorized request
    → declared operation?
    → valid and unambiguous input?
    → execute through Telegram or return factual outcome
```

In standalone development, the trusted local test harness invokes declared Tool operations directly; authorization is outside the package execution path. With DCR integration, the DCR Center sends only the requests it has authorized.
Telegram may then accept, reject, fail to complete, or leave the external result uncertain.

## Ownership and Boundaries

- The Principal owns the personal Telegram identity and is the source of authority configuration in the DCR Center.
- The DCR Center binds caller identity and authority context; neither is selected in a Tool operation request.
- The Assistant owns operation selection and request submission, but not authority definition or session material.
- The Tool owns operation declaration, deterministic support checks, operation-specific validation, Telegram execution, and factual outcomes; it does not own authorization enforcement or a raw TDLib gateway.
- Telegram owns the external API capability surface and account state.
- The DCR Center owns caller authorization, routing, and policy enforcement, but does not replace the Tool's credential-isolation and execution boundaries.

## Domain Invariants

- Available Capability, Implemented Capability, and Authority / Grant are separate concepts.
- The Tool exposes only declared operations and never provides arbitrary raw TDLib request access.
- The Assistant-facing interface cannot retrieve, inspect, export, select, or use credentials outside the Tool; it cannot manage or select authority configuration.
- The Tool does not perform Assistant intelligence: it neither infers intent nor selects, broadens, or reinterprets operations.
- Authorization is deterministic DCR Center work and does not rely on LLM reasoning; it is not Tool behavior.
- Requests and outcomes are operation-specific; message-specific concepts belong only to message operations.
- Requests must not carry credentials or reusable session secrets into Assistant-visible context.
- A message-send timeout after TDLib dispatch is uncertain and must not trigger an automatic duplicate send.
