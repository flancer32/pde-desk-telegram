# Product Overview

- Path: `ctx/docs/product/overview.md`
- Changed: `20260821`

## Product Identity

`@flancer32/pde-desk-telegram` is the Telegram Desk for Personal Digital Embassy.
It represents the Owner's Telegram Resources and exposes Telegram-related Capabilities.
It is not an AI assistant, PDE Runtime, OAuth server, global authorization service, or MCP tool.

PDE has exactly one Owner, the only human principal in its current model.
External Clients are software and use Runtime-managed delegated access where appropriate.
There are no external human users, Actor identities, or separate Principal roles.

## Capability Boundary

Telegram offers Resource Connection-specific technical Capability surfaces.
The Desk determines what it implements and whether an authorized selected Telegram Resource Connection is technically compatible.
Runtime determines whether the current Owner Delegation permits a Client to use an operation over the requested Owner Resource.

```text
available Telegram Capability
  → Desk implementation coverage
  → Runtime current-Delegation authorization
  → Telegram execution
```

Implemented capability is not permission.
The Desk never creates or evaluates Client Delegation.

## Resource Connection and Secrets

`resourceConnection` is the shared non-secret selector for an Owner Resource Connection.
This Desk resolves it internally as a Telegram Resource Connection and then maps it to private credential/session material and an adapter.
It is not Client identity, an OAuth token, Delegation, or a credential profile.

Client identity answers which software is calling PDE.
Resource Connection answers which Owner-side Telegram account/service connection the Desk should use.
No operation input/result selects, carries, reads, or exports Telegram tokens, API secrets, TDLib database/files directory, authorization key, or reusable session material.

## Current Delivery Iteration

Current executable slice supports:

- a TDLib-backed Telegram user connection;
- a Bot API-backed bot connection supplied by trusted composition;
- `telegram.account.getMe` and `telegram.message.send`;
- TDLib user-only contact and chat reads (`telegram.contact.list`, `telegram.chat.list`, `telegram.chat.get`, `telegram.chat.search`, and `telegram.chat.history`);
- explicit Desk Invocation with `resourceConnection` outside operation input; and
- Test DC, Bot API acceptance, and Production acceptance boundaries.

The package does not implement PDE Owner authentication/Session, trusted Client identity, OAuth, token validation, Delegation/revocation, or audit.
Direct trusted local facade use exists for setup/tests only and does not make this Desk a standalone Client access service.

## Durable Invariants

- Runtime authorization is required before deployed Desk execution.
- Desk implementation and Telegram availability never themselves authorize an operation.
- The Desk cannot create a Client-facing bypass around Runtime authorization.
- The Desk resolves only the selected Owner Resource Connection and never silently substitutes another.
- Credentials/reusable session material remain Desk-side and never Client-visible.
- Message-send timeout after dispatch is uncertain and must not cause automatic duplicate send.

## Owner Telegram Setup

Telegram user-session setup is an Owner-only Desk function exposed by the
Runtime-hosted `/desk/telegram/` page. It is separate from Owner
authentication, OAuth Client authorization, Delegation, token issuance, and
delegated Capability execution.

Setup uses QR login only. A TDLib password continuation is accepted only while
the server-side flow is in `WaitPassword`, and the password is forwarded once
without being stored or returned. QR links/tokens, API credentials, login
codes, 2FA passwords, Owner-session data, TDLib state, and private storage
paths are secrets and never enter browser assets, URLs, storage, logs, audit,
JSON, SSE, fixtures, or documentation examples.
