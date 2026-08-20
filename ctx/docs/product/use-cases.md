# Product Use Cases

- Path: `ctx/docs/product/use-cases.md`
- Changed: `20260820`

## Purpose

Defines product goals and expected outcomes for programmable Telegram representation. It does not define API, storage, policy syntax, or implementation flows.

## Establish a Principal-Controlled Telegram Representation

The Principal establishes a contour with one Assistant and one or more controlled Telegram identities. The expected outcome is that identities are known as selectable non-secret representation contexts while their credentials/sessions remain trusted-side only.

## Select and Authorize a Telegram Operation

The Assistant uses Principal-representation context to select an operation, Telegram Identity, target/resources, and arguments. The DCR Center authorizes or rejects that complete selection under Principal-defined authority. The Tool neither selects an identity nor corrects one.

## Execute an Authorized Telegram Operation

- **Goal:** execute the exact authorized operation through the selected identity when it is implemented and valid.
- **Expected outcome:** the Tool resolves the identity internally, uses its appropriate adapter and hidden secret mechanism, and returns a factual machine-readable result.
- **Boundary:** identity selection is not credential selection; the Tool does not expose or accept tokens, sessions, or other secret material.

## Reject Unauthorized, Unsupported, or Invalid Work

The DCR Center rejects a request outside authority without invoking the Tool. The Tool returns explicit unsupported or invalid outcomes without Telegram execution when its declared operation or operation-specific input is invalid.

## Current Iteration: Send a Plain-Text Message

The current executable slice performs `telegram.message.send` to an explicit stable `chatId` and exposes `telegram.account.getMe` for its single configured TDLib user identity. These operations currently accept neither an identity selector nor secrets because multi-identity routing is not implemented. This implementation fact does not prohibit target-model requests from selecting a Telegram Identity.

## Use-Case Invariants

- Implemented Tool operation and DCR permission remain distinct.
- A Capability Request may select a Telegram Identity but never a credential/session/token or authority configuration.
- A forwarded request does not itself authorize execution; DCR makes that decision before Tool invocation in the integrated model.
- Credentials and equivalent secrets are never retrievable, inspectable, exportable, selectable, or usable outside the trusted side.
- Message sending resolves only after a correlated terminal TDLib send-state update; timeout is uncertain and does not trigger automatic resend.
