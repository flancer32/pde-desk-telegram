# Architecture Constraints

## Scope of This Retained Document

Retained version-specific contract/design for unchanged source. Read [package target architecture](../../../docs/architecture/overview.md) for the active target; browser PRT, Binding routing and host-owned Exposure here describe the retained profile only. This record does not certify target isolation or new APIs.

## Retained Content

- Path: `ctx/agent/archive/architecture/constraints.md`
- Changed: `20260821`

> Historical PDE v1 context, retained for migration evidence. Applies to `v0.x`, not the browser implementation in `main`. Current authority: `product/next-iteration.md` and `architecture/migration/overview.md` under `ctx/docs/`.

## Authority and Security

- Preserve narrow responsibility: Telegram Resource representation/execution, not PDE Owner Session, Client authentication, OAuth, Delegation, or audit.
- Treat Owner as the only human principal; do not add external-user, Actor, or Principal model.
- Require deployed Desk execution to follow Runtime authorization.
- Never provide an alternate Client-facing access/control route through Desk facade, web setup, MCP projection, or adapter.
- Preserve `resourceConnection` as non-secret Owner Resource Connection selector distinct from Client identity, token, Delegation, credential, and session.
- Do not expose Telegram credentials, QR links/tokens, login codes, 2FA values, authorization keys, TDLib state, private storage paths, or secret configuration in operation data/results/browser assets/URLs/logs/audit/JSON/SSE/prompts/fixtures/docs.
- Never substitute Resource Connection, recipient, credential, or adapter to make denied/invalid work execute.

## Execution and Lifecycle

- Expose only declared operations; do not provide raw TDLib/Bot API gateway.
- `/desk/telegram/` is trusted Telegram setup, not a Desk operation, Owner authentication, Owner Session, or OAuth flow.
- Preserve correlation-based send result: uncertain dispatch is never automatic resend.
- Lifecycle plugin owns adapter cleanup through TeqFW host shutdown; components do not take process ownership.

## Current-Implementation Constraint

No documentation may claim this package implements Owner authentication/Session, trusted Client identity, OAuth, token validation, Delegation/revocation, audit, or central Runtime authorization.
Direct local invocation remains trusted testing/setup support only.
