# Architecture Behavior

- Path: `ctx/docs/architecture/behavior.md`
- Changed: `20260817`

## Current State

There is no implemented runtime flow: `src/` contains only a directory marker. The behavior below is the accepted first-iteration target, not a description of existing code.

## Required Request Flow

1. A local caller uses the tool-operation boundary to list operations or invoke one operation with operation-specific input.
2. The capability layer rejects an unsupported operation. For this iteration, every exposed operation is permitted; no request carries a Principal, Assistant, credential, session, or authority selector.
3. `telegram.account.getMe` requires an authorized ready session. `telegram.message.send` requires an explicit stable `chatId` and non-empty final plain-text `text`; it does not resolve human names.
4. The capability layer validates before the external side effect and calls the TDLib adapter only while its client/session reports ready.
5. The adapter sends the corresponding TDLib JSON request, including a `sendMessage` request with an `inputMessageText` plain-text payload for a message send.
6. TDLib returns or updates the resulting account/message state; the adapter identifies the response for the request and the capability layer normalizes a machine-readable outcome.
7. The caller receives the operation name and either normalized account/message identity or a normalized failure category, never TDLib credentials or session material.

The exact ingress and adapter steps are open because the DCR Runtime contract does not yet exist.

## Failure And Recovery

- Missing, malformed, or ambiguous `chatId`, or missing/empty text: stop before sending and return an invalid-input outcome.
- TDLib client unavailable, not initialized, still authorizing, or not ready: return an unavailable/not-ready outcome without a Telegram send.
- Telegram rejects a command or TDLib reports a failure: return a normalized Telegram-rejected or Telegram-failed outcome with safe diagnostic detail.
- A timeout or lost response after dispatch leaves the external result uncertain; return that uncertainty explicitly and do not retry automatically.
- Credential or session exposure risk: never log, return, or persist the sensitive value in an agent-visible area.
- Interactive authorization input is accepted only by a trusted local setup flow, never by a normal tool operation.

## Product Dependency

These flows refine the product lifecycle in `ctx/docs/product/use-cases.md`; they do not create new product behavior. Any new flow, durable state owner, or external boundary must be documented and approved first.
