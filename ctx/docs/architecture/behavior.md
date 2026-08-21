# Architecture Behavior

- Path: `ctx/docs/architecture/behavior.md`
- Changed: `20260820`

## Implemented Request Flow

The transitional local harness may use the legacy two-argument facade. The canonical path is the shared descriptor handler flow below.

1. A TeqFW host resolves `Pde_Desk_Telegram_Api_Desk$` through namespace metadata and DI.
2. `operations()` returns shared descriptors for `telegram.account.getMe` and `telegram.message.send`.
3. The authorized caller supplies operation input and `Desk Invocation.externalIdentity` separately.
4. The Desk rejects undeclared operations and invalid input, then resolves exactly that identity binding and checks the selected adapter capability.
5. `telegram.account.getMe` calls TDLib for a user binding or Bot API `getMe` for a bot binding and returns normalized identity.
6. `telegram.message.send` calls the selected adapter. TDLib's response is pending evidence; Bot API's successful response is the terminal message evidence.
6. The adapter records the target chat and temporary message ID, then waits for a correlated terminal indication.
7. `updateMessageSendSucceeded` returns the final message identity and a Desk `success` outcome.
8. `updateMessageSendFailed` returns a normalized Desk `failed` outcome.
9. A correlated `updateDeleteMessages` for the pending message returns terminal `failed`.
10. Timeout or missing terminal evidence returns `uncertain`; the adapter removes ephemeral correlation and does not resend.
11. A Bot API network failure after dispatch is `uncertain` and is never retried.
12. The CLI lifecycle plugin closes native TDLib resources from `onShutdown()` during TeqFW host cleanup.

## Trusted Local Authorization Flow

1. An operator explicitly launches `teq pde:desk:telegram:authorize` through the package-local TeqFW executable.
2. The launcher discovers the package graph, loads cfg sources once, initializes runtime facts, starts declared lifecycle plugins, and resolves only the selected command component.
3. The command invokes the adapter's interactive TDLib authorization flow; TDLib collects phone, login-code, and optional 2FA values locally and persists a ready session in the configured roots.
4. The command reports only safe completion identity. It neither accepts secrets as CLI input nor sets a process exit code.
5. The TeqFW host executes lifecycle shutdown once; `onShutdown()` closes the adapter regardless of command success or failure.

This flow is setup-only. Normal Desk operations never accept interactive secrets, select a session directory, or become CLI commands.

## Target Authorized Invocation Boundary

1. The Assistant selects an Operation ID, External Identity, and arguments.
2. PDE Runtime validates the shared protocol-neutral request and evaluates the PDE Owner's policy; for this Desk, that Owner is the represented Principal.
3. On `ALLOW`, the Desk receives the authorized External Identity through `@flancer32/pde-sdk`.
4. The Telegram Desk trusted boundary determines the Telegram Identity kind's compatibility, resolves Telegram Identity → credential/session → adapter, and executes.
5. A Telegram compatibility failure after authorization is a Desk capability/execution failure, never a PDE `DENY`.

## Failure And Recovery

- Missing or malformed `chatId`, missing/empty text, unknown operations, and extra fields are rejected deterministically.
- Missing credentials, non-ready authorization, unavailable native TDLib, or TDLib command errors become safe normalized outcomes.
- Malformed adapter success data cannot become a public success.
- A timeout remains uncertain and does not trigger automatic retry.

## Product Dependency

These flows refine the product lifecycle in `ctx/docs/product/use-cases.md`; they do not add PDE authorization or redefine the long-term Telegram capability surface.
