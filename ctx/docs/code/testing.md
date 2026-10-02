# Testing Overview

- Path: `ctx/docs/code/testing.md`
- Changed: `20260915`

## Test Structure

The repository has deterministic unit/plugin checks and explicit real-Telegram acceptance with separate evidence scopes:

- `npm test` — deterministic unit tests using fake TDLib boundaries; no network or Telegram side effects.
- `npm run test:plugin` — actual TeqFW namespace discovery, package metadata, Object Container resolution, configuration projection, and public Desk invocation with a fake adapter.
- `npm run test:integration` — real `tdl`/TDLib against Telegram Test DC, only when a dedicated authorized session and test chat are configured.
- `npm run test:acceptance` — explicit Bot API chat/channel acceptance when the corresponding test variables exist, plus Production smoke test when separately opted in.

Real external commands are never part of `npm test`.

## Unit Coverage

Unit tests cover:

- typed configuration projection of an optional test bot token and its absence without requiring a credential;
- operation declaration and dispatch;
- unknown operation, invalid identifier, empty text, extra-field, and invalid chat ID rejection;
- normalized `getMe` success/unavailable outcomes, including omission of absent optional identity fields rather than `undefined` or `null`;
- pending send → correlated `updateMessageSendSucceeded` → success;
- pending send → `updateMessageSendFailed` → failure;
- correlated pending-message deletion → terminal failure;
- timeout → uncertainty with no resend;
- unrelated updates and concurrent sends; and
- malformed adapter success data cannot produce false public success;
- Bot API success, API rejection, malformed response, network failure, token redaction, and uncertain send semantics;
- shared descriptor shape and explicit Resource Connection routing with no fallback;
- QR-only authorization state/revision replacement, password-required continuation, unsupported-state failure, terminal cleanup, and secret-free safe snapshots; and
- server-side QR encoder output is tested without an external QR service; and
- lifecycle startup/shutdown uses only `onStartup()` and `onShutdown()`, with adapter cleanup reached through the host lifecycle.

## Plugin Coverage

The plugin test uses namespace discovery, confirms the lifecycle plugin exposes
no interactive CLI command, resolves the public Desk with a fake adapter, loads
cfg through TeqFW, and calls both public operations. Runtime-host integration
also proves the resource-aware DeskGuard protects Desk static/API/SSE/image boundaries.

Web authorization unit tests use generated ephemeral values and never place
QR links/tokens, API hashes, passwords, login codes, session material, or
private paths in fixtures or assertions.

## Real TDLib And Acceptance Truthfulness

The Test DC, Bot API, and Production tests use their real adapters and do not replace them with mocks. If credentials, native runtime, distinct state directories, authorized session, or required chat are missing, the test is reported as `SKIP not executed` with the missing prerequisite. Bot chat and channel acceptance call `getMe`, bind one test-only opaque Resource Connection, and perform exactly one send without retry. Channel acceptance uses `TEST_CHANNEL_ID` and validates the Bot API `sender_chat` response shape. Secret values are never included in skip/error output.

Production acceptance has an additional `PRODUCTION_ACCEPTANCE=true` opt-in, does not accept an arbitrary target, does not resend an uncertain request, and reports cleanup independently from proven send success.

## Required Checks

- `npm run typecheck`
- `npm test`
- `npm run test:plugin`
- `npm run test:integration`
- `npm run test:acceptance`
- `teqfw-esm-validator src`
- `git diff --check`

## Family Initialization Checks

`npm test` includes unit, component, plugin/DI and package-artifact checks.
Unit tests mirror `src/` and verify one component with explicit fakes. Pipeline ordering and setup-page source checks belong under `test/component/`; they are retained and remain part of `npm test`.
Run `teqfw-platform .`, `teqfw-esm-validator src`, and `adsm-ctx validate .` in addition to type checks. Live Test DC/Production tests are separate optional verification and do not run during structural initialization.
