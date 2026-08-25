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
Its public DI facade can be called directly by a trusted host or tests; that is a package fact, not proof that an untrusted Client has passed Runtime authorization.
A consuming Runtime must put external capability requests behind its protected-resource authorization boundary.

The current `resourceConnection` invocation value is a non-secret Owner Resource Connection selector, such as the configured Telegram account or service connection used for execution.
It is not Client identity, an OAuth token, a Delegation, or a Telegram credential.

## Current operations

This executable slice implements seven operations for supported Resource Connection-specific mechanisms:

- `telegram.account.getMe`
- `telegram.contact.list` (TDLib user connections only)
- `telegram.chat.list` (TDLib user connections only)
- `telegram.chat.get` (TDLib user connections only)
- `telegram.chat.search` (TDLib user connections only)
- `telegram.chat.history` (TDLib user connections only)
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
`telegram.contact.list` has no input and uses the `telegram:contacts` Resource. It returns normalized contact user profiles from a TDLib user connection; Bot API connections report `TELEGRAM_CAPABILITY_UNSUPPORTED`.
Chat reads use TDLib user connections only: `telegram.chat.list` and `telegram.chat.search` use `telegram:chat:*`; `telegram.chat.get` and `telegram.chat.history` use `telegram:chat:<chatId>`. Their successful chat DTO is `{chatId, type, title}`, where `type` is `private`, `basicGroup`, `supergroup`, `channel`, or (when present) `secret`.
`telegram.chat.list` accepts optional `limit` (1–100, default 50), loads the TDLib main chat list, and returns its currently known ordered chats. `telegram.chat.search` requires a non-empty `query` and searches TDLib-known chats by title/display name; it does not perform a general public-directory search. `telegram.chat.history` accepts `chatId`, optional `beforeMessageId`, and optional `limit` (1–100, default 50). Messages are newest first; use returned `nextBeforeMessageId` as the next request's `beforeMessageId`. Each normalized history message has `chatId`, `messageId`, Unix-second `date`, and `contentType`; sender IDs and `text` are present only when TDLib provides them.
Canonical descriptor handlers return `{operation, status, result?, error?}`. A successful contact outcome has `result.totalCount` and `result.contacts`; every contact has a required stable `userId` and optional public profile fields.
For `telegram.message.send`, `telegram.chat.get`, and `telegram.chat.history`, Runtime may grant either the exact Resource `telegram:chat:<chatId>` or the one-segment Resource mask `telegram:chat:*`. The concrete `chatId` remains explicit operation input and is still validated by the Desk. Resource masks are Runtime-wide policy: each trailing `*` covers one non-empty child segment, so a run of N stars covers depths one through N after its literal prefix. The Desk never interprets a mask or decides authorization. `telegram.chat.list` and `telegram.chat.search` still declare the operation Resource `telegram:chat:*`.
Runtime may project an operation as an MCP tool, but an MCP tool list never authorizes it.
The Desk validates operation input, routes the selected Owner Resource Connection to TDLib or Bot API, and does not expose raw adapters or session material.
`execute(operation, input)` without invocation remains a transitional local-harness compatibility path.

### Chat examples

```js
const chats = await desk.execute('telegram.chat.list', {limit: 20}, invocation);
const found = await desk.execute('telegram.chat.search', {query: 'Project', limit: 10}, invocation);
const history = await desk.execute('telegram.chat.history', {
    chatId: found.result.chats[0].chatId,
    limit: 50,
}, invocation);
const next = history.result.nextBeforeMessageId
    ? await desk.execute('telegram.chat.history', {
        chatId: history.result.chatId,
        beforeMessageId: history.result.nextBeforeMessageId,
        limit: 50,
    }, invocation)
    : undefined;
```

## Trusted Telegram setup

The package uses DI-resolved `tdl@8.1.0` and `prebuilt-tdlib@0.1008066.0` on Ubuntu.
TDLib application credentials and persistent database/files directories are trusted-side configuration.
They never appear in Desk operation input/output or normal logs.

The package contributes an Owner-only setup page at `/desk/telegram/` when hosted by
`@flancer32/pde-runtime`. Runtime protects the page, its static assets, and the
same-origin setup API with the Owner Session; unsafe API methods require the
Owner CSRF token. Start authorization from that page, scan the server-rendered
QR image in Telegram, and submit a 2FA password only if TDLib requests it.

The Telegram QR link/token, Telegram application credentials, 2FA password,
login codes, authorization keys, reusable TDLib session state, Owner-session
data, and private storage paths are secrets. They stay on the trusted server
side and must never appear in browser JavaScript or markup, URLs, browser
storage, logs, audit records, JSON, SSE, fixtures, or documentation examples.
The Desk generates QR images on the server and never calls an external QR
generator. TDLib can refresh its QR link at any time; the Desk publishes a new
opaque revision immediately. No minimum QR lifetime is guaranteed until a
real Test DC/Production acceptance measurement proves one.

This setup authenticates the Telegram user session. It is not PDE Owner
authentication, OAuth Client authorization, token issuance, Delegation, or
delegated Capability execution.

Use separate Test DC and Production database/files directories configured on
the trusted host. Keep `.env` and all private state local and out of Git.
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
The Desk accepts explicit operation data only (stable IDs, bounded limits, search query, and plain send text). Contact listing returns stable user IDs and public profile fields only; chat and history reads return normalized DTOs rather than raw TDLib objects.
Clients and AI-visible integrations never receive these secrets merely because they invoke a PDE Capability.

## License

Apache-2.0.
