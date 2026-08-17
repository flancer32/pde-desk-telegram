# Testing Overview

- Path: `ctx/docs/code/testing.md`
- Changed: `20260817`

## Current Test State

The repository has no implementation tests yet. `npm test` currently runs Node's test runner and reports zero tests; this is a baseline state, not evidence of product readiness.

## Test Structure

- `test/` is the project test boundary.
- Deterministic unit tests belong in the test tree and should not require Telegram credentials.
- Real Telegram integration tests must be explicitly invoked and must use a safe configured peer.

## Required Checks

- `npm run typecheck` checks JavaScript and JSDoc against `jsconfig.json`.
- `npm test` runs the Node.js test runner.
- `teqfw-esm-validator src` checks TeqFW ESM modules when source modules exist.
- `adsm-ctx adsm-ctx:validate` checks the cognitive-context structure.
- `git diff --check` checks whitespace before handoff.

## Real Integration Safety

Real Telegram tests must not run accidentally in the default test or CI command. They must load secrets only from ignored local configuration, fail on missing or ambiguous targets, avoid printing session material, validate structured outcomes, and make externally visible test messages identifiable when appropriate.

## Acceptance Boundary

Mocks and deterministic tests are necessary but insufficient. MVP acceptance requires an explicitly invoked real end-to-end send from the Principal's personal Telegram account after the capability and safety boundaries are implemented.
