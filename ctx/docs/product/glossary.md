# Product Glossary

- Path: `ctx/docs/product/glossary.md`
- Changed: `20260820`

## Core Terms

- **Principal** — person who controls Telegram identities and originates delegated authority.
- **Assistant** — actor that selects an operation, Telegram Identity, target/resources, and arguments from the Principal's context; it cannot authorize itself.
- **Telegram Identity** — known, non-secret representation context controlled by the Principal through which the Tool may execute an operation. It is an explicit authorization dimension, not a permission or Grant.
- **Identity kind** — identity form, currently including `user` and `bot` as valid product kinds.
- **Credential / Session** — hidden technical mechanism for an identity: for example a bot token, TDLib database/files state, authorization key, or API secret.
- **Telegram DCR Tool / Tool** — product that declares implemented Telegram operations, validates input, resolves an authorized selected identity inside its trusted boundary, invokes the appropriate adapter, and returns factual outcomes. It does not authorize requests or act as a raw adapter proxy.
- **DCR / Tool Contour** — Principal-controlled authority boundary binding one Principal, one Assistant, that Principal's Telegram identities, their secret mechanisms, and authority configuration.
- **DCR Center** — external DCR component that evaluates Principal-defined authority for the Assistant and complete request before Tool invocation.
- **Available Capability** — Telegram operation technically possible for a particular Telegram Identity through its applicable integration.
- **Implemented Capability** — Available Capability exposed by the Tool for an identity kind or integration.
- **Capability Surface** — the stated set of Available or Implemented Capabilities; it is always identity- or identity-kind-specific where availability is concerned.
- **Operation** — one requested Telegram action or query, independent of message-send semantics.
- **Authority / Grant** — Principal-originated permission evaluated by the DCR Center, including limits over Assistant, operation, identity, target/resources, arguments, constraints, and context.
- **Capability Request** — deterministic request for a specific operation through a specific Telegram Identity, plus operation-specific target/resources and arguments where relevant. It does not select a Principal, Assistant, authority profile, credential, session, token, or secret.
- **Resource / Target** — Telegram entity or scope an operation concerns; it is operation-specific and not necessarily a message recipient.
- **Arguments / Constraints** — operation-specific inputs and authority-limiting conditions respectively.
- **Trusted Side** — credential-bearing DCR / Tool Contour that maps a selected identity to its configuration and adapter without exposing secret material.

## Naming Principles

Use `Telegram Identity` for the selectable representation context and `Credential / Session` for its hidden technical control mechanism. Use `Assistant` as the stable actor term, `Authority / Grant` for Principal-defined permission, and `capability` for Telegram availability or Tool implementation. Do not equate a user identity with a bot identity, either identity with its credentials, or Identity with Authority.

## Terminology Invariants

- An Available Capability can exist without Tool implementation or delegated authority.
- An Implemented Capability can exist without permission for the contour-bound Assistant: **supported ≠ permitted**.
- Identity selection is part of the Assistant's request intent; identity authorization is DCR enforcement.
- **Identity ≠ Authority.** Selecting an identity never grants permission to use it.
- Assistant identity is established by the trusted contour interface, not supplied in a Capability Request.
- Authority configuration is not Assistant-selectable or modifiable through the Tool.
- Capability access never means credential access.
- A Capability Request is generic and must not be assumed to include a recipient, message text, message ID, or alias.
