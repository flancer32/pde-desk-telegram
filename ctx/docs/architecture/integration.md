# Architecture Integration

- Path: `ctx/docs/architecture/integration.md`
- Changed: `20260817`

## External Integrations

- **Telegram** — the external system whose personal user account, peer resolution, and message side effects the tool will operate.
- **DCR Runtime** — a future trusted orchestrator that may authenticate callers, enforce grants, dispatch requests, and compose multiple DCR Tools. It is not currently available to this repository.
- **Alarisa or another authorized agent** — the requester of granted capabilities, not a credential-bearing integration peer.

No external integration client or protocol is currently implemented.

## Accepted Telegram Integration Direction

The product's normative capability source is the Telegram User API / MTProto API available to the Principal's personal account. It must never be modeled around the Telegram Bot API.

TDLib is the primary client implementation. The Node.js package uses a locally usable Ubuntu TDLib native runtime through TDLib's JSON/native interface. TDLib supplies a maintained client implementation and authorization/session lifecycle; it does not define the product's capability surface or DCR authority model.

Direct MTProto implementation is not required for this iteration. It remains a future escape hatch only if a required personal-account capability cannot reasonably be exposed through TDLib.

## Internal Contracts

The package owns a programmatic tool boundary that can later be mounted into a unified DCR interface without rewriting Telegram execution. Conceptually it provides:

```text
operations() → describe implemented operations
execute(operation, input) → execute one operation and return its machine-readable outcome
```

These are responsibility names, not frozen JavaScript signatures or a public DCR transport.

The first operation descriptions are:

- `telegram.account.getMe` — no ordinary operation input; return a normalized identity for the currently authorized Principal account.
- `telegram.message.send` — require an explicit stable `chatId` and non-empty final plain-text `text`; return the target chat and the resulting Telegram message identity when Telegram confirms it.

The capability layer rejects unsupported operations and invalid input before calling TDLib. For a send, its TDLib request is `sendMessage` with the requested chat and an `inputMessageText`/`formattedText` plain-text payload; unit tests assert that translation at the fake TDLib boundary. The adapter normalizes TDLib error updates and unavailable/not-ready client conditions so the capability layer does not expose TDLib internals as its public outcome contract.

The package currently exposes only its TeqFW namespace metadata; that metadata does not define a DCR Runtime contract.

## Boundary Rules

- Credentials and reusable Telegram session secrets stay inside the trusted execution boundary.
- Natural-language intent stays outside the Telegram-specific execution component.
- New external integrations require product and architecture documentation before implementation.
- A future DCR adapter must not broaden the Telegram product scope or make temporary standalone scaffolding authoritative.
