# Testing Overview

- Path: `ctx/docs/code/testing.md`
- Changed: `20260817`

## Current Test State

The repository has no implementation tests yet. `npm test` currently runs Node's test runner and reports zero tests; this is a baseline state, not evidence of product readiness.

## Test Structure

- `test/` is the project test boundary.
- Deterministic unit tests belong in the test tree and should not require Telegram credentials.
- Integration tests exercise the real TDLib runtime and Telegram stack, and must be explicitly invoked with local trusted configuration.
- Acceptance tests exercise the controlled real Principal account and designated real chat, and must be explicitly invoked separately from unit and integration tests.

## Unit Test Requirements

Use a fake or mock TDLib boundary; no unit test may require a Telegram account or network connection. Verify operation lookup and dispatch, `chatId` and plain-text validation, conversion of `telegram.message.send` into the expected TDLib `sendMessage`/`inputMessageText` request, and these four pending-send terminal paths:

- pending message → correlated `updateMessageSendSucceeded` → `success`;
- pending message → correlated `updateMessageSendFailed` → `failed`;
- pending message → correlated deletion/loss → terminal `failed`; and
- pending message → timeout without recognizable terminal result → `uncertain`.

Also verify unavailable or unauthenticated client behavior.

The fake boundary must let tests prove capability-layer logic without treating a TDLib JSON object as the public package outcome.

## Required Checks

- `npm run typecheck` checks JavaScript and JSDoc against `jsconfig.json`.
- `npm test` runs only deterministic unit tests.
- `npm run test:integration` is the explicit real TDLib/Telegram integration target.
- `npm run test:acceptance` is the explicit controlled-real-account acceptance target and must require an additional side-effect opt-in guard.
- `teqfw-esm-validator src` checks TeqFW ESM modules when source modules exist.
- `adsm-ctx adsm-ctx:validate` checks the cognitive-context structure.
- `git diff --check` checks whitespace before handoff.

## Integration Tests

Integration tests use real TDLib and Telegram with ignored local configuration. They verify:

- TDLib initialization and transition to a ready client;
- restoration of an authorized session;
- identification of the logged-in Principal with `telegram.account.getMe`;
- access to the configured test chat;
- submission of a uniquely marked plain-text message and its pending send state;
- correlation of a terminal `updateMessageSendSucceeded` with the original Tool operation; and
- propagation of real TDLib send errors.

Support a separate Telegram test environment where practical. Its account/session state and test chat configuration must be separate from production Telegram configuration.

## Acceptance Test

The acceptance test uses a controlled real Telegram account/session and a designated real Telegram chat. It proves the product property that the tool causes Telegram to record a `telegram.message.send` message as sent by the authenticated Principal.

It exercises only the public Tool boundary (`operations()` and `execute(operation, input)`), never the TDLib adapter directly.

1. Confirm that `operations()` declares `telegram.message.send`.
2. Determine the authenticated user through the public Tool boundary.
3. Generate uniquely identifiable plain-text content.
4. Invoke public `execute("telegram.message.send", input)` against the designated `chatId`.
5. Observe correlated terminal TDLib send success rather than treating immediate `sendMessage` return as success.
6. Obtain the final Telegram message identity/result returned by the Tool.
7. Verify the target chat.
8. Verify exact message content.
9. Verify that the message sender corresponds to the authenticated Principal account.

The first development run may additionally confirm the same message visually in a normal Telegram client.

## Real Integration Safety

Real Telegram tests must not run accidentally in the default test or CI command. They must load secrets only from ignored local configuration, fail on missing or ambiguous targets, avoid printing session material, validate structured outcomes, and make externally visible test messages identifiable when appropriate.

## Acceptance Boundary

Mocks and deterministic tests are necessary but insufficient. MVP acceptance requires an explicitly invoked real end-to-end send from the Principal's personal Telegram account after the capability and safety boundaries are implemented.
