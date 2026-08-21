# Testing Overview

- Path: `ctx/docs/code/testing.md`
- Changed: `20260817`

## Test Structure

The repository has deterministic unit/plugin/CLI checks and explicit real-Telegram commands with separate evidence scopes:

- `npm test` — deterministic unit tests using fake TDLib boundaries; no network or Telegram side effects.
- `npm run test:plugin` — actual TeqFW namespace discovery, package metadata, Object Container resolution, configuration projection, and public Desk invocation with a fake adapter.
- `npm run test:integration` — real `tdl`/TDLib against Telegram Test DC, only when a dedicated authorized session and test chat are configured.
- `npm run test:acceptance` — explicit Bot API chat/channel acceptance when the corresponding test variables exist, plus Production smoke test when separately opted in.
- `npm exec -- teq help` — metadata-level local check that command discovery works without selecting the interactive authorization command or creating a Telegram side effect.

Real external commands are never part of `npm test`.

## Unit Coverage

Unit tests cover:

- typed configuration projection of an optional test bot token and its absence without requiring a credential;
- operation declaration and dispatch;
- unknown operation, invalid identifier, empty text, extra-field, and invalid chat ID rejection;
- normalized `getMe` success/unavailable outcomes;
- pending send → correlated `updateMessageSendSucceeded` → success;
- pending send → `updateMessageSendFailed` → failure;
- correlated pending-message deletion → terminal failure;
- timeout → uncertainty with no resend;
- unrelated updates and concurrent sends; and
- malformed adapter success data cannot produce false public success;
- Bot API success, API rejection, malformed response, network failure, token redaction, and uncertain send semantics;
- shared descriptor shape and explicit Resource Connection routing with no fallback;
- the finite `pde:desk:telegram:authorize` command delegates to a fake adapter, returns safe completion data, and does not own process status or adapter shutdown; and
- lifecycle startup/shutdown uses only `onStartup()` and `onShutdown()`, with adapter cleanup reached through the host lifecycle.

## Plugin Coverage

The plugin/CLI test uses the actual runtime package graph and package metadata. It verifies namespace discovery, static `pde:desk:telegram:authorize` descriptor validation and help visibility, and lifecycle-plugin startup/shutdown without resolving the command product for help. It separately resolves the public Desk with a fake adapter, loads cfg through the TeqFW mechanism, and calls both public operations.

CLI command unit tests use a fake adapter. They never perform interactive Telegram authorization and never read a developer's `.env`. A test that must prove full CLI configuration uses a dedicated test fixture or explicit dotenv file with non-secret values; it does not add a production Container configurator merely to make tests pass.

## Real TDLib And Acceptance Truthfulness

The Test DC, Bot API, and Production tests use their real adapters and do not replace them with mocks. If credentials, native runtime, distinct state directories, authorized session, or required chat are missing, the test is reported as `SKIP not executed` with the missing prerequisite. Bot chat and channel acceptance call `getMe`, bind one test-only opaque Resource Connection, and perform exactly one send without retry. Channel acceptance uses `TEST_CHANNEL_ID` and validates the Bot API `sender_chat` response shape. Secret values are never included in skip/error output.

Production acceptance has an additional `PRODUCTION_ACCEPTANCE=true` opt-in, does not accept an arbitrary target, does not resend an uncertain request, and reports cleanup independently from proven send success.

## Required Checks

- `npm run typecheck`
- `npm test`
- `npm run test:plugin`
- `npm run test:integration`
- `npm run test:acceptance`
- `npm exec -- teq help`
- `teqfw-esm-validator src`
- `git diff --check`
