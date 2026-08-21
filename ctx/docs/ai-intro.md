# AI Introduction

- Path: `ctx/docs/ai-intro.md`
- Changed: `20260821`

## Project Type

This repository is a native-ESM TeqFW package providing the Telegram Desk for Personal Digital Embassy.
The Desk represents Owner Telegram Resources and exposes related Capabilities.
It is not a delegated-capability runtime, AI assistant, authorization service, or MCP tool.

## PDE Boundary

PDE represents exactly one human Owner.
The Owner authenticates directly to Runtime and receives an Owner Session for control activity.
External Clients are software; there are no external human users or Actor identities.
Runtime owns trusted Client access, OAuth, Owner-controlled Delegation/policy, and audit.

The Telegram Desk receives an already authorized invocation in deployed Runtime integration.
`External Identity` is a shared non-secret Owner Resource-connection selector specialized internally as a Telegram Identity.
It is not Client identity, access token, Delegation, Credential, or Session.

## Current Executable Iteration

The package implements `telegram.account.getMe` and `telegram.message.send` through explicit TDLib user or Bot API bot bindings.
Bindings are Desk-internal and in-memory; generic Resource discovery, persistence, and canonical selector format are not implemented.

A trusted local harness can call the transitional facade directly for setup/tests.
That direct path does not define deployed Runtime authorization or external Client access.
The package depends on `@flancer32/pde-sdk`, not on Runtime implementation or transport.

## Security Boundary

Credentials, tokens, API secrets, TDLib database/files state, and authorization keys remain in the trusted Desk boundary.
The Desk does not choose/replace the selected Resource connection, expose raw adapters, or decide PDE authorization.

## Reading Angle

1. Read `product/overview.md`, then product domain, roles, and use cases.
2. Read architecture, environment, then code documents for the current TDLib implementation.
