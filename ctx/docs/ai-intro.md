# AI Introduction

- Path: `ctx/docs/ai-intro.md`
- Changed: `20260817`

## Project Type

This repository is an experimental Node.js ESM package that provides one Telegram-specific Delegated Capability Runtime (DCR) Tool for Alarisa.

The current repository contains the first executable runtime slice and its verification layers: a TeqFW plugin, a public DI-resolved Tool facade, a TDLib adapter, deterministic unit tests, an actual plugin/DI test, and opt-in real Telegram tests.

## Problem Space

The tool must let an authorized agent request an explicitly declared Telegram operation through a Principal's personal Telegram account without exposing Telegram credentials, reusable user-session secrets, or unrestricted account access to Alarisa or model-visible context.

## Product Role

The repository owns Telegram-specific execution. Its responsibility is narrow: it is not the DCR Center, the Alarisa host, a natural-language intent interpreter, or an unrelated external-system integration. Its eventual Telegram capability coverage may grow progressively through declared operations.

The expected future boundary is:

```text
Assistant -> DCR Center -> Telegram DCR Tool -> Telegram
```

The DCR Center is not implemented in this repository.

## Primary Audience

- The Principal, who controls grants and the trusted Telegram account.
- Alarisa or another authorized agent, which requests granted capabilities but does not receive credentials.
- The future DCR Center, which will authorize requests and invoke tools.
- Developers and reviewers maintaining the Telegram integration.

## Technology Base

- Native ESM JavaScript for Node.js `>=20`.
- npm package metadata with a TeqFW DI namespace rooted at `src/` and `@teqfw/cli` command metadata.
- JSDoc and the root `types.d.ts` for type contracts.
- Node's test runner for tests under `test/`.
- Local `.env` for development-only configuration; secrets must remain ignored.

## Methodological Base

The repository uses ADSM context under `ctx/`. Read product documentation before architecture, architecture before environment, and environment before code.

## Current Executable Iteration

The first end-to-end slice sends one plain-text Telegram message from the Principal's personal account to an explicit stable `chatId`.
It also exposes `telegram.account.getMe` as an infrastructure and verification operation.

TDLib, through its locally installed JSON/native interface on Ubuntu, is the primary implementation technology.
TDLib is an adapter mechanism; the product capability source remains the Telegram User API / MTProto API available to a personal account.

The tool remains independently runnable and testable without a DCR Center.
Its future-mountable programmatic boundary conceptually provides `operations()` to describe supported operations and `execute(operation, input)` to run one operation and return a machine-readable outcome.

The package also contributes one trusted local TeqFW CLI command, `dcr:tool:telegram:authorize`, in the `dcr:tool:telegram` namespace for restoring the local TDLib session. TeqFW CLI treats command ids as opaque strings; this project uses `:` between namespace parts. This administrative setup path is not a Tool operation, is never an Assistant-facing capability, and does not bypass the future DCR Center for Telegram execution.

In standalone development, a trusted local test harness may invoke any operation exposed by the Tool. Authorization is outside the current package execution path and will be performed by the DCR Center when DCR integration is introduced.
This development condition does not alter the external Principal-controlled authority model or grant the caller access to credentials or reusable session state.

## Distinguishing Characteristics

- Messages are sent as the Principal's personal Telegram identity, never through the Bot API.
- A recipient is a stable Telegram identifier such as `chatId`; human-name resolution is not part of this iteration.
- TDLib authorization state is persisted locally after interactive login so normal development does not repeat login.
- The result of every operation is deterministic and machine-readable; a message send succeeds only after TDLib reports its correlated `updateMessageSendSucceeded`, while correlated failure or deletion/loss is non-success and timeout is uncertain. Results never contain credentials or reusable session material.
- Unit tests use a fake TDLib boundary and never create Telegram effects. Opt-in integration uses real TDLib and Telegram Test DC with separate Test DC state. Rare, manual, side-effect-opt-in Production acceptance sends a uniquely marked message only to the current authenticated Principal's programmatically verified Saved Messages chat; this test safety boundary does not limit the general explicit-`chatId` capability.
- The Tool executes selected operations and does not decide the user's intent.

## What This Project Is Not

- Not a multi-user SaaS or shared workspace.
- Not a Telegram chat-history reader, incoming-message processor, or autonomous reply system in the current iteration.
- Not a general contact-discovery or Telegram automation client.
- Not a replacement for the DCR Center or Alarisa's orchestration layer.
- Not a place to store Telegram credentials in source control, logs, prompts, or test fixtures.

## Reading Angle

1. Read [`product/overview.md`](product/overview.md) for product identity, scope, lifecycle, and invariants.
2. Read [`product/roles.md`](product/roles.md), [`product/domain.md`](product/domain.md), and [`product/use-cases.md`](product/use-cases.md) for product semantics.
3. Read [`architecture/overview.md`](architecture/overview.md) for the current structural boundary and open architecture decisions.
4. Read [`environment/overview.md`](environment/overview.md) and [`code/overview.md`](code/overview.md) before implementation work.
