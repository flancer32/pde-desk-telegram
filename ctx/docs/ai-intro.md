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
Runtime owns trusted Client identity, OAuth, Owner-controlled Delegation, and audit.

For a protected request, Runtime validates access token, establishes trusted Client/security context, and evaluates current Delegation before invoking this Desk.
The token is not Delegation.
A trusted Client identity may come from a selected OAuth/client mechanism rather than one mandatory local registration workflow.

The Telegram Desk receives an already authorized invocation in deployed Runtime integration.
`resourceConnection` is a shared non-secret Owner Resource Connection selector specialized internally as a Telegram Resource Connection.
It is not Client identity, access token, Delegation, Credential, or Session.

## Current Executable Iteration

The package implements account identity and plain-text sending through TDLib user or Bot API bot bindings. TDLib user bindings additionally implement contact and known-chat list/get/search/history reads; Bot API bindings report those reads as unsupported.
Bindings are Desk-internal and in-memory; generic Resource discovery, persistence, and canonical selector format are not implemented.

A trusted local harness can call the transitional facade directly for setup/tests.
That direct path does not define deployed Runtime authorization or external Client access.
The package depends on `@flancer32/pde-sdk`, not on Runtime implementation or transport.

## Security Boundary

Credentials, tokens, API secrets, TDLib database/files state, and authorization keys remain in the trusted Desk boundary.
The Desk does not choose/replace the selected Resource Connection, expose raw adapters, or decide PDE authorization.

## Reading Angle

1. Read `product/overview.md`, then product domain, roles, and use cases.
2. Read architecture, environment, then code documents for the current TDLib implementation.
