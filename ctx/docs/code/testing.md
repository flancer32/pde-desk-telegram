# Testing Overview

- Path: `ctx/docs/code/testing.md`
- Changed: `20261008`

## Verification Scope And Targets

PDE is in active evolution. Follow the global `pde-skill` reference `references/verification-policy.md`; this document owns this package's executable profile and local targets. Finish the owning package independently before checking consumers. Use their public contracts; do not load dependency-private context or rerun dependency suites.

**Owned target:** Desk operations and routing, TDLib/Bot API outcome semantics, credential redaction and lifecycle; deterministic tests by default.
Success means the affected implemented contract and its failure/invariant cases pass, with no new relevant failures. Existing limitations stay explicit; skipped prerequisites and known baseline failures are not passes. No universal coverage percentage or performance threshold is introduced.

| Change | Required scope |
|---|---|
| Documentation/instructions only | Review affected meaning/links, `adsm-ctx validate .` when context changes, and `git diff --check`; no installation, runtime tests or type checks. |
| Package implementation | Focused tests while editing; `npm test` once at completion of the package change, plus source/type checks below. |
| Source/types/DI | `npm run typecheck` and `npm run check:esm` once for the final relevant revision; `npm run check:topology` for source/test layout changes. |
| Artifact/exports/metadata | Package/DI tests and artifact inspection affected by the change; do not duplicate an artifact check already performed by the package suite. |
| Dependency revision or composition | Changed public boundary and basic host smoke; do not repeat the provider's verified suite. |

Install with `npm ci` only when dependencies are absent/outdated or installation itself is under test. The commands below are an inventory and setup reference, not an unconditional gate. Live external tests retain their explicit opt-ins.
Record the package revision, dependency revisions relevant to the check, command/profile and outcome once. Reuse that evidence until relevant code, dependencies, configuration or environment changes. Stop when the selected targets pass; expand only for a concrete failure, changed contract/invariant, or explicit stabilization request.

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

## Available Checks (Select By Change)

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
