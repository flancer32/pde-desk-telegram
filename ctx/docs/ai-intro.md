# AI Introduction

- Path: `ctx/docs/ai-intro.md`
- Changed: `20260817`

## Project Type

This repository is an experimental Node.js ESM package that provides one Telegram-specific Delegated Capability Runtime (DCR) Tool for Alarisa.

The current repository is a package baseline. The runtime implementation and tests have not been added yet.

## Problem Space

The tool must let an authorized agent request a narrowly scoped action through a Principal's personal Telegram account without exposing Telegram credentials, reusable user-session secrets, or unrestricted account access to Alarisa or model-visible context.

## Product Role

The repository owns Telegram-specific execution. It is not the DCR Runtime, the Alarisa host, a general Telegram client, or a natural-language intent interpreter.

The expected future boundary is:

```text
Alarisa / authorized agent -> DCR Runtime -> Telegram DCR Tool -> Telegram
```

The DCR Runtime is not implemented in this repository.

## Primary Audience

- The Principal, who controls grants and the trusted Telegram account.
- Alarisa or another authorized agent, which requests granted capabilities but does not receive credentials.
- The future DCR Runtime, which will orchestrate tools and enforce common policy.
- Developers and reviewers maintaining the Telegram integration.

## Technology Base

- Native ESM JavaScript for Node.js `>=20`.
- npm package metadata with a TeqFW DI namespace rooted at `src/`.
- JSDoc and the root `types.d.ts` for type contracts.
- Node's test runner for tests under `test/`.
- Local `.env` for development-only configuration; secrets must remain ignored.

## Methodological Base

The repository uses ADSM context under `ctx/`. Read product documentation before architecture, architecture before environment, and environment before code.

## Distinguishing Characteristics

- The first capability is conceptually `telegram.sendMessage(recipient, text, requestId)`.
- Messages must be sent as the Principal's personal Telegram identity, not through the Bot API identity.
- Recipient resolution must be unambiguous before an external send.
- A confirmed successful request must not silently create a duplicate message when retried.
- The tool executes granted capability requests and does not decide the user's intent.

## What This Project Is Not

- Not a multi-user SaaS or shared workspace.
- Not a Telegram chat-history reader, incoming-message processor, or autonomous reply system.
- Not a general contact-discovery or Telegram automation client.
- Not a replacement for the DCR Runtime or Alarisa's orchestration layer.
- Not a place to store Telegram credentials in source control, logs, prompts, or test fixtures.

## Reading Angle

1. Read [`product/overview.md`](product/overview.md) for product identity, scope, lifecycle, and invariants.
2. Read [`product/roles.md`](product/roles.md), [`product/domain.md`](product/domain.md), and [`product/use-cases.md`](product/use-cases.md) for product semantics.
3. Read [`architecture/overview.md`](architecture/overview.md) for the current structural boundary and open architecture decisions.
4. Read [`environment/overview.md`](environment/overview.md) and [`code/overview.md`](code/overview.md) before implementation work.
