# AI Introduction

- Path: `ctx/docs/ai-intro.md`
- Changed: `20260820`

## Project Type

This repository is an experimental Node.js ESM package providing a Telegram-specific Delegated Capability Runtime (DCR) Tool for Alarisa.

## Product Role

The Tool is a Telegram-specific capability provider for a Principal's controlled Telegram identities. In DCR terms, that Principal is the DCR Owner: both names denote the same represented person for this Tool, not separate authority subjects. An Assistant selects an Operation ID, External Identity, target/resources, and arguments. DCR Runtime authorizes that complete choice; the Tool executes it without reasoning about intent or authority.

`External Identity` and the generic invocation boundary are shared contracts owned by `@flancer32/alarisa-dcr-contract`. A Telegram Identity is their Telegram-specific specialization. It is distinct from Credential / Session, Authority / Grant, and Operation ID. User accounts and bots are valid identity kinds; TDLib and Bot API are corresponding integration mechanisms, not alternative product definitions.

## Current Executable Iteration

The first identity-aware executable slice is implemented: the two shared operations `telegram.account.getMe` and `telegram.message.send` can route through a TDLib-backed user binding or a Bot API-backed bot binding. The package keeps bindings Tool-internal and in-memory; generic identity discovery, persistence, and a canonical ID format are not implemented.

The package remains independently testable. A trusted local harness may invoke the transitional legacy facade, while the target execution is `Assistant -> DCR Runtime -> Telegram Tool -> Telegram` through shared descriptors and Tool Invocation. The Tool depends on `@flancer32/alarisa-dcr-contract` for interoperability, not on a DCR Runtime implementation or transport.

## Security Boundary

Credentials, tokens, API secrets, TDLib database/files state, authorization keys, and equivalent material remain inside the Telegram Tool trusted boundary. The Tool must not expose raw adapters, choose or replace the Assistant's selected External Identity, or evaluate authority.

## Reading Angle

1. Read [`product/overview.md`](product/overview.md) for durable product semantics.
2. Read product domain, roles, and use cases for terminology and boundaries.
3. Read architecture, environment, then code documents for the current TDLib implementation slice.
