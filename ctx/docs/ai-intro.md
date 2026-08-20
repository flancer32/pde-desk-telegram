# AI Introduction

- Path: `ctx/docs/ai-intro.md`
- Changed: `20260820`

## Project Type

This repository is an experimental Node.js ESM package providing a Telegram-specific Delegated Capability Runtime (DCR) Tool for Alarisa.

## Product Role

The Tool is a Telegram-specific capability provider for a Principal's controlled Telegram identities. An Assistant reasons from the Principal's context and selects an operation, identity, target/resources, and arguments. The DCR Center authorizes that complete choice; the Tool executes it without reasoning about intent or authority.

A Telegram Identity is selectable, non-secret representation context and an explicit dimension of DCR authorization. Its credential/session is a trusted-side technical mechanism and never Assistant-visible or selectable. User accounts and bots are valid identity kinds; TDLib and Bot API are corresponding integration mechanisms, not alternative product definitions.

## Current Executable Iteration

Only the first user-identity slice is implemented: one personal user identity, one restored TDLib session, `telegram.account.getMe`, and `telegram.message.send`. TDLib is the current Ubuntu adapter for that user identity. Bot adapters, multi-identity configuration, and identity routing are not implemented.

The package remains independently testable without a DCR Center. A trusted local harness invokes the current operations directly; future integrated execution is `Assistant -> DCR Center -> Telegram Tool -> Telegram`.

## Security Boundary

Credentials, tokens, API secrets, TDLib database/files state, authorization keys, and equivalent material remain inside the trusted contour. The Tool must not expose raw adapters, choose or replace the Assistant's identity, or evaluate authority.

## Reading Angle

1. Read [`product/overview.md`](product/overview.md) for durable product semantics.
2. Read product domain, roles, and use cases for terminology and boundaries.
3. Read architecture, environment, then code documents for the current TDLib implementation slice.
