# Testing Overview

- Path: `ctx/docs/code/testing.md`
- Changed: `20261018`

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

History pagination regression tests must model TDLib 1.8.66 exclusive `offset: 0` behavior, not assume that `offset: -1` means older messages. Verify filling a requested limit across short batches, empty exhaustion, deleted anchors, strict decreasing IDs, duplicate suppression, bounded request counts, and failure without partial success when a provider stalls or fails.

## Explicit Reaction Refinement Coverage

Adapter tests reproduce missing snapshot metadata with a positive server-list
count, totals-only `limit: 1`, two users sharing an emoji, custom emoji, complete
pagination, malformed/changing/incomplete lists, repeated entries/cursors, the
page bound, per-message unknown failures with mandatory `totalCount: -1`, successful confirmed zeros and bounded concurrency. Diagnostics
must redact reactor lists and opaque offsets. Ordinary history/get tests assert
that populated, absent, empty, malformed and tag reaction snapshots never enter the message DTO and that no implicit list query is added. Public schemas and history/message types must exclude reactions; service tests reject adapters that reintroduce the field, including an explicit undefined value.
Service tests reject miscorrelated output, leaked fields, paid-list entries,
invalid unions, duplicate type aggregates, mismatched totals, failed items without exactly `totalCount: -1`, negative successful counts, and failed items carrying reaction breakdowns. Descriptor and
router tests verify bounded input, separate Capability authority and bot rejection.
Plugin tests exercise discovery and both result modes through the real DI
adapter/service/public handler chain with fake TDLib, including a mixed successful/failed reaction batch and omission of provider reaction metadata from both message-read handlers. Live read-only validation
is separate from send-bearing integration/acceptance suites.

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
- `npm run check:esm`
- `git diff --check`

## Family Initialization Checks

`npm test` includes unit, component, plugin/DI and package-artifact checks.
Unit tests mirror `src/` and verify one component with explicit fakes. Pipeline ordering and setup-page source checks belong under `test/component/`; they are retained and remain part of `npm test`.
Run `npm run check:topology`, `npm run check:esm`, and `adsm-ctx validate .` in addition to type checks. Live Test DC/Production tests are separate optional verification and do not run during structural initialization.



Known package-root ESM incompatibility: [validator issue #46](https://github.com/flancer32/skill-teqfw-esm-validator/issues/46). `npm run check:esm` intentionally retains the required root target and reports its actual non-zero result. Existing adapter API/source/type maps are preserved by the owner decision. Source-only ESM validation is supplemental evidence and does not replace the root check.

Install the pinned development CLIs as standalone hosts before running package checks:

```sh
npm install --global git+https://github.com/flancer32/skill-teqfw-platform.git#104d10147cd767a3496858b6b371907b6bbd40f6 @flancer32/skill-teqfw-esm-validator@0.14.1 @flancer32/skill-adsm-ctx@0.3.0
```

These tools are available in the verification environment. They run as standalone global CLI hosts because their Node package registry confines dependency discovery to the CLI host root; ordinary project-hoisted dev dependencies are outside that boundary. The topology tool is pinned to a GitHub revision because its npm package is not published. These tools do not add PDE runtime dependencies.
