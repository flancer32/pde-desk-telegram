# Architecture Behavior

- Path: `ctx/docs/architecture/behavior.md`
- Changed: `20260817`

## Implemented Request Flow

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
11. The lifecycle participant closes native TDLib resources during TeqFW host cleanup.

## Authorization Flow

The trusted `telegram:authorize` setup command resolves the same adapter through a TeqFW host, supports TDLib's interactive phone/code/2FA login through `tdl`, and persists the resulting state. Normal Tool operations never accept interactive secrets and never select a session directory.

## Failure And Recovery

- Missing or malformed `chatId`, missing/empty text, unknown operations, and extra fields are rejected deterministically.
- Missing credentials, non-ready authorization, unavailable native TDLib, or TDLib command errors become safe normalized outcomes.
- Malformed adapter success data cannot become a public success.
- A timeout remains uncertain and does not trigger automatic retry.

## Product Dependency

These flows refine the product lifecycle in `ctx/docs/product/use-cases.md`; they do not add DCR authorization or redefine the long-term Telegram capability surface.
