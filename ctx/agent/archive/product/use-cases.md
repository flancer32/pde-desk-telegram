# Product Use Cases

## Scope of This Retained Document

Retained version-specific contract/design for unchanged source. Read [package target architecture](../../../docs/architecture/overview.md) for the active target; browser PRT, Binding routing and host-owned Exposure here describe the retained profile only. This record does not certify target isolation or new APIs.

## Retained Content

- Path: `ctx/agent/archive/product/use-cases.md`
- Changed: `20260821`

> Historical PDE v1 context, retained for migration evidence. Applies to `v0.x`, not the browser implementation in `main`. Current authority: `product/next-iteration.md` and `architecture/migration/overview.md` under `ctx/docs/`.

## Establish Owner-Controlled Telegram Representation

The Owner configures one or more Telegram Resource Connections through PDE Runtime administration.
Expected outcome: connections are selectable as non-secret `resourceConnection` values while credentials/sessions remain only in Desk trusted boundary.

## Authorize a Telegram Capability

A Client requests a Capability and Resource through Runtime.
Runtime validates the access token, establishes trusted Client context, and evaluates active Owner Delegation before invoking the Desk.
The Desk neither selects a Telegram Resource Connection nor changes the authorization decision.

## Execute an Authorized Telegram Operation

- **Goal:** execute exact authorized operation through selected Telegram Resource Connection when implemented and technically compatible.
- **Expected outcome:** Desk resolves `resourceConnection` internally, uses appropriate adapter/hidden credential material, and returns a factual result.
- **Boundary:** Resource Connection selection is not credential selection; Desk does not expose or accept tokens/sessions/secrets.

## Reject Unsupported or Invalid Work

Runtime rejects work outside active Delegation before Desk invocation.
If authorization succeeds but Telegram connection is technically incompatible, Desk returns capability/execution failure rather than changing global authorization.
Desk rejects undeclared/invalid operation data without Telegram execution.

## Current Iteration: Send Plain Text

Current slice exposes `telegram.account.getMe` and `telegram.message.send` through selected TDLib user or Bot API bot connection, plus `telegram.contact.list` and chat list/get/search/history through TDLib user connections.
`resourceConnection` is passed through Desk Invocation, never as operation input or credential data.

## Current Iteration: Read Known Chats and History

- **Goal:** let an authorized Client inspect known Telegram chats and their message history through the selected user Resource Connection.
- **Expected outcome:** chat DTOs expose only stable chat ID, normalized type, and title; history exposes normalized newest-first message data and an optional cursor.
- **Boundary:** list/search use operation-wide `telegram:chat:*`; get/history use exact `telegram:chat:<chatId>`. Bot connections are technically unsupported. TDLib determines known-chat state and history; the Desk neither provides a public directory nor stores a parallel durable cache.

## Use-Case Invariants

- Implemented operation and Runtime permission remain distinct. The send permission may be granted for one contact as `telegram.message.send` over `telegram:chat:<chatId>`, or for all contacts with `telegram.message.send` over `telegram:chat:*`.
- A request can select Owner Resource Connection but never credential/session/token or Delegation configuration.
- Forwarded/direct local invocation does not prove deployed authorization.
- Credentials remain inaccessible outside Desk trusted boundary.
- Message sending waits for terminal TDLib evidence; timeout is uncertain and never automatically resent.

## Owner-Only QR Setup

- **Goal:** establish the trusted Telegram user session for an Owner Resource Connection.
- **Expected outcome:** Runtime authenticates the Owner and protects a package-owned Desk page; Desk starts QR authorization, renders the current QR server-side, publishes safe state/revision updates, and optionally accepts one TDLib 2FA password continuation.
- **Recovery:** QR refresh replaces the prior server-side secret, expiration/cancellation/replacement clears the flow, and unsupported TDLib interactive states fail without requesting phone, code, email, or registration input.
- **Constraint:** Telegram QR lifetime is measured by acceptance tests and is not guaranteed by product documentation.
