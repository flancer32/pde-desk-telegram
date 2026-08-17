# Architecture Behavior

- Path: `ctx/docs/architecture/behavior.md`
- Changed: `20260817`

## Current State

There is no implemented runtime flow: `src/` contains only a directory marker. The behavior below is the accepted first-iteration target, not a description of existing code.

## Required Request Flow

1. A caller uses `operations()` to discover Tool-declared operations or `execute(operation, input)` to invoke one operation.
2. In standalone development, the trusted local test harness invokes the Tool directly; there is no authorization layer in the package. With DCR integration, the DCR Center authorizes before invoking the same Tool boundary.
3. The capability layer rejects an undeclared operation and validates operation-specific input. `telegram.account.getMe` requires a ready session; `telegram.message.send` requires an explicit stable `chatId` and non-empty plain-text `text`.
4. For a send, the adapter calls TDLib `sendMessage` with an `inputMessageText` payload. The returned message can be a temporary message in a sending state and is not a successful Tool result.
5. The adapter records pending correlation using the target chat and the temporary message identifier returned by TDLib, then waits for a correlated terminal indication.
6. `updateMessageSendSucceeded` with the matching previous temporary message identifier produces the final message identity and a Tool `success` result.
7. `updateMessageSendFailed` with the matching previous temporary message identifier produces a Tool `failed` result with normalized safe error information.
8. TDLib may remove a failed pending outgoing message through a correlated deletion/loss update rather than only `updateMessageSendFailed`; that correlated terminal deletion/loss produces a Tool `failed` result.
9. Timeout, lost correlation, or no recognizable terminal indication produces an `uncertain` result and no automatic resend.
10. The caller receives only the operation name and factual normalized result or error, never TDLib credentials or reusable session material.

The exact ingress and adapter steps are open because the DCR Runtime contract does not yet exist.

## Failure And Recovery

- Missing, malformed, or ambiguous `chatId`, or missing/empty text: stop before sending and return an invalid-input outcome.
- TDLib client unavailable, not initialized, still authorizing, or not ready: return an unavailable/not-ready outcome without a Telegram send.
- Telegram rejects a command or TDLib reports a failure: return a normalized Telegram-rejected or Telegram-failed outcome with safe diagnostic detail.
- A correlated deletion/loss of a pending outgoing message: return terminal `failed`, never `success` or an indefinite wait.
- A timeout or lost response after dispatch leaves the external result uncertain; return that uncertainty explicitly and do not retry automatically.
- Credential or session exposure risk: never log, return, or persist the sensitive value in an agent-visible area.
- Interactive authorization input is accepted only by a trusted local setup flow, never by a normal tool operation.

## Product Dependency

These flows refine the product lifecycle in `ctx/docs/product/use-cases.md`; they do not create new product behavior. Any new flow, durable state owner, or external boundary must be documented and approved first.
