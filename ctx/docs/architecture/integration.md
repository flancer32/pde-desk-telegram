# Architecture Integration

- Path: `ctx/docs/architecture/integration.md`
- Changed: `20260817`

## External Integrations

- **Telegram** — the external system whose personal user account, peer resolution, and message side effects the tool will operate.
- **DCR Center** — a future trusted component that reads Tool operation declarations, evaluates Principal-defined authority, authorizes or rejects requests, and dispatches authorized requests. It is not currently available to this repository.
- **Alarisa or another authorized agent** — the requester of granted capabilities, not a credential-bearing integration peer.

No external integration client or protocol is currently implemented.

## Accepted Telegram Integration Direction

The product's normative capability source is the Telegram User API / MTProto API available to the Principal's personal account. It must never be modeled around the Telegram Bot API.

TDLib is the primary client implementation. The Node.js package uses a locally usable Ubuntu TDLib native runtime through TDLib's JSON/native interface. TDLib supplies a maintained client implementation and authorization/session lifecycle; it does not define the product's capability surface or DCR authority model.

Direct MTProto implementation is not required for this iteration. It remains a future escape hatch only if a required personal-account capability cannot reasonably be exposed through TDLib.

## Internal Contracts

The package owns a programmatic tool boundary that can later be mounted into the DCR Center without rewriting Telegram execution. `operations()` is the authoritative machine-readable declaration of the Tool's Implemented Capability Surface; conceptually the boundary provides:

```text
operations() → describe implemented operations
execute(operation, input) → execute one operation and return its machine-readable outcome
```

These are responsibility names, not frozen JavaScript signatures or a public DCR transport.

The first operation descriptions are:

- `telegram.account.getMe` — no ordinary operation input; return a normalized identity for the currently authorized Principal account.
- `telegram.message.send` — require an explicit stable `chatId` and non-empty final plain-text `text`; return `success` only after TDLib reports the correlated terminal send-success update, including the final Telegram message identity where available.

Every descriptor must state a stable operation identifier, its implemented status, its expected input contract, and its result/error contract so the DCR Center can make authorization decisions without receiving TDLib internals.

The capability layer rejects undeclared operations and invalid input before calling TDLib. For a send, its TDLib request is `sendMessage` with the requested chat and an `inputMessageText`/`formattedText` plain-text payload. The immediate TDLib response may be a temporary sending message: the adapter correlates it by chat and previous temporary message identifier. `updateMessageSendSucceeded` is normal terminal success; `updateMessageSendFailed` or a correlated deletion/loss of the pending outgoing message is terminal failure. TDLib may remove a failed outgoing message through that deletion path. No recognizable correlated terminal evidence before timeout is `uncertain`. Unit tests assert this translation and correlation at the fake TDLib boundary.

The package currently exposes only its TeqFW namespace metadata; that metadata does not define a DCR Runtime contract.

## Adapter Selection And Reproducibility

The implementation may choose the minimal maintained Node.js/native integration suitable for TDLib JSON access on Ubuntu. It must remain isolated behind the TDLib adapter and must not affect the public Tool operation contract; implementing a custom native bridge is not required unless no suitable integration exists.
- Callers can reach TDLib only through declared Tool operations; the TDLib adapter is not a caller-visible operation surface.

The package must record or pin enough Node.js bridge, TDLib native runtime, and TDLib API-version information to reproduce development and real integration testing.

## Boundary Rules

- Credentials and reusable Telegram session secrets stay inside the trusted execution boundary.
- Natural-language intent stays outside the Telegram-specific execution component.
- New external integrations require product and architecture documentation before implementation.
- A future DCR adapter must not broaden the Telegram product scope or make temporary standalone scaffolding authoritative.
