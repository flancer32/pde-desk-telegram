# Architecture Behavior

- Path: `ctx/docs/architecture/behavior.md`
- Changed: `20260820`

## Implemented Request Flow

This is the current single-user-identity TDLib flow. It is legacy executable state and does not define the shared-contract invocation path.

1. A TeqFW host resolves `Alarisa_Dcr_Tool_Telegram_Api_Tool$` through namespace metadata and DI.
2. `operations()` returns the machine-readable declarations for `telegram.account.getMe` and `telegram.message.send`.
3. `execute()` rejects undeclared operations and invalid operation-specific input before invoking the capability service.
4. `telegram.account.getMe` requires a ready TDLib authorization state and returns normalized account identity.
5. `telegram.message.send` calls TDLib `sendMessage` with an `inputMessageText`/`formattedText` payload. The response is pending evidence.
6. The adapter records the target chat and temporary message ID, then waits for a correlated terminal indication.
7. `updateMessageSendSucceeded` returns the final message identity and a Tool `success` outcome.
8. `updateMessageSendFailed` returns a normalized Tool `failed` outcome.
9. A correlated `updateDeleteMessages` for the pending message returns terminal `failed`.
10. Timeout or missing terminal evidence returns `uncertain`; the adapter removes ephemeral correlation and does not resend.
11. The CLI lifecycle plugin closes native TDLib resources from `onShutdown()` during TeqFW host cleanup.

## Trusted Local Authorization Flow

1. An operator explicitly launches `teq dcr:tool:telegram:authorize` through the package-local TeqFW executable.
2. The launcher discovers the package graph, loads cfg sources once, initializes runtime facts, starts declared lifecycle plugins, and resolves only the selected command component.
3. The command invokes the adapter's interactive TDLib authorization flow; TDLib collects phone, login-code, and optional 2FA values locally and persists a ready session in the configured roots.
4. The command reports only safe completion identity. It neither accepts secrets as CLI input nor sets a process exit code.
5. The TeqFW host executes lifecycle shutdown once; `onShutdown()` closes the adapter regardless of command success or failure.

This flow is setup-only. Normal Tool operations never accept interactive secrets, select a session directory, or become CLI commands.

## Target Authorized Invocation Boundary

1. The Assistant selects an Operation ID, External Identity, and arguments.
2. DCR Runtime validates the shared protocol-neutral request and evaluates the DCR Owner's policy; for this Tool, that Owner is the represented Principal.
3. On `ALLOW`, the Tool receives the authorized External Identity through `@flancer32/alarisa-dcr-contract`.
4. The Telegram Tool trusted boundary determines the Telegram Identity kind's compatibility, resolves Telegram Identity → credential/session → adapter, and executes.
5. A Telegram compatibility failure after authorization is a Tool capability/execution failure, never a DCR `DENY`.

## Failure And Recovery

- Missing or malformed `chatId`, missing/empty text, unknown operations, and extra fields are rejected deterministically.
- Missing credentials, non-ready authorization, unavailable native TDLib, or TDLib command errors become safe normalized outcomes.
- Malformed adapter success data cannot become a public success.
- A timeout remains uncertain and does not trigger automatic retry.

## Product Dependency

These flows refine the product lifecycle in `ctx/docs/product/use-cases.md`; they do not add DCR authorization or redefine the long-term Telegram capability surface.
