# Product Domain Model

- Path: `ctx/docs/product/domain.md`
- Changed: `20260817`

## Purpose

Defines the product-world concepts required to understand delegated Telegram execution. It does not define database records, DTOs, API routes, or source modules.

## Domain Areas

### Delegated Authority

This area contains the Principal, authorized agent, granted capability, and capability request. The Principal owns the authority decision; the agent receives only the capability access needed to request an action.

### Telegram Execution

This area contains the Principal's personal Telegram account, its trusted user session, configured recipient/peer, and the Telegram action performed through that identity.

### Execution Safety

This area contains request identity, structured execution outcome, and the replay-safety concern that prevents a confirmed successful send from being silently repeated.

## Core Domain Entities

- **Principal** — the person whose Telegram identity and delegated authority are being used.
- **Authorized agent** — an agent permitted to request a capability under the Principal's grants.
- **Delegated capability** — a bounded action that the Principal has made available to an agent.
- **Capability request** — a normalized request for one granted action, including an unambiguous target, final content, and request identity.
- **Telegram user session** — sensitive trusted-side state that permits actions as the Principal's personal Telegram identity.
- **Recipient / Telegram peer** — the explicitly configured external target of a Telegram action.
- **Execution outcome** — the structured success or failure result of an attempted capability request.

The DCR Runtime is an adjacent domain object expected to orchestrate these concepts in the future; it is not currently implemented here.

## Ownership Principles

- The Principal owns the decision to grant capability access and the personal Telegram identity.
- The trusted DCR side owns credentials and user-session material.
- The agent owns neither the credentials nor the authority to expand its grants.
- The Telegram tool owns Telegram-specific validation and execution, not the reason for the action.
- Telegram owns the external account, peer, and resulting message state.

## Semantic Relations

The Principal grants a capability to an authorized agent. The agent submits a capability request. The trusted tool resolves the request's recipient through configured Telegram peer information, performs the action through the user session, and returns an execution outcome. A request identity connects retries with replay protection.

## Domain Invariants

- A capability request never carries credentials or reusable session secrets into agent-visible context.
- A recipient is resolved unambiguously before an external send.
- The outgoing text is fixed before execution.
- A tool cannot grant itself additional authority.
- Confirmed success cannot be silently duplicated by a retry.
