# Product Use Cases

- Path: `ctx/docs/product/use-cases.md`
- Changed: `20260817`

## Purpose

Defines product goals and expected outcomes for delegated Telegram actions. It does not define UI, API, storage, or implementation flows.

## Use Case Groups

### Configure Trusted Telegram Access

The Principal makes one personal Telegram account and at least one known recipient available on the trusted side. The expected outcome is a bounded capability environment without exposing session material to an agent.

### Request a Granted Message

An authorized agent requests a plain-text message to an unambiguous recipient. The expected outcome is either a message sent from the Principal's personal account or a structured failure without a guessed target.

### Retry an Execution Safely

An authorized caller or trusted operator retries a request after an uncertain or failed attempt. The expected outcome is that a confirmed successful request is not silently sent again.

## Core Use Case: Send a Plain-Text Message

- **Goal:** send a final text to a configured Telegram recipient.
- **Primary role:** authorized agent.
- **Supporting roles:** Principal, trusted DCR side, Telegram DCR Tool, Telegram.
- **Preconditions:** the Principal's account is available on the trusted side; the capability is granted; the recipient resolves unambiguously; the final text and request identity are known.
- **Expected outcome:** a structured success result identifies the request and external message, or a structured failure explains that execution did not complete.
- **Product boundaries:** the tool does not interpret natural language, substitute recipients, expose credentials, or grant authority.

The conceptual capability is `telegram.sendMessage(recipient, text, requestId)`. Its exact public transport and schema are not fixed by this product document.

## Lifecycle Model

1. The Principal configures the trusted account and grants.
2. The authorized agent chooses a permitted action.
3. A normalized request reaches the trusted tool boundary.
4. The tool validates, resolves, and executes the Telegram action.
5. The tool returns an outcome that supports safe attribution and retry handling.

## Outcome Principles

- A useful result is explicit success or failure, not an inferred or guessed send.
- A successful external message is a durable external outcome and must be attributable to its request identity.
- Ambiguous recipients and missing final content stop before the external side effect.
- Credentials and session material are never a product outcome visible to the agent.

## Use Case Invariants

- The tool executes a requested capability but does not decide the user's intent.
- The first MVP remains limited to one personal account, known recipients, and plain-text messages.
- Reading history, incoming processing, autonomous replies, broad discovery, media, editing, deletion, and multi-Principal operation remain out of scope.
