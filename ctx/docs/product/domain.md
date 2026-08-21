# Product Domain Model

- Path: `ctx/docs/product/domain.md`
- Changed: `20260821`

## Core Concepts

- **Owner** — the one human represented by PDE and controller of Telegram Resources through Runtime Owner Session administration.
- **Client** — external software that may request a Telegram Capability through Runtime after Owner-controlled Delegation; it is not a human identity and this Desk does not define it.
- **PDE Runtime** — executable core that owns Owner Sessions, trusted Client/OAuth access, Delegation/policy, and authorization before Desk invocation.
- **Telegram Desk** — Resource/Capability module that validates operation input, resolves selected Telegram Resource connection, executes, and reports factual outcomes after Runtime authorization.
- **Owner Resource connection / External Identity** — shared opaque non-secret selector passed through Desk Invocation, specialized internally as Telegram Identity.
- **Telegram Identity** — Desk-internal representation of the selected Owner Telegram account/bot connection and its technical Capability compatibility.
- **Credential / Session** — secret technical material used to operate Telegram Identity, such as bot token, TDLib session/database, authorization key, or API secret.
- **Resource** — Owner-controlled Telegram account, chat, channel, or other Telegram entity that an operation concerns.
- **Capability** — action/access kind such as `telegram.account.getMe` or `telegram.message.send`, independent of Client permission.
- **Operation** — concrete technical realization of a Capability, with operation-specific input/output.
- **Delegation** — Owner-controlled Runtime authorization for a Client to use a Capability over a Resource; this Desk neither stores nor evaluates it.
- **Execution outcome** — factual machine-readable success, failure, rejection, or uncertainty result.

## Relations

```text
Owner Session → Runtime configures Telegram Resource connection
Client → Runtime OAuth/Delegation/policy authorization
       → Desk Invocation.externalIdentity
       → Telegram Identity → private credential/session → adapter → Telegram
```

Runtime provides already authorized invocation in deployed integration.
The Desk checks operation/input and Telegram compatibility, but never turns capability support into PDE permission.
A Telegram compatibility failure after Runtime authorization is execution failure, not a second global authorization decision.

## Domain Invariants

- One PDE Owner can control multiple Telegram Resource connections, including user and bot connections.
- `External Identity` is distinct from Client identity and every secret technical material.
- The Desk exposes only declared operations and never raw adapter access.
- The Desk does not infer intent, choose Resource connection, broaden Delegation, or reinterpret authorization.
- Authorization is deterministic Runtime work, not LLM reasoning or Desk policy.
- Requests/outcomes are operation-specific; message concepts belong only to message operations.
