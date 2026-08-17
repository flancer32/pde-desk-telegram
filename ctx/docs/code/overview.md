# Code Overview

- Path: `ctx/docs/code/overview.md`
- Changed: `20260817`

## Current Code Boundary

The package currently contains no runtime implementation. `src/` and `test/` exist as tracked directory markers only. `package.json` defines the package identity, scripts, and TeqFW namespace mapping; `types.d.ts` is the root ambient type map.

## Code Structure

- `src/` — future native ESM TeqFW components under `Alarisa_Dcr_Tool_Telegram_`.
- `test/` — future Node.js tests for deterministic behavior and explicitly invoked real integration checks.
- `types.d.ts` — package-level aliases for public TeqFW components and small package-owned contracts when they are introduced.

No source module, composition root, configuration reader, Telegram client, or persistence adapter exists yet. The accepted first-iteration implementation mapping is:

- a tool-operation component whose `operations()` descriptors authoritatively declare `telegram.account.getMe` and `telegram.message.send`, including stable identifier and input/result/error contracts, and whose `execute(operation, input)` dispatches only those operations;
- a Telegram capability component that validates `chatId` and non-empty plain text, maps terminal success/failure/uncertain values to machine-readable outcomes, never authorizes callers, and never exposes TDLib structures as Tool contract values;
- a TDLib adapter behind an injected/fakeable boundary that owns the JSON/native client, authorization-state updates, readiness, command translation, and pending-message correlation with terminal send indications; and
- a trusted local configuration/session provider that supplies credentials, TDLib runtime location, and persistent directories only to the adapter;
- separately invoked setup, integration, and acceptance entry points outside the normal operation boundary.

Do not freeze exact JavaScript method signatures merely because this conceptual boundary exists. Do preserve exact Telegram identifiers: the public outcome contract must use a lossless representation when a JavaScript numeric value cannot safely represent a TDLib identifier.

The adapter converts a send to TDLib `sendMessage` with an `inputMessageText`/`formattedText` plain-text payload. Its immediate returned message is pending evidence only. Correlated `updateMessageSendSucceeded` determines `success`; correlated `updateMessageSendFailed` or deletion/loss of the pending outgoing message determines `failed`; no recognizable terminal evidence before timeout determines `uncertain`. The capability layer, not the adapter, owns operation names and external outcome categories.

## Engineering Constraints

- Use native ESM JavaScript with `.mjs` source files and English intent comments.
- Use JSDoc for injected dependencies and public contracts.
- Use the declared TeqFW namespace and explicit dependency tokens for DI-managed components.
- Keep application composition in an appropriate host boundary; business components must not construct a container or discover packages themselves.
- Keep credentials and session material out of source control, logs, fixtures, and agent-visible output.
- Do not add production dependencies without an explained product or architecture need.

## Test Boundary

Deterministic unit tests must cover operation declaration/dispatch, input validation, expected TDLib send translation, and all four pending-send terminal paths: success, explicit failure, correlated deletion/loss failure, and timeout uncertainty. They must also cover unavailable/not-ready client behavior without Telegram credentials or a network connection. Real integration and acceptance tests must be opt-in, use a configured test chat, and be separated from the default test command. The first iteration has no generalized retry or replay behavior to implement.
