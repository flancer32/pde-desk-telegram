# Consumer Usage

## Trusted Host Integration

Install `@flancer32/pde-desk-telegram` as a production dependency of a Node.js TeqFW host.
Let package/namespace discovery read the package's `teqfw.fw.di.namespaces` metadata.
Do not create a parallel namespace mapping, import package `src/**` directly, or construct an adapter outside DI.

```js
const desk = await container.get('Pde_Desk_Telegram_Api_Desk$');
const operations = desk.operations();
const descriptor = operations.find((item) => item.operationId === 'telegram.message.send');
const outcome = await descriptor.handler({
    chatId: '-1001234567890',
    text: 'Plain text',
}, {externalIdentity: 'opaque-test-fixture'});
```

`operations()` is the current machine-readable declaration of Desk operations.
Each descriptor has `operationId`, `inputSchema`, `outputSchema`, and a handler.
The current `External Identity` is supplied through Desk Invocation, never operation input, and denotes an Owner resource connection—not an Actor/Client identity or a Grant.
The old `execute(operation, input)` form is transitional local-harness compatibility.

At the documented package version, `telegram.account.getMe` takes no input and `telegram.message.send` requires exactly `chatId` and non-empty plain `text`.
Verify those facts in the installed version before coupling a host to them.

## PDE Access Rule

A host that exposes Desk operations to external Clients must first establish the Actor/Client authentication context and obtain central Runtime Grant/Policy approval.
This package does not perform that check.
MCP tool discovery, possession of a Client credential, and the presence of `externalIdentity` do not themselves authorize a Telegram action.

Never pass Telegram credentials, login details, TDLib session paths, raw TDLib requests, or secrets as Desk operation data.

## Trusted Configuration and Session Setup

The package reads the `PDE_DESK_TELEGRAM` cfg namespace.
Current keys include `API_ID`, `API_HASH`, `TDJSON_PATH`, `DATABASE_DIRECTORY`, `FILES_DIRECTORY`, `USE_TEST_DC`, `SEND_TIMEOUT_MS`, `TEST_BOT_TOKEN`, `TEST_CHAT_ID`, and `PRODUCTION_ACCEPTANCE`.
Supply configuration through the host cfg lifecycle; do not drive the package by direct `process.env` reads.

Keep credentials and persistent TDLib session data local.
Change Test DC versus Production values and database/files directories together; never reuse one environment's state for the other.

For a local Telegram session, invoke:

```sh
npm exec -- teq pde:desk:telegram:authorize
```

This command may collect phone, login-code, and 2FA values through TDLib local interaction.
It is not PDE Owner authentication, an OAuth flow, or external Actor/Client authentication.

## Verification

Run deterministic checks first: `npm test`, `npm run test:plugin`, `npm run typecheck`, `npm exec -- teq help`, and host DI integration checks.
The CLI help check must not select interactive authorization.

Run Test DC integration only with dedicated Test DC credentials and state.
Run Bot API acceptance explicitly with both test Bot API variables; it calls `getMe` and sends exactly one timestamped message to the configured test chat.
Run Production acceptance only after explicit opt-in and only where its side effect is authorized.
A skipped real-Telegram test is not successful Telegram verification.
