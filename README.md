# Personal Digital Embassy — Telegram Desk

## Next-iteration status

Repository identity remains `pde-desk-telegram`. This package retains its working previous-iteration Desk API; it is not yet conformant to the undefined `pde-sdk-desk` Adapter API. The canonical namespace `Pde_Desk_Telegram_` is retained. Read [product boundary](ctx/docs/product/next-iteration.md) and [migration obligations](ctx/docs/architecture/migration/overview.md) before adopting or extending the new family. Existing integration instructions below describe the retained implementation.


`@flancer32/pde-desk-telegram` is a TeqFW **Telegram Desk** for Personal Digital Embassy.
A Desk represents a coherent Telegram integration and exposes related Operations and Person-configurable Capabilities.
It is not an MCP tool, AI assistant, PDE Runtime, OAuth Authorization Server, or global authorization service.

## PDE boundary

PDE Runtime authenticates the represented Person for a Person Session and handles the delegated-access boundary.
For each protected request, Runtime validates the access token, establishes trusted Client context, selects one authority layer, requires this Desk's authorization decision, and invokes an Operation only on allow.
An access token is not a Delegation; a current Delegation can change or be revoked independently of token lifetime.

Trusted Client identity is established by Runtime from a validated access token; Runtime is not limited to one local Client-registration workflow.
This package currently does not implement Person authentication/Session, Client identity, OAuth, token validation, Delegation/revocation storage, audit, or Runtime enforcement.
Its public DI facade can be called directly by a trusted host or tests; that is a package fact, not proof that an untrusted Client has passed Runtime authorization.
A consuming Runtime must validate Client access and enforce this Desk's
authorization decision before invoking an Operation.

Telegram account selection is private Desk configuration. It is not Client identity, an OAuth token, a Delegation, or a Telegram credential, and Runtime never receives it.

## Current operations

This executable slice implements nine Operations:

- `telegram.account.getMe`
- `telegram.contact.list` (TDLib user connections only)
- `telegram.chat.list` (TDLib user connections only)
- `telegram.chat.get` (TDLib user connections only)
- `telegram.chat.search` (TDLib user connections only)
- `telegram.chat.history` (TDLib user connections only)
- `telegram.message.get` (TDLib user connections only)
- `telegram.message.reactions` (explicit TDLib user-only batch refinement)
- `telegram.message.send`

The package is a milestone toward broader Telegram integration, not a permanent limit on Telegram Capabilities.

## TeqFW integration

The plugin publishes DI namespace `Pde_Desk_Telegram_`.
A trusted TeqFW host can resolve `Pde_Desk_Telegram_Api_Desk$`:

```js
const desk = await container.get('Pde_Desk_Telegram_Api_Desk$');
const contribution = desk.contribution();
// Runtime registers `contribution`, invokes its authorize callback with one
// selected authority layer, and calls an Operation handler with input only after allow.
```

The Desk declares Operations plus Capabilities such as `telegram.messages.send`. The Person configures a send Permission with allowed chat IDs; `authorize` compares the requested `input.chatId` with that private Permission data.
`telegram.contact.list` has no input. It returns normalized contact user profiles from a TDLib user connection; Bot API connections report `TELEGRAM_CAPABILITY_UNSUPPORTED`.
Chat and message reads use TDLib user connections only: `telegram.chat.list` and `telegram.chat.search` use `telegram:chat:*`; `telegram.chat.get`, `telegram.chat.history`, and `telegram.message.get` use `telegram:chat:<chatId>`. Their successful chat DTO is `{chatId, type, title}`, where `type` is `private`, `basicGroup`, `supergroup`, `channel`, or (when present) `secret`.
`telegram.chat.list` accepts optional `limit` (1–100, default 50), loads the TDLib main chat list, and returns its currently known ordered chats. `telegram.chat.search` requires a non-empty `query` and searches TDLib-known chats by title/display name; it does not perform a general public-directory search. `telegram.chat.history` accepts `chatId`, optional `beforeMessageId`, and optional `limit` (1–100, default 50). Messages are newest first; use returned `nextBeforeMessageId` as the next request's `beforeMessageId`. Each normalized history message has `chatId`, `messageId`, Unix-second `date`, and `contentType`; sender IDs and `text` are present only when TDLib provides them. A replying message may additionally include `replyTo` with the replied message's `chatId` and `messageId`, plus the exact selected `quote` when Telegram provides one. History does not include the full parent text; request it explicitly with `telegram.message.get` when needed. `telegram.message.get` accepts `chatId` and `messageId` and returns one normalized message, including its text or media caption when available, without downloading binary media.
A history call collects messages across short TDLib batches until `limit` is filled or TDLib returns an empty batch. `beforeMessageId` is exclusive; pages do not repeat the anchor. A short non-empty TDLib batch alone does not end the read. A non-advancing or malformed response fails the read rather than returning partial success. `nextBeforeMessageId` remains the oldest returned ID on non-empty pages, even when exhaustion was reached; it does not guarantee another non-empty page.
History and individual message reads return no reaction fields, even when TDLib supplies cached aggregates. Reaction presence must not be inferred from message reads: cached metadata can be absent while server reactions exist.
`telegram.message.reactions` explicitly reads 1–100 selected `messageIds` in one `chatId` under the separate `telegram.reactions.read` Capability. By default it returns non-paid totals; `includeBreakdown: true` collects complete emoji/custom emoji aggregates. Each item always includes `totalCount`: a successful non-negative count or **-1 on failure**, together with `status: failed` and a safe `error`. Zero means a successfully confirmed empty list. Failed items contain no breakdown and must be excluded from ranking and sums.
For a full-period ranking, request reactions for every message in the period and disclose unresolved failures. Select the first five positive successful totals plus the entire group tied at the fifth-message cutoff. Requesting all IDs does not by itself establish complete coverage: list reads can fail, paid reactions are excluded (`paidReactionsIncluded: false`), and observations are not atomic.
This is a breaking output-contract change; see [migration notes](skills/pde-desk-telegram/references/reactions-migration.md) and [consumer usage](skills/pde-desk-telegram/references/usage.md#explicit-reaction-refinement).

To send a URL without a preview, pass `disableLinkPreview: true` to `telegram.message.send`:

```js
await desk.invoke('telegram.message.send', {
    chatId: '-1002446873068',
    text: 'https://example.com',
    disableLinkPreview: true,
});
```

The flag is an optional boolean supported by both TDLib and Bot API. `false` or omission preserves existing behavior. It can accompany either `parseMode` or `entities`; invalid types are rejected. See [consumer usage](skills/pde-desk-telegram/references/usage.md#sending-urls-without-previews) for the public handler and MCP schema details.

Canonical descriptor handlers return `{operation, status, result?, error?}`. A successful contact outcome has `result.totalCount` and `result.contacts`; every contact has a required stable `userId` and optional public profile fields.
For `telegram.message.send`, the concrete `chatId` remains explicit Operation input and is validated and authorized by the Desk. Message text can stay plain or use Telegram `parseMode` (`Markdown`, `MarkdownV2`, or `HTML`) or a `entities` array; the two formatting methods cannot be combined. Entity `offset` and `length` count UTF-16 code units, as required by TDLib. Supported entities include bold, italic, underline, strikethrough, spoiler, block quotes, code/preformatted text, text links, user mentions, and custom emoji. The Desk validates entity types, parameters, text ranges, and Unicode boundaries before dispatch.
Runtime may project an operation as an MCP tool, but an MCP tool list never authorizes it.
The Desk validates operation input, authorizes it from the selected authority layer,
uses its private TDLib or Bot API configuration, and does not expose raw
adapters or session material. Rich formatting is part of the authorized send
input and cannot change the selected chat or the Person-configured chat scope.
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
const parent = history.result.messages[0]?.replyTo?.messageId
    ? await desk.execute('telegram.message.get', {
        chatId: history.result.messages[0].replyTo.chatId ?? history.result.chatId,
        messageId: history.result.messages[0].replyTo.messageId,
    }, invocation)
    : undefined;

const text = 'Daily digest\nThe body hidden by Telegram\n#daily_digest';
const spoilerStart = text.indexOf('The body');
const spoilerEnd = text.indexOf('\n#daily_digest');
const digest = await desk.execute('telegram.message.send', {
    chatId: found.result.chats[0].chatId,
    text,
    entities: [{type: 'spoiler', offset: spoilerStart, length: spoilerEnd - spoilerStart}],
}, invocation);
```

Keep the visible title and hashtag outside the spoiler range. Offsets and
lengths use UTF-16 code units, the same unit as JavaScript string `length` and
`slice`. `parseMode` accepts Telegram's `Markdown`, `MarkdownV2`, or `HTML`
parser modes when markup input is more convenient. With `entities`, provide
plain text and explicit `{type, offset, length, ...}` ranges.

## Trusted Telegram setup

The package uses DI-resolved `tdl@8.1.0` and `prebuilt-tdlib@0.1008066.0` on Ubuntu.
TDLib application credentials and persistent database/files directories are trusted-side configuration.
They never appear in Desk operation input/output or normal logs.

The package contributes a Person-protected setup page at `/desk/telegram/` when hosted by
`@flancer32/pde-runtime`. Runtime protects the page, its static assets, and the
same-origin setup API with the Person Session; unsafe API methods require the
Person CSRF token. Start authorization from that page, scan the server-rendered
QR image in Telegram, and submit a 2FA password only if TDLib requests it.

The setup handlers run after Runtime's `Pde_Runtime_Web_Handler_DeskGuard` and
consume only the opaque `context.data.ownerSessionKey` for Principal setup
requests. They do not resolve Runtime sessions or implement CSRF themselves.
Delegation editor resources use Runtime's separate registered-editor boundary;
the generic Principal or Delegate configuration endpoints complete the
one-shot configuration session.

The Telegram QR link/token, Telegram application credentials, 2FA password,
login codes, authorization keys, reusable TDLib session state, Owner-session
data, and private storage paths are secrets. They stay on the trusted server
side and must never appear in browser JavaScript or markup, URLs, browser
storage, logs, audit records, JSON, SSE, fixtures, or documentation examples.
The Desk generates QR images on the server and never calls an external QR
generator. TDLib can refresh its QR link at any time; the Desk publishes a new
opaque revision immediately. No minimum QR lifetime is guaranteed until a
real Test DC/Production acceptance measurement proves one.

This setup authenticates the Telegram user session. It is not PDE Person
authentication, OAuth Client authorization, token issuance, Delegation, or
delegated Capability execution.

Use separate Test DC and Production database/files directories configured on
the trusted host. Keep `.env` and all private state local and out of Git.
`PDE_DESK_TELEGRAM__TEST_BOT_TOKEN`, test chat IDs, and TDLib state are secrets/configuration, never Client identities or operation inputs.

Install the standalone validator/context CLI versions pinned in [verification setup](ctx/docs/code/testing.md) before running checks. `npm ci` installs this package's runtime and test/type dependencies.

## Verification

| Command | Scope | External side effects |
| --- | --- | --- |
| `npm test` | deterministic unit, component, plugin/DI and artifact tests with fake TDLib | none |
| `npm run test:plugin` | TeqFW namespace registry and DI resolution | none |
| `npm run test:integration` | real TDLib and Telegram Test DC, when configured | Test DC message |
| `npm run test:acceptance` | explicit Bot API and Production host → plugin → Desk smoke tests | configured test message |
| `npm run typecheck` | JavaScript/JSDoc checks | none |
| `npm run check:esm` | TeqFW ESM structure | none |

Skipped real Telegram tests are not successful Telegram verification.
Desk tests prove its Telegram-specific contract only.
Runtime integration tests cover Person authentication/session, OAuth, token
validation, Delegation, revocation, and Desk-decision enforcement.

## Security boundary

Telegram application credentials, login codes, 2FA passwords, authorization keys, and reusable TDLib session state remain inside the trusted Desk/host side.
The TDLib persistent database contains reusable Telegram session material and must be stored only on a trusted host.
The Desk accepts explicit operation data only (stable IDs, bounded limits, search query, message text, and supported formatting ranges). Contact listing returns stable user IDs and public profile fields only; chat and history reads return normalized DTOs rather than raw TDLib objects. History reply metadata is intentionally bounded to parent identifiers and an exact Telegram quote; full parent text/captions are returned only by the explicit message-read operation.
Clients and AI-visible integrations never receive these secrets merely because they invoke a PDE Capability.

## License

Apache-2.0.

The required package-root `npm run check:esm` currently fails on retained type maps; see [validator issue #46](https://github.com/flancer32/skill-teqfw-esm-validator/issues/46). Adapter APIs remain unchanged. Source-only ESM, type, topology, context and deterministic test results are reported separately.
