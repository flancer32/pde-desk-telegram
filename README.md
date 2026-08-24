# Personal Digital Embassy — Telegram Desk

`@flancer32/pde-desk-telegram` is a TeqFW **Telegram Desk** for Personal Digital Embassy.
A Desk represents a category of the Owner's Telegram Resources and can expose several related Capabilities.
It is not an MCP tool, AI assistant, PDE Runtime, OAuth Authorization Server, or global authorization service.

## PDE boundary

PDE Runtime authenticates the Owner for an Owner Session and handles the delegated-access boundary.
For each protected request, Runtime validates the access token, establishes trusted Client/security context, evaluates the current Owner-controlled Delegation, and invokes a Desk only on allow.
An access token is not a Delegation; a current Delegation can change or be revoked independently of token lifetime.

Trusted Client identity is established by Runtime from a validated access token; Runtime is not limited to one local Client-registration workflow.
This package currently does not implement Owner authentication/Session, Client identity, OAuth, token validation, Delegation/revocation, audit, or central PDE authorization.
Its public DI facade can be called directly by a trusted host, local setup command, or tests; that is a package fact, not proof that an untrusted Client has passed Runtime authorization.
A consuming Runtime must put external capability requests behind its protected-resource authorization boundary.

The current `resourceConnection` invocation value is a non-secret Owner Resource Connection selector, such as the configured Telegram account or service connection used for execution.
It is not Client identity, an OAuth token, a Delegation, or a Telegram credential.

## Current operations

This executable slice implements the same two operations for supported Resource Connection-specific mechanisms:

- `telegram.account.getMe`
- `telegram.message.send`

The package is a milestone toward broader Telegram Resource representation, not a permanent limit on Telegram Capabilities.

## TeqFW integration

The plugin publishes DI namespace `Pde_Desk_Telegram_`.
A trusted TeqFW host can resolve `Pde_Desk_Telegram_Api_Desk$`:

```js
const desk = await container.get('Pde_Desk_Telegram_Api_Desk$');
const operations = desk.operations();
// `authorization` below is created by Runtime only after it validates the
// access token and current Owner Delegation. It is never client input.
const outcome = await desk.execute('telegram.message.send', {
    chatId: '-1001234567890',
    text: 'plain text',
}, {
    resourceConnection: 'opaque-test-fixture',
    authorization: {
        clientId: 'https://trusted-client.example/metadata.json',
        capabilityId: 'telegram.message.send',
        resource: 'telegram:chat:-1001234567890',
        delegationId: 'runtime-decision-id',
    },
});
```

Each descriptor declares a Desk operation plus the Capability/Resource it needs, not permission to use it.
Runtime may project an operation as an MCP tool, but an MCP tool list never authorizes it.
The Desk validates operation input, routes the selected Owner Resource Connection to TDLib or Bot API, and does not expose raw adapters or session material.
`execute(operation, input)` without invocation remains a transitional local-harness compatibility path.

## Trusted Telegram setup

The package uses DI-resolved `tdl@8.1.0` and `prebuilt-tdlib@0.1008066.0` on Ubuntu.
TDLib application credentials and persistent database/files directories are trusted-side configuration.
They never appear in Desk operation input/output or normal logs.

```sh
npm install
cp .env.example .env
npm exec -- teq pde:desk:telegram:authorize
```

`pde:desk:telegram:authorize` establishes a Telegram session with TDLib for an Owner Resource Connection.
The command first offers QR login (the default) and keeps phone-number login as a fallback.
For QR login it prints the temporary `tg://login?token=...` link directly in the interactive terminal,
then waits for confirmation in Telegram and requests a 2FA password locally when required.
The application does not generate a QR image. Convert the link locally, for example:

```sh
qrencode -t ANSIUTF8 'tg://login?token=...'
```

Never send this link to an external QR generator or another service: it is a temporary authentication secret.
This is authentication to Telegram, not PDE Owner authentication, an Owner Session, or OAuth Client authentication.

Use separate Test DC and Production database/files directories.
Keep `.env` and all `var/` state local and out of Git.
`PDE_DESK_TELEGRAM__TEST_BOT_TOKEN`, test chat IDs, and TDLib state are secrets/configuration, never Client identities or operation inputs.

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
Desk tests prove its Resource-specific contract only.
Runtime integration tests cover Owner authentication/Session, OAuth, token validation, Delegation, revocation, and central authorization.

## Security boundary

Telegram application credentials, login codes, 2FA passwords, authorization keys, and reusable TDLib session state remain inside the trusted Desk/host side.
The TDLib persistent database contains reusable Telegram session material and must be stored only on a trusted host.
The Desk accepts explicit operation data only (`chatId` and plain `text` for sending).
Clients and AI-visible integrations never receive these secrets merely because they invoke a PDE Capability.

## License

Apache-2.0.
