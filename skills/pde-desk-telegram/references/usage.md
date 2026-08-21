# Consumer Usage

## Trusted Host Integration

Install `@flancer32/pde-desk-telegram` as a production dependency of a Node.js TeqFW host.
Let package/namespace discovery read `teqfw.fw.di.namespaces` metadata.
Do not create a parallel namespace mapping, import package `src/**` directly, or construct an adapter outside DI.

```js
const desk = await container.get('Pde_Desk_Telegram_Api_Desk$');
const operations = desk.operations();
const descriptor = operations.find((item) => item.operationId === 'telegram.message.send');
const outcome = await descriptor.handler({
    chatId: '-1001234567890',
    text: 'Plain text',
}, {resourceConnection: 'opaque-test-fixture'});
```

`operations()` is the current machine-readable declaration of Desk operations.
Each descriptor has `operationId`, `inputSchema`, `outputSchema`, and a handler.
Current `resourceConnection` is supplied through Desk Invocation, never operation input, and denotes an Owner Resource Connection—not Client identity, OAuth token, Delegation, or credential.
The old `execute(operation, input)` form is transitional local-harness compatibility.

At the documented package version, `telegram.account.getMe` takes no input and `telegram.message.send` requires exactly `chatId` and non-empty plain `text`.
Verify those facts in the installed version before coupling a host to them.

## PDE Access Rule

A host exposing Desk operations to external Clients must validate the access token, establish trusted Client context, and obtain current Runtime Delegation approval before Desk invocation.
This package does not perform that check.
MCP tool discovery, possession of a Client credential, and `resourceConnection` never independently authorize a Telegram action.

Never pass Telegram credentials, login details, TDLib session paths, raw TDLib requests, or secrets as Desk operation data.

## Trusted Configuration and Session Setup

The package reads `PDE_DESK_TELEGRAM` cfg namespace.
Current keys include `API_ID`, `API_HASH`, `TDJSON_PATH`, `DATABASE_DIRECTORY`, `FILES_DIRECTORY`, `USE_TEST_DC`, `SEND_TIMEOUT_MS`, `TEST_BOT_TOKEN`, `TEST_CHAT_ID`, and `PRODUCTION_ACCEPTANCE`.
Supply configuration through host cfg lifecycle; do not use direct `process.env` reads.

Keep credentials and persistent TDLib session data local.
Change Test DC versus Production values and database/files directories together; never reuse one environment's state for the other.

For local Telegram session setup, invoke:

```sh
npm exec -- teq pde:desk:telegram:authorize
```

This command may collect phone, login-code, and 2FA values through TDLib local interaction.
It is Telegram authentication for an Owner Resource connection, not PDE Owner authentication, Owner Session establishment, or OAuth Client authentication.

## Verification

Run deterministic checks first: `npm test`, `npm run test:plugin`, `npm run typecheck`, `npm exec -- teq help`, and host DI integration checks.
The CLI help check must not select interactive authorization.

Run Test DC integration only with dedicated Test DC credentials/state.
Run Bot API acceptance explicitly with both test Bot API variables; it calls `getMe` and sends exactly one timestamped message to configured test chat.
Run Production acceptance only after explicit opt-in and only where its side effect is authorized.
A skipped real-Telegram test is not successful Telegram verification.
