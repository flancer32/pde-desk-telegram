# Personal Digital Embassy — Telegram Desk

`@flancer32/pde-desk-telegram` is a TeqFW **Telegram Desk** for Personal Digital Embassy.
A Desk represents a class of the Owner's digital resources and can expose several related operations.
It is not an MCP tool, an AI assistant, a PDE Runtime, or a global authorization service.

## PDE Boundary

In the target PDE architecture, Runtime centrally authenticates the Owner for administration, authenticates external Actors/Clients, applies OAuth-style external access where appropriate, and evaluates Owner-controlled Grants/Policy before a Desk executes.
The Desk must not create an alternative client-facing execution or authorization path.

This package currently does not implement Owner authentication, external Actor/Client authentication, OAuth, Grants, revocation, audit, or central PDE authorization.
Its public DI facade can be called directly by a trusted host, local setup command, or tests; that is a package fact, not proof that an untrusted Client has passed PDE policy.
A consuming Runtime must place client-facing capability requests behind its central authorization boundary.

The current `externalIdentity` invocation value is a non-secret Owner resource-connection selector, such as which configured Telegram identity is used for execution.
It is not a PDE Actor, Client, Grant, OAuth identity, or Telegram credential.

## Current Operations

This executable slice implements the same two operations for supported identity-specific mechanisms:

- `telegram.account.getMe`
- `telegram.message.send`

The package is a milestone toward broader Telegram resource representation, not a permanent limit on Telegram capabilities.

## TeqFW Integration

The plugin publishes DI namespace `Pde_Desk_Telegram_`.
A trusted TeqFW host can resolve `Pde_Desk_Telegram_Api_Desk$`:

```js
const desk = await container.get('Pde_Desk_Telegram_Api_Desk$');
const operations = desk.operations();
const outcome = await desk.execute('telegram.message.send', {
    chatId: '-1001234567890',
    text: 'plain text',
}, {externalIdentity: 'opaque-test-fixture'});
```

Each descriptor is a Desk operation declaration, not a Grant.
The Runtime may project an operation as an MCP tool, but an MCP tool list does not authorize it.
The Desk validates its operation input, routes the selected Owner resource connection to TDLib or Bot API, and does not expose raw adapters or session material.
`execute(operation, input)` without invocation remains a transitional local-harness compatibility path.

## Trusted Telegram Setup

The package uses DI-resolved `tdl@8.1.0` and `prebuilt-tdlib@0.1008066.0` on Ubuntu.
TDLib application credentials and persistent database/files directories are trusted-side configuration.
They never appear in Desk operation input/output or normal logs.

```sh
npm install
cp .env.example .env
npm exec -- teq pde:desk:telegram:authorize
```

`pde:desk:telegram:authorize` is a trusted local command for establishing a Telegram session with TDLib.
It may request a phone number, Telegram login code, and 2FA password locally.
This is authentication to Telegram for an Owner resource connection; it is not PDE Owner authentication and does not authenticate an external PDE Actor or Client.

Use separate Test DC and Production database/files directories.
Keep `.env` and all `var/` state local and out of Git.
`PDE_DESK_TELEGRAM__TEST_BOT_TOKEN`, test chat IDs, and TDLib state are secrets/configuration, never Actor identities or operation inputs.

## Verification

| Command | Scope | External side effects |
| --- | --- | --- |
| `npm test` | deterministic unit tests with fake TDLib | none |
| `npm run test:plugin` | TeqFW namespace registry and DI resolution | none |
| `npm run test:integration` | real TDLib and Telegram Test DC, when configured | Test DC message |
| `npm run test:acceptance` | explicit Bot API and Production host → plugin → Desk smoke tests | configured test message |
| `npm run typecheck` | JavaScript/JSDoc checks | none |
| `teqfw-esm-validator src` | TeqFW ESM structure | none |

Skipped real Telegram tests are not successful Telegram verification.
No current Desk test proves PDE Owner authentication, external authentication, OAuth, Grants, or central policy enforcement; those belong to the Runtime integration.

## Security Boundary

Telegram application credentials, login codes, 2FA passwords, authorization keys, and reusable TDLib session state remain inside the trusted Desk/host side.
The Desk accepts explicit operation data only (`chatId` and plain `text` for sending).
AI assistants and external Clients must never receive these secrets merely because they invoke a PDE capability.

## License

Apache-2.0.
