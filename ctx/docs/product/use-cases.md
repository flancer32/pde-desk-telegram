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

- **Goal:** perform the exact Telegram operation requested by an Assistant after the DCR Center has authorized it, when it is implemented and valid.
- **Primary role:** Assistant.
- **Supporting participants:** Principal, DCR Center, Telegram DCR Tool, and Telegram.
- **Preconditions:** a DCR Center-authorized request, a configured personal Telegram identity and session, an identified Tool operation, and satisfied operation-specific requirements.
- **Expected outcome:** the Tool executes through Telegram and returns a factual, machine-readable result.
- **Boundary:** the Tool does not choose, broaden, reinterpret, or explain the operation.

### Reject an Unauthorized Operation in the DCR Center

When a request is outside the DCR Center's Authority Surface, the DCR Center returns an explicit machine-readable unauthorized result and does not invoke the Tool.

### Reject an Unsupported or Invalid Operation

When an operation is not implemented, or its operation-specific request is invalid or ambiguous, the expected outcome is an explicit machine-readable unsupported or invalid result and no Telegram operation.

### Return a Factual Query or Execution Result

For a query or attempted external operation, the Tool reports the factual result without interpreting its meaning. Results distinguish success, unsupported operation, invalid input, unavailable session/client, Telegram send failure, and uncertain external outcome. Authorization rejection is reported by the DCR Center.

## Generic Evaluation Lifecycle

1. The Assistant selects an operation and submits a deterministic request to the DCR Center.
2. The DCR Center authorizes or rejects the request under Principal-defined authority.
3. The Tool verifies that the authorized operation is declared.
4. The Tool validates the operation-specific target, resources, and arguments.
5. The Tool executes through Telegram or returns a factual outcome. In standalone development, the trusted local harness begins at step 3 because the package has no authorization layer.

## Current Iteration: Send a Plain-Text Message

Sending a plain-text message is the target capability of the first executable iteration. Its operation is `telegram.message.send`; its target is an explicit stable `chatId`; its required argument is final plain-text content. The expected outcome identifies the requested operation, target chat, and resulting Telegram message without returning trusted session material.

`telegram.account.getMe` is also exposed so a caller and tests can identify the authenticated Principal account before a send.
Neither operation takes a Principal, Assistant, credential, session, or authority selector. In standalone development, the trusted local test harness invokes the declared operations directly; with DCR integration, the DCR Center authorizes before invoking them.
This example does not make message sending the product boundary.

## Use-Case Invariants

- Implemented Tool operation and DCR Center permission remain distinct.
- The Tool never establishes Principal-defined authority; the DCR Center does so before invoking it.
- A Tool request does not carry an Assistant, Principal, credential, session, or authority selector.
- A forwarded request does not itself authorize Tool execution, and the Tool does not infer or repeat authorization; the DCR Center makes that decision before Tool invocation in the integrated system.
- Authority configuration cannot be managed, selected, modified, or bypassed through Tool operations.
- Credentials and equivalent secrets are never retrievable, inspectable, exportable, selectable, or usable outside that interface.
- Message sending resolves only after a correlated terminal TDLib send-state update; a timeout remains uncertain and does not trigger automatic resend.
- Message-specific fields and retry semantics apply only where the relevant operation requires them.
