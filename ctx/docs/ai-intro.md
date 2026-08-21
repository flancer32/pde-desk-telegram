# AI Introduction

- Path: `ctx/docs/ai-intro.md`
- Changed: `20260820`

## Project Type

This repository is an experimental Node.js ESM package providing a Telegram-specific Delegated Capability Runtime (PDE) Desk for Personal Digital Embassy.

## Product Role

The Desk is a Telegram-specific capability provider for a Principal's controlled Telegram identities. In PDE terms, that Principal is the PDE Owner: both names denote the same represented person for this Desk, not separate authority subjects. An Assistant selects an Operation ID, External Identity, target/resources, and arguments. PDE Runtime authorizes that complete choice; the Desk executes it without reasoning about intent or authority.

`External Identity` and the generic invocation boundary are shared contracts owned by `@flancer32/pde-sdk`. A Telegram Identity is their Telegram-specific specialization. It is distinct from Credential / Session, Authority / Grant, and Operation ID. User accounts and bots are valid identity kinds; TDLib and Bot API are corresponding integration mechanisms, not alternative product definitions.

## Current Executable Iteration

The first identity-aware executable slice is implemented: the two shared operations `telegram.account.getMe` and `telegram.message.send` can route through a TDLib-backed user binding or a Bot API-backed bot binding. The package keeps bindings Desk-internal and in-memory; generic identity discovery, persistence, and a canonical ID format are not implemented.

The package remains independently testable. A trusted local harness may invoke the transitional legacy facade, while the target execution is `Assistant -> PDE Runtime -> Telegram Desk -> Telegram` through shared descriptors and Desk Invocation. The Desk depends on `@flancer32/pde-sdk` for interoperability, not on a PDE Runtime implementation or transport.

## Security Boundary

Credentials, tokens, API secrets, TDLib database/files state, authorization keys, and equivalent material remain inside the Telegram Desk trusted boundary. The Desk must not expose raw adapters, choose or replace the Assistant's selected External Identity, or evaluate authority.

## Reading Angle

1. Read [`product/overview.md`](product/overview.md) for durable product semantics.
2. Read product domain, roles, and use cases for terminology and boundaries.
3. Read architecture, environment, then code documents for the current TDLib implementation slice.
