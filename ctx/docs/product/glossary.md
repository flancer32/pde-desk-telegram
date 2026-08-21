# Product Glossary

- Path: `ctx/docs/product/glossary.md`
- Changed: `20260821`

## Core Terms

- **Owner** — the one human represented by the containing PDE instance and authority controlling Telegram Resource connections through Runtime.
- **Owner Session** — Runtime-owned authenticated state for Owner administration; this Desk does not establish it.
- **Client** — external software using Runtime-managed Delegation; this Desk does not authenticate or identify Clients.
- **Delegation** — Owner-approved Runtime authority for a Client to use Capability over Resource. It is not a Desk operation or credential.
- **PDE Runtime** — central Runtime responsible for Owner authentication/Session, trusted Client access, OAuth, Delegation/policy, and authorization before Desk execution.
- **Telegram Desk / Desk** — module declaring Telegram operations, validating input, resolving authorized Owner Resource connection, executing through an adapter, and returning factual outcome.
- **External Identity** — shared non-secret Owner Resource-connection selector supplied in Desk Invocation, not Client identity, token, Delegation, credential, or session.
- **Telegram Identity** — Desk-internal specialization of selected External Identity for Telegram user/bot technical handling.
- **Credential / Session** — trusted Desk-side secret material for a Telegram Identity.
- **Resource** — Owner-controlled Telegram account/chat/channel or other Telegram target.
- **Capability** — available kind of Telegram access/action, independent of authorization.
- **Operation ID** — stable technical identifier of a declared Desk operation.
- **MCP tool** — protocol/API tool that Runtime may project from an operation; not a Desk or permission.
- **Execution outcome** — normalized success, failure, rejection, or uncertainty result.

## Terminology Invariants

- Never describe this package as the PDE Runtime.
- Do not introduce Actor, external-user, or Principal roles.
- Never equate Resource connection with Client identity, credential, or Delegation.
- Supported/implemented Capability is not permitted Capability.
- A Client never receives Telegram credentials because it invokes an operation.
- `pde:desk:telegram:authorize` is Telegram setup, not Owner authentication or OAuth.
