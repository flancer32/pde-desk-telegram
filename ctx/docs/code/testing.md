# Testing Overview

- Path: `ctx/docs/code/testing.md`
- Changed: `20260817`

## Test Structure

The repository has four explicit commands with separate evidence scopes:

- `npm test` — deterministic unit tests using fake TDLib boundaries; no network or Telegram side effects.
- `npm run test:plugin` — actual TeqFW namespace discovery, package metadata, Object Container resolution, configuration projection, and public Tool invocation with a fake adapter.
- `npm run test:integration` — real `tdl`/TDLib against Telegram Test DC, only when a dedicated authorized session and test chat are configured.
- `npm run test:acceptance` — explicit Production smoke test, only when opted in; starts at the TeqFW host and sends only to the authenticated Principal's internally verified Saved Messages chat.

Real external commands are never part of `npm test`.

## Unit Coverage

Unit tests cover:

- operation declaration and dispatch;
- unknown operation, invalid identifier, empty text, extra-field, and invalid chat ID rejection;
- normalized `getMe` success/unavailable outcomes;
- pending send → correlated `updateMessageSendSucceeded` → success;
- pending send → `updateMessageSendFailed` → failure;
- correlated pending-message deletion → terminal failure;
- timeout → uncertainty with no resend;
- unrelated updates and concurrent sends; and
- malformed adapter success data cannot produce false public success.

## Plugin Coverage

The plugin test builds `NamespaceRegistry` from the actual runtime package graph, registers namespace roots before the first container resolution, resolves the public Tool token, loads cfg through the TeqFW mechanism, and calls both public operations. It also resolves the lifecycle component.

## Real TDLib And Acceptance Truthfulness

The Test DC and Production tests use the real adapter and do not replace it with mocks. If credentials, native runtime, distinct state directories, authorized session, or required chat are missing, the test is reported as `SKIP not executed` with the missing prerequisite. It is not reported as passing.

Production acceptance has an additional `PRODUCTION_ACCEPTANCE=true` opt-in, does not accept an arbitrary target, does not resend an uncertain request, and reports cleanup independently from proven send success.

## Required Checks

- `npm run typecheck`
- `npm test`
- `npm run test:plugin`
- `npm run test:integration`
- `npm run test:acceptance`
- `teqfw-esm-validator src`
- `git diff --check`
