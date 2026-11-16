# Product Glossary

## Scope of This Retained Document

Retained version-specific contract/design for unchanged source. Read [package target architecture](../../../docs/architecture/overview.md) for the active target; browser PRT, Binding routing and host-owned Exposure here describe the retained profile only. This record does not certify target isolation or new APIs.

## Retained Content

- Path: `ctx/agent/archive/product/glossary.md`
- Changed: `20260821`

> Historical PDE v1 context, retained for migration evidence. Applies to `v0.x`, not the browser implementation in `main`. Current authority: `product/next-iteration.md` and `architecture/migration/overview.md` under `ctx/docs/`.

## Core Terms

- **Owner** — the one human represented by the containing PDE instance and authority controlling Telegram Resource Connections through Runtime.
- **Owner Session** — Runtime-owned authenticated state for Owner administration; this Desk does not establish it.
- **Client** — external software using Runtime-managed Delegation; this Desk does not authenticate or identify Clients.
- **Delegation** — Owner-approved Runtime authority for a Client to use Capability over Resource. It is not a Desk operation, credential, or access token.
- **Access Token** — credential accepted by PDE Protected Resource at the delegated-access boundary. It establishes trusted Client/security context but does not replace current Delegation evaluation.
- **PDE Runtime** — central Runtime responsible for Owner authentication/Session, trusted Client access, OAuth, current Delegation evaluation, and authorization before Desk execution.
- **Telegram Desk / Desk** — module declaring Telegram operations, validating input, resolving authorized Owner Resource Connection, executing through an adapter, and returning factual outcome.
- **Resource Connection** — shared non-secret Owner Resource Connection selector supplied in Desk Invocation, not Client identity, token, Delegation, credential, or session.
- **Telegram Resource Connection** — Desk-internal specialization of selected Resource Connection for Telegram user/bot technical handling.
- **Credential / Session** — trusted Desk-side secret material for a Telegram Resource Connection.
- **Resource** — Owner-controlled Telegram account/chat/channel or other Telegram target.
- **Capability** — available kind of Telegram access/action, independent of authorization.
- **Operation ID** — stable technical identifier of a declared Desk operation.
- **MCP tool** — protocol/API tool that Runtime may project from an operation; not a Desk or permission.
- **Execution outcome** — normalized success, failure, rejection, or uncertainty result.

## Terminology Invariants

- Never describe this package as the PDE Runtime.
- Do not introduce Actor, external-user, or Principal roles.
- Never equate Resource Connection with Client identity, credential, or Delegation.
- Supported/implemented Capability is not permitted Capability.
- A Client never receives Telegram credentials because it invokes an operation.
- `/desk/telegram/` is Telegram setup, not Owner authentication, OAuth, Delegation, or a Capability operation.
