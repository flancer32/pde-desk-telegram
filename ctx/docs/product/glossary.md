# Product Glossary

- Path: `ctx/docs/product/glossary.md`
- Changed: `20260820`

## Core Terms

- **Principal / PDE Owner** — the same represented person in this Desk's PDE terms; controls Telegram identities and originates delegated authority. These names do not introduce separate authority subjects.
- **Assistant** — actor that selects an Operation ID, External Identity, target/resources, and arguments from the Principal's context; it cannot authorize itself.
- **External Identity** — shared generic PDE contract identifying non-secret representation context for an operation; owned by `@flancer32/pde-sdk`.
- **Telegram Identity** — Telegram-specific specialization of External Identity controlled by the Principal through which the Desk may execute an operation. It is not a Credential / Session, permission, Grant, or Operation ID.
- **Identity kind** — identity form, currently including `user` and `bot` as valid product kinds.
- **Credential / Session** — hidden technical material for a Telegram Identity, held in the Telegram Desk trusted boundary: for example a bot token, TDLib database/files state, authorization key, or API secret.
- **Telegram PDE Desk / Desk** — product that declares implemented Telegram operations, validates input, resolves a PDE-authorized External Identity as a Telegram Identity inside its trusted boundary, invokes the appropriate adapter, and returns factual outcomes. It does not authorize requests or act as a raw adapter proxy.
- **PDE Runtime** — generic delegated-capability runtime that evaluates the PDE Owner's policy and invokes Desks through shared contracts. It is separate from its transports and from Telegram semantics.
- **Available Capability** — Telegram operation technically possible for a particular Telegram Identity through its applicable integration.
- **Implemented Capability** — Available Capability exposed by the Desk for an identity kind or integration.
- **Capability Surface** — the stated set of Available or Implemented Capabilities; it is always identity- or identity-kind-specific where availability is concerned.
- **Operation** — one requested Telegram action or query, independent of message-send semantics.
- **Authority / Grant** — Principal-originated permission evaluated by PDE Runtime; its dimensions are not defined by this Desk.
- **Capability Request** — shared protocol-neutral request for a specific Operation ID through a specific External Identity, plus operation-specific target/resources and arguments where relevant. It does not select a Principal, authority profile, credential, session, token, or secret.
- **Resource / Target** — Telegram entity or scope an operation concerns; it is operation-specific and not necessarily a message recipient.
- **Arguments / Constraints** — operation-specific inputs and authority-limiting conditions respectively.
- **Telegram Desk trusted boundary** — credential-bearing Desk-side boundary that maps a PDE-authorized External Identity to Telegram Identity-specific configuration, credential/session material, and adapter without exposing secrets. PDE authorizes External Identity usage; it does not own Telegram credentials.

## Naming Principles

Use `External Identity` for the shared PDE concept and `Telegram Identity` for its Telegram specialization; use `Credential / Session` for hidden technical control material. Do not equate an External Identity or Telegram Identity with credentials, Authority, or Operation ID.

## Terminology Invariants

- An Available Capability can exist without Desk implementation or delegated authority.
- An Implemented Capability can exist without authorization for a particular request: **supported ≠ permitted**.
- External Identity selection is part of the Assistant's request intent; External Identity authorization is PDE enforcement.
- **External Identity ≠ Authority.** Selecting an External Identity never grants permission to use it.
- Caller authentication context is distinct from External Identity and is not specified by this Desk.
- Authority configuration is not Assistant-selectable or modifiable through the Desk.
- Capability access never means credential access.
- A Capability Request is generic and must not be assumed to include a recipient, message text, message ID, or alias.
