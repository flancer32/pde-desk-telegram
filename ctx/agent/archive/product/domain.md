# Product Domain Model

## Scope of This Retained Document

Retained version-specific contract/design for unchanged source. Read [package target architecture](../../../docs/architecture/overview.md) for the active target; browser PRT, Binding routing and host-owned Exposure here describe the retained profile only. This record does not certify target isolation or new APIs.

## Retained Content

- Path: `ctx/agent/archive/product/domain.md`
- Changed: `20260821`

> Historical PDE v1 context, retained for migration evidence. Applies to `v0.x`, not the browser implementation in `main`. Current authority: `product/next-iteration.md` and `architecture/migration/overview.md` under `ctx/docs/`.

## Core Concepts

- **Owner** — the one human represented by PDE and controller of Telegram Resources through Runtime Owner Session administration.
- **Client** — external software that may request a Telegram Capability through Runtime after Owner-controlled Delegation; it is not a human identity and this Desk does not define it.
- **PDE Runtime** — executable core that owns Owner Sessions, trusted Client access, OAuth, current Delegation evaluation, and authorization before Desk invocation.
- **Telegram Desk** — Resource/Capability module that validates operation input, resolves selected Telegram Resource Connection, executes, and reports factual outcomes after Runtime authorization.
- **Resource Connection** — shared opaque non-secret selector passed through Desk Invocation, specialized internally as a Telegram Resource Connection.
- **Telegram Resource Connection** — Desk-internal representation of the selected Owner Telegram account/bot connection and its technical Capability compatibility.
- **Credential / Session** — secret technical material used to operate a Telegram Resource Connection, such as bot token, TDLib session/database, authorization key, or API secret.
- **Resource** — Owner-controlled Telegram account, chat, channel, or other Telegram entity that an operation concerns.
- **Capability** — action/access kind such as `telegram.account.getMe` or `telegram.message.send`, independent of Client permission.
- **Operation** — concrete technical realization of a Capability, with operation-specific input/output.
- **Delegation** — Owner-controlled Runtime authorization for a Client to use a Capability over a Resource; this Desk neither stores nor evaluates it.
- **Access Token** — credential accepted by PDE Protected Resource to establish trusted Client/security context; it is not the Delegation.
- **Execution outcome** — factual machine-readable success, failure, rejection, or uncertainty result.

## Relations

```text
Owner Session → Runtime configures Telegram Resource Connection
Client → Runtime token validation → trusted Client context
       → current Delegation evaluation
       → Desk Invocation.resourceConnection
       → Telegram Resource Connection → private credential/session → adapter → Telegram
```

Runtime provides already authorized invocation in deployed integration.
The Desk checks operation/input and Telegram compatibility, but never turns capability support into PDE permission.
A Telegram compatibility failure after Runtime authorization is execution failure, not a second global authorization decision.

## Domain Invariants

- One PDE Owner can control multiple Telegram Resource Connections, including user and bot connections.
- A Resource Connection is distinct from Client identity and every secret technical material.
- The Desk exposes only declared operations and never raw adapter access.
- The Desk does not infer intent, choose Resource Connection, broaden Delegation, or reinterpret authorization.
- Authorization is deterministic Runtime work, not LLM reasoning or Desk-local authorization.
- Requests/outcomes are operation-specific; message concepts belong only to message operations.
