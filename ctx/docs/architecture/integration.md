# Architecture Integration

- Path: `ctx/docs/architecture/integration.md`
- Changed: `20260817`

## External Integrations

- **Telegram** — the external system whose personal user account, peer resolution, and message side effects the tool will operate.
- **DCR Runtime** — a future trusted orchestrator that may authenticate callers, enforce grants, dispatch requests, and compose multiple DCR Tools. It is not currently available to this repository.
- **Alarisa or another authorized agent** — the requester of granted capabilities, not a credential-bearing integration peer.

No external integration client or protocol is currently implemented.

## Internal Contracts

The product requires an explicit normalized capability request and a structured execution outcome. The exact transport, schema, adapter interface, and error vocabulary remain open and must not be invented from the conceptual `telegram.sendMessage` notation.

The package currently exposes only its TeqFW namespace metadata; that metadata does not define a DCR Runtime contract.

## Boundary Rules

- Credentials and reusable Telegram session secrets stay inside the trusted execution boundary.
- Natural-language intent stays outside the Telegram-specific execution component.
- New external integrations require product and architecture documentation before implementation.
- A future DCR adapter must not broaden the Telegram product scope or make temporary standalone scaffolding authoritative.
