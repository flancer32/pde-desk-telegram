# Product Glossary

- Path: `ctx/docs/product/glossary.md`
- Changed: `20260817`

## Core Terms

- **Principal** — person whose personal Telegram identity is represented and who is the source of delegated authority.
- **Assistant** — actor that decides which operation to request on the Principal's behalf. It may reason outside the Tool but cannot authorize itself.
- **Telegram DCR Tool / Tool** — product that declares explicitly implemented Telegram operations, validates operation-specific input, isolates credentials, deterministically executes them through the personal account, and returns factual outcomes. It is not a raw TDLib proxy and does not authorize Assistant requests.
- **DCR / Tool Contour** — Principal-controlled authority boundary binding one Principal, one Assistant, the related Telegram account and credentials, and authority configuration. It is not a multi-tenant authorization service.
- **DCR Center** — external DCR component that reads Tool operation declarations, authenticates/routs as needed, evaluates Principal-defined authority, and authorizes or rejects requests before Tool invocation. It is not this Tool and does not replace the Tool's execution-safety boundary.
- **Available Capability** — Telegram operation technically possible for the Principal's account through the applicable Telegram user API / MTProto interface.
- **Implemented Capability** — Available Capability currently exposed by the Tool.
- **Granted Capability** — shorthand for an Implemented Capability a Principal's Authority / Grant permits a particular Assistant to use in applicable conditions. It is not a third technical capability and is not the Grant itself.
- **Capability Surface** — set of capabilities at a stated layer, such as the Available or Implemented Capability Surface.
- **Authority / Grant** — Principal-originated permission evaluated by the DCR Center outside the Tool operation interface.
- **Authority Surface** — DCR Center policy over authorization decisions; it is external to the Tool's Implemented Capability Surface and not a set of Tool operation identifiers.
- **Capability Request** — deterministic request for a specific Telegram operation. It states what to execute, with operation-specific target or resource and arguments where relevant, not why it should be executed. It does not select or declare a Principal, Assistant, account, credential set, session, authority profile, or policy.
- **Operation** — particular Telegram API-level action or query requested from the Tool.
- **Resource / Target** — Telegram entity, object, peer, account scope, or other subject an operation concerns. It is operation-specific and not necessarily a message recipient.
- **Arguments** — operation-specific inputs supplied with a Capability Request.
- **Constraints** — conditions limiting a Grant or request validity, such as Assistant, operation, target, arguments, or relevant context.
- **Telegram user session** — sensitive trusted-side state permitting the Tool to use the Principal's personal Telegram identity.
- **Execution Outcome** — machine-readable factual result of a request, including execution, rejection, failure, or uncertainty.
- **Trusted Side** — credential-bearing DCR / Tool Contour. It exclusively holds Telegram credentials, session material, authorization keys, and equivalent secrets; the Assistant cannot retrieve, inspect, export, select, or use them outside the Tool interface.

## Naming Principles

Use `Assistant` as the stable actor term. Use `Authority / Grant` for Principal-defined permission and reserve `capability` for what Telegram makes possible or the Tool implements. Do not call the personal Telegram identity a bot, and do not imply that an operation exists only after authority is delegated.

## Terminology Invariants

- An Available Capability can exist without Tool implementation or delegated authority.
- An Implemented Capability can exist without permission for the contour-bound Assistant: **supported ≠ permitted**.
- Assistant identity is established by the trusted contour interface, not supplied in a Capability Request.
- Authority configuration is not an Assistant-facing capability and cannot be selected, modified, reinterpreted, or bypassed by the Assistant.
- A Grant does not create a Telegram capability; it permits limited use of an Implemented Capability.
- A Capability Request is generic and must not be assumed to include a recipient, final message text, message ID, or alias.
- Capability access never means credential access.
