# Product Overview

- Path: `ctx/docs/product/overview.md`
- Changed: `20260821`

## Product Identity

`@flancer32/pde-desk-telegram` is the Telegram Desk for Personal Digital Embassy.
It represents the Owner's Telegram Resources and exposes Telegram-related Capabilities.
It is not an AI assistant, PDE Runtime, OAuth server, global authorization service, or MCP tool.

PDE has exactly one Owner, the only human principal in its current model.
External Clients are software and use Runtime-managed OAuth Delegation where appropriate.
There are no external human users, Actor identities, or separate Principal roles.

## Capability Boundary

Telegram offers identity-specific technical Capability surfaces.
The Desk determines what it implements and whether an authorized selected Telegram Resource connection is technically compatible.
Runtime determines whether active Owner Delegation/policy permits a Client to use an operation over the requested Owner Resource.

```text
available Telegram Capability
  → Desk implementation coverage
  → Runtime Delegation / Policy authorization
  → Telegram execution
```

Implemented capability is not permission.
The Desk never creates or evaluates Client Delegation.

## Resource Connection and Secrets

`External Identity` is the shared non-secret selector for an Owner Resource connection.
This Desk resolves it internally as a Telegram Identity and then maps it to private credential/session material and an adapter.
It is not Client identity, an OAuth token, Delegation, or a credential profile.

No operation input/result selects, carries, reads, or exports Telegram tokens, API secrets, TDLib database/files directory, authorization key, or reusable session material.

## Current Delivery Iteration

Current executable slice supports:

- a TDLib-backed Telegram user connection;
- a Bot API-backed bot connection supplied by trusted composition;
- `telegram.account.getMe` and `telegram.message.send`;
- explicit Desk Invocation with `externalIdentity` outside operation input; and
- Test DC, Bot API acceptance, and Production acceptance boundaries.

The package does not implement PDE Owner authentication/Session, Client registration, OAuth, token validation, Delegation/revocation, or audit.
Direct trusted local facade use exists for setup/tests only and does not make this Desk a standalone Client access service.

## Durable Invariants

- Runtime authorization is required before deployed Desk execution.
- Desk implementation and Telegram availability never themselves authorize an operation.
- The Desk cannot create a Client-facing bypass around Runtime policy.
- The Desk resolves only the selected Owner Resource connection and never silently substitutes another.
- Credentials/reusable session material remain Desk-side and never Client-visible.
- Message-send timeout after dispatch is uncertain and must not cause automatic duplicate send.
