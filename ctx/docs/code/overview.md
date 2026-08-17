# Code Overview

- Path: `ctx/docs/code/overview.md`
- Changed: `20260817`

## Current Code Boundary

The package currently contains no runtime implementation. `src/` and `test/` exist as tracked directory markers only. `package.json` defines the package identity, scripts, and TeqFW namespace mapping; `types.d.ts` is the root ambient type map.

## Code Structure

- `src/` — future native ESM TeqFW components under `Alarisa_Dcr_Tool_Telegram_`.
- `test/` — future Node.js tests for deterministic behavior and explicitly invoked real integration checks.
- `types.d.ts` — package-level aliases for public TeqFW components and small package-owned contracts when they are introduced.

No source module, composition root, configuration reader, Telegram client, or persistence adapter is currently accepted.

## Engineering Constraints

- Use native ESM JavaScript with `.mjs` source files and English intent comments.
- Use JSDoc for injected dependencies and public contracts.
- Use the declared TeqFW namespace and explicit dependency tokens for DI-managed components.
- Keep application composition in an appropriate host boundary; business components must not construct a container or discover packages themselves.
- Keep credentials and session material out of source control, logs, fixtures, and agent-visible output.
- Do not add production dependencies without an explained product or architecture need.

## Test Boundary

Deterministic unit tests should cover request validation, recipient mapping, result normalization, and replay behavior without Telegram credentials. Real Telegram integration tests must be opt-in, use a safe configured peer, and be separated from the default test command.
