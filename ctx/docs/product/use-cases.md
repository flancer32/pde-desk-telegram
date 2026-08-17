# Product Use Cases

- Path: `ctx/docs/product/use-cases.md`
- Changed: `20260817`

## Purpose

Defines product goals and expected outcomes for programmable Telegram representation. It does not define UI, API, storage, policy syntax, or implementation flows.

## Product Use Cases

### Establish the Principal-Controlled DCR / Tool Contour

The Principal establishes a contour bound to one Principal, one Assistant, the personal Telegram identity, credentials, and authority configuration. The expected outcome is that the Tool represents that identity without exposing credentials or reusable session material to the Assistant. Authority configuration is outside the Assistant-facing capability interface.

### Determine and Expose Supported Telegram Capabilities

The Tool exposes the Implemented Capabilities it currently supports from the Available Capability Surface. The expected outcome distinguishes what Telegram technically makes possible, what the Tool implements, and what a particular Assistant is permitted to request.

### Receive a Deterministic Telegram Operation Request

An Assistant submits a Capability Request for one already selected Telegram operation. The request supplies operation-specific resources or targets and arguments as required; it does not carry reasoning or ask the Tool to infer intent. It does not select or declare a Principal, Assistant, Telegram account, credential set, authority profile, policy, or session.

### Execute a Delegated Telegram Operation

- **Goal:** perform the exact Telegram operation requested by an Assistant when it is implemented, sufficiently authorized by the Principal, and valid.
- **Primary role:** Assistant.
- **Supporting participants:** Principal, Telegram DCR Tool, Telegram; a future DCR Runtime may participate.
- **Preconditions:** a contour already bound to the Principal, Assistant, Telegram identity, credentials, and authority configuration; an identified operation; applicable Principal-defined authority; and satisfied operation-specific requirements.
- **Expected outcome:** the Tool executes through Telegram and returns a factual, machine-readable result.
- **Boundary:** the Tool does not choose, broaden, reinterpret, or explain the operation.

### Reject an Unauthorized Operation

When a request is outside the Authority Surface, the expected outcome is an explicit machine-readable unauthorized result and no Telegram operation.

### Reject an Unsupported or Invalid Operation

When an operation is not implemented, or its operation-specific request is invalid or ambiguous, the expected outcome is an explicit machine-readable unsupported or invalid result and no Telegram operation.

### Return a Factual Query or Execution Result

For a query or attempted external operation, the Tool reports the factual result without interpreting its meaning. Results distinguish successful execution, unauthorized use, unsupported operation, invalid or ambiguous request, Telegram rejection, execution failure, and uncertain external outcome where applicable.

## Generic Evaluation Lifecycle

1. The Assistant selects an operation outside the Tool and submits a deterministic request.
2. The Tool determines whether the operation is implemented.
3. The Tool establishes whether sufficient Principal-defined authority applies to the contour-bound Assistant and request.
4. The Tool validates the operation-specific target, resources, arguments, and constraints.
5. The Tool executes through Telegram or rejects the request, then returns a factual outcome.

## Current Iteration: Send a Plain-Text Message

Sending a plain-text message is the target capability of the first executable iteration. Its operation is `telegram.message.send`; its target is an explicit stable `chatId`; its required argument is final plain-text content. The expected outcome identifies the requested operation, target chat, and resulting Telegram message without returning trusted session material.

`telegram.account.getMe` is also exposed so a caller and tests can identify the authenticated Principal account before a send.
Neither operation takes a Principal, Assistant, credential, session, or authority selector. Authorization is temporarily allow-all for these exposed operations only, as defined in [`overview.md`](overview.md).
This example does not make message sending the product boundary.

## Use-Case Invariants

- Supported does not mean permitted.
- No Telegram operation executes without sufficient Principal-defined authority established by the Tool.
- A request through the trusted Assistant-facing interface is attributed to the contour-bound Assistant, not to an Assistant ID supplied in the request.
- A forwarded request does not by itself authorize execution.
- Authority configuration cannot be managed, selected, modified, or bypassed through the Assistant-facing interface.
- Credentials and equivalent secrets are never retrievable, inspectable, exportable, selectable, or usable outside that interface.
- Message-specific fields, replay behavior, and retry semantics apply only where the relevant operation requires them.
- Where controlled retry semantics exist for external effects, the Tool must avoid silently creating unintended duplicates.
