# Testing Overview

- Path: `ctx/docs/code/testing.md`
- Changed: `20260817`

## Current Test State

The repository has no implementation tests yet. `npm test` currently runs Node's test runner and reports zero tests; this is a baseline state, not evidence of product readiness.

## Test Structure

- `test/` is the project test boundary.
- Testing has three independent levels: deterministic unit tests, real Telegram Test DC integration tests, and explicit Production acceptance.
- The first two levels prove implementation behavior and Telegram-stack integration separately; Production acceptance is a narrow, manual safety smoke test and does not redefine the product capability surface.

## Unit Tests

Unit tests use an injected fake or mock TDLib boundary. They run through ordinary `npm test`, are deterministic, and never require a Telegram account, credentials, a TDLib network connection, or any Telegram environment. `npm test` must never create Telegram side effects.

For `telegram.message.send`, unit tests must verify:

- operation declaration and dispatch;
- validation of `chatId` and non-empty plain-text input;
- translation to TDLib `sendMessage` with the expected `inputMessageText` request;
- pending message -> correlated `updateMessageSendSucceeded` -> `success`;
- pending message -> correlated `updateMessageSendFailed` -> `failed`;
- pending message -> correlated deletion/loss -> terminal `failed`;
- pending message -> timeout without recognizable terminal result -> `uncertain`;
- unavailable or not-ready client behavior; and
- no automatic resend after an `uncertain` outcome.

The fake boundary must prove capability and adapter logic without treating a TDLib JSON object as the public package outcome.

## Test DC Integration Tests

Integration tests use a real TDLib runtime and the real Telegram protocol stack against Telegram Test DC. Test DC is the mandatory integration environment for this iteration. They use a dedicated Test DC authorization/session state and dedicated TDLib database and files directories, physically and configurationally separate from Production state.

They are run by an explicit opt-in command separate from `npm test` and must never use Production Telegram. They prove:

- TDLib initialization;
- authorization or session restoration in Test DC;
- `telegram.account.getMe`;
- execution of `telegram.message.send` through the public Tool boundary;
- receipt of a terminal send result; and
- handling of real Telegram or TDLib errors.

## Production Acceptance Test

Production Telegram is used only by a rare, manual, explicitly invoked acceptance smoke test with an additional Production-side-effect opt-in. It restores a separate Production TDLib session and never shares Test DC state.

The acceptance harness has no arbitrary destination input. It must not accept `TELEGRAM_TEST_CHAT_ID`, a CLI target, a chat name, arbitrary configuration, or an unverified saved external `chatId`. Before sending, trusted test/setup code must:

1. identify the authenticated Principal using `telegram.account.getMe` or an equivalent trusted-side check;
2. determine that Principal's private self-chat / Saved Messages chat through necessary internal TDLib mechanics when needed;
3. prove that the selected chat belongs to the authenticated Principal; and
4. only then call public `execute("telegram.message.send", input)` with that verified `chatId`.

Determining the safe target does not require a new public Tool capability. The tested send itself must always cross the public Tool boundary, never call TDLib `sendMessage` directly.

The acceptance sequence is:

1. require the explicit Production-side-effect opt-in;
2. restore the separate Production TDLib session;
3. identify the authenticated Principal;
4. determine and verify that Principal's Saved Messages chat;
5. generate a unique marker, such as a UUID;
6. invoke public `telegram.message.send`;
7. wait for correlated terminal TDLib success;
8. verify final Telegram message identity, target equals the verified Saved Messages chat, exact text, and sender equals the authenticated Principal;
9. optionally make a one-time visual check in a normal Telegram client;
10. delete only the created test message when trusted harness cleanup is available; and
11. report cleanup separately: a proven send remains `PASS` if cleanup is `FAIL`.

An `uncertain` send outcome must not cause an automatic Production resend. The unique marker makes the created test object identifiable. Production acceptance is not part of the ordinary development loop or CI.

## Required Checks

- `npm run typecheck` checks JavaScript and JSDoc against `jsconfig.json`.
- `npm test` runs only deterministic unit tests.
- The future Test DC integration command is explicit and separate from `npm test`.
- The future Production acceptance command is explicit, separate from integration, and guarded by an additional side-effect opt-in.
- `teqfw-esm-validator src` checks TeqFW ESM modules when source modules exist.
- `adsm-ctx adsm-ctx:validate` checks the cognitive-context structure.
- `git diff --check` checks whitespace before handoff.

## Safety Invariants

- No test prints API credentials, authorization keys, reusable session material, or credential-bearing TDLib database/files content.
- Test DC and Production use independent sessions and TDLib database/files roots; neither may be reused by the other.
- The acceptance safety target is Saved Messages of the current authenticated Principal, not a constraint on the general `telegram.message.send` capability.
