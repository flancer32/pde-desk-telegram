# Consumer Usage

## Host Integration

Install `@flancer32/alarisa-dcr-tool-telegram` as a production dependency of a
Node.js TeqFW host. Let the host's package/namespace discovery process read the
package's `teqfw.fw.di.namespaces` metadata. Do not create a parallel namespace
mapping, import package `src/**` modules directly, or construct the adapter
outside DI.

Resolve the public Tool token through DI:

```js
const tool = await container.get('Alarisa_Dcr_Tool_Telegram_Api_Tool$');
const operations = tool.operations();
const descriptor = operations.find((item) => item.operationId === 'telegram.message.send');
const outcome = await descriptor.handler({
    chatId: '-1001234567890',
    text: 'Plain text',
}, {externalIdentity: 'opaque-test-fixture'});
```

Treat `operations()` as the current shared-contract machine-readable capability declaration. Each descriptor has `operationId`, `inputSchema`, `outputSchema`, and a Tool handler. The External Identity is supplied through Tool Invocation, never operation input. The old `execute(operation, input)` form is transitional local-harness compatibility; canonical callers pass an invocation or use the descriptor handler.
At the documented package version, `telegram.account.getMe` takes no input and
`telegram.message.send` requires exactly `chatId` and non-empty plain `text`.
The implementation accepts a safe integer number or integer string for
`chatId`, then normalizes it to a string. Verify those facts in the installed
version before coupling a host to them.

Outcomes contain the requested `operation` and a `status`. A success contains
the operation-specific factual result. `unavailable`, `failed`, and, for sends,
`uncertain` include safe error data. Never retry automatically after an
`uncertain` send outcome: Telegram completion is unknown.

## Telegram Data Boundary

For DCR-wide authority, authorization, runtime/tool boundaries, and caller
models, apply `$alarisa-dcr-runtime`. This package-specific interface must not
receive Telegram credentials, login details, TDLib session paths, or raw TDLib
requests as Tool operation data.

Use explicit stable Telegram identifiers. Do not resolve a recipient from a
human name or guess a target. Do not treat the current two operations as the
permanent product boundary.

## Trusted Configuration and Session Setup

The package reads the `ALARISA_DCR_TOOL_TELEGRAM` cfg namespace. Its current
keys include `API_ID`, `API_HASH`, `TDJSON_PATH`, `DATABASE_DIRECTORY`,
`FILES_DIRECTORY`, `USE_TEST_DC`, `SEND_TIMEOUT_MS`, `TEST_BOT_TOKEN`,
`TEST_CHAT_ID`, and
`PRODUCTION_ACCEPTANCE`. Supply configuration through the host's cfg lifecycle;
the package must not be driven by direct `process.env` reads.

Keep credentials and persistent TDLib session data local. Change Test DC versus
Production values and the database/files directories together; never reuse one
environment's state for the other.

For a local session, invoke the metadata-declared finite command:

```sh
npm exec -- teq dcr:tool:telegram:authorize
```

The command id uses the colon-separated `dcr:tool:telegram` namespace by
project convention; TeqFW CLI treats the complete id as opaque. It may collect
phone, login-code, and 2FA values through TDLib's local interaction. Do not
pass those values as command arguments, configuration output, or agent-visible
data.

## Verification

Run deterministic checks first: `npm test`, `npm run test:plugin`,
`npm run typecheck`, `npm exec -- teq help`, and the host's DI integration
checks. The CLI help check must not select interactive authorization.

Run real Test DC integration only with dedicated Test DC credentials and state.
Run Bot API acceptance explicitly with both test Bot API variables; it calls
`getMe` and sends exactly one timestamped message to the configured test chat.
Run Production acceptance only after its explicit opt-in and only where its
side effect is authorized. A skipped real-Telegram test is not successful
Telegram verification.
