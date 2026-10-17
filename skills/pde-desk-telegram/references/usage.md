# Consumer Usage

## Trusted Host Integration

Install `@flancer32/pde-desk-telegram` as a production dependency of a Node.js TeqFW host.
Let package/namespace discovery read `teqfw.fw.di.namespaces` metadata.
Do not create a parallel namespace mapping, import package `src/**` directly, or construct an adapter outside DI.

```js
const desk = await container.get('Pde_Desk_Telegram_Api_Desk$');
const contribution = desk.contribution();
const descriptor = contribution.operations.find((item) => item.operationId === 'telegram.message.send');
const outcome = await descriptor.handler({chatId: '-1001234567890', text: 'Plain text'});
```

`operations()` is the current machine-readable declaration of Desk operations.
Each descriptor has `operationId`, `inputSchema`, `outputSchema`, and a handler.
Telegram connection selection is private Desk configuration, never operation input or a shared SDK invocation value. It is not Client identity, OAuth token, Delegation, or credential.
The old `execute(operation, input)` form is transitional local-harness compatibility.

At the documented package version, `telegram.account.getMe` and `telegram.contact.list` take no input, while `telegram.message.send` requires `chatId` and non-empty `text`; it also accepts either optional `parseMode` (`Markdown`, `MarkdownV2`, or `HTML`) or `entities`, but not both. Entity offsets and lengths are UTF-16 code units. Supported entity types are bold, italic, underline, strikethrough, spoiler, blockQuote, expandableBlockQuote, code, pre, preCode, textUrl, mentionName, and customEmoji.

```js
const text = 'Daily digest\nСкрытая часть дайджеста\n#daily_digest';
const spoilerStart = text.indexOf('Скрытая часть');
const spoilerEnd = text.indexOf('\n#daily_digest');
const descriptor = contribution.operations.find((item) => item.operationId === 'telegram.message.send');
const outcome = await descriptor.handler({
    chatId: '-1001234567890',
    text,
    entities: [{type: 'spoiler', offset: spoilerStart, length: spoilerEnd - spoilerStart}],
});
```

`telegram.chat.list` accepts optional bounded `limit`; `telegram.chat.get` requires `chatId`; `telegram.chat.search` requires non-empty `query` and optional bounded `limit`; `telegram.chat.history` requires `chatId` and accepts optional `beforeMessageId`/bounded `limit`. Canonical descriptor handlers return `{operation, status, result?, error?}`. Chat reads are TDLib user-only: list/search declare `telegram:chat:*`, whereas get/history declare concrete `telegram:chat:<chatId>`. For get/history and send, Runtime may authorize the exact Resource or `telegram:chat:*`; Resource masks are Runtime-wide and the Desk never evaluates them. A chat is `{chatId, type, title}`; history is newest-first normalized messages and an optional `nextBeforeMessageId` cursor. `telegram.contact.list` is supported only by TDLib user connections; its successful `result` has `totalCount` and `contacts`, and each contact has a required stable `userId` plus optional public profile fields.
Verify those facts in the installed version before coupling a host to them.

## Sending URLs Without Previews

Set optional boolean `disableLinkPreview: true` to send URLs without a Telegram link preview. `false` or omission preserves existing Telegram behavior; the flag does not force a preview to appear. It is independent of `parseMode` and `entities`, and does not change URL text or formatting. Other types, including strings, numbers, and `null`, are rejected with `INVALID_INPUT`.

```js
const send = desk.contribution().operations.find(item => item.operationId === 'telegram.message.send');
const outcome = await send.handler({
    chatId: '-1002446873068',
    text: 'https://example.com',
    disableLinkPreview: true,
});
```

The published operation input schema exposes `disableLinkPreview` as an optional boolean for PDE/MCP discovery. A Runtime that wraps operation arguments in `input` uses the same flag inside that existing wrapper. The Telegram service forwards it unchanged. For `true`, TDLib 1.8.66 receives `inputMessageText.link_preview_options = {_: 'linkPreviewOptions', is_disabled: true}`; Bot API `sendMessage` receives `link_preview_options = {is_disabled: true}`. For `false` or omission, neither adapter adds preview options, preserving its previous payload.

## History Pagination

A history call collects messages across short TDLib batches until `limit` is filled or TDLib returns an empty batch. `beforeMessageId` is exclusive; pages do not repeat the anchor. A short non-empty TDLib batch alone does not end the read. A non-advancing or malformed response fails the read rather than returning partial success. `nextBeforeMessageId` remains the oldest returned ID on non-empty pages, even when exhaustion was reached; it does not guarantee another non-empty page. Internal calls request only the remaining capacity, use TDLib 1.8.66 `offset: 0`, and allow network loading (`only_local: false`). Assembly needs at most `limit + 1` provider calls.

## Message Reactions

Both `telegram.chat.history` messages and the `telegram.message.get` result may contain the same optional `reactions` array:

```js
reactions: [
    {type: 'emoji', emoji: '👍', count: 7},
    {type: 'customEmoji', customEmojiId: '1234567890', count: 2},
    {type: 'paid', count: 15},
]
```

Each entry is a Telegram aggregate, not a list of people. `count` is a positive safe integer from TDLib `total_count` (paid reactions count additions, not distinct users). Custom emoji IDs are lossless non-zero integer strings. No reactor identities, chosen-state flags, paid-reactor details, raw TDLib fields, ranking, or sentiment are exposed. Raw reaction containers are redacted from TDLib diagnostics as well. When Telegram provides no reactions, the key is omitted. Malformed/unknown entries and zero counts are skipped without dropping the message; if no valid entries remain, the key is omitted. Saved Messages tags (`are_tags`) are excluded because they are not reactions. Counts describe the TDLib snapshot returned by the existing read, with no additional reactor-list requests or freshness guarantee.

The v1 dependency is `tdl@8.1.0` with `prebuilt-tdlib@0.1008066.0` (TDLib 1.8.66, commit `022d60202e446ad1287b9fb68e687c8a0760788b`). Its [versioned schema](https://github.com/tdlib/td/blob/022d60202e446ad1287b9fb68e687c8a0760788b/td/generate/scheme/td_api.tl) and matching `@prebuilt-tdlib/types` define `message.interaction_info.reactions.reactions` as `messageReaction` entries with `type` and `total_count`; the reaction kinds are `reactionTypeEmoji`, `reactionTypeCustomEmoji`, and `reactionTypePaid`. Manually selected TDLib libraries must provide that compatible structure. The portable SDK output schema declares the aggregate fields; kind-specific field requirements and integer bounds are enforced by the Desk service and expressed as a discriminated union in `types.d.ts`.

## Explicit Reaction Refinement

History and individual reads remain snapshots. To refine selected candidates,
call the separate operation through the authorized public Desk handler:

```js
const totals = await desk.invoke('telegram.message.reactions', {
    chatId: '-1004',
    messageIds: ['20', '19'],
    // includeBreakdown defaults to false.
});
// result: {chatId, paidReactionsIncluded: false, results: [
//   {messageId: '20', status: 'success', totalCount: 7},
//   {messageId: '19', status: 'failed', error: {code, message}},
// ]}
const details = await desk.invoke('telegram.message.reactions', {
    chatId: '-1004', messageIds: ['20'], includeBreakdown: true,
});
// Successful detail adds reactions: [{type: 'emoji', emoji: '💯', count: 7}].
```

The input requires 1–100 unique canonical positive string TDLib IDs in one chat.
Results preserve input order. The TDLib user connection and separate
`telegram.reactions.read` Permission (`{}`) are required. Runtime must authorize
that Capability before invocation; an existing history grant does not cover it.
Bot connections are unsupported. Public output contains no message text, reactor
identity, raw list data, or list cursor. No new client-facing TDLib gateway exists.

Each candidate is loaded with `getMessage` so TDLib knows it, then queried using
`getMessageAddedReactions` directly, regardless of missing cached metadata.
Totals-only mode requests `limit: 1` and reads the response's `total_count`, not
the number of entries in that first page. It needs one list query per candidate,
not a bulk Telegram RPC. At most four candidates execute concurrently per call.
Detail mode requests pages of at most 100, collects all pages (at most 100 per
message), and groups emoji/custom emoji by type. Repeated entries/cursors,
changing totals, incomplete/malformed pages, list errors and exceeding the bound
produce a failed outcome for that candidate, with no partial total or breakdown.
Successful candidates remain usable when another fails. Cross-page validation
cannot provide a transactional snapshot while users change reactions.

Paid reactions are unsupported by this list API and are explicitly excluded by
`paidReactionsIncluded: false`. Do not merge stale paid snapshot counts into a
claimed fresh total. Saved Messages tags are not reactions and yield failure.
A successful empty list yields `totalCount: 0` (and `reactions: []` in detail mode);
an unavailable/failed query yields no total. This read never invokes viewMessages,
openChat, login, sends or reaction mutations, and never relies on a subsequent
message-cache refresh. Server-side cache/session bookkeeping remains TDLib-owned.

For a daily digest with accepted incomplete candidate coverage:

1. Collect and deduplicate all messages in the previous 24 hours.
2. Select messages whose snapshot reactions contain a positive count; leave the
   archival history unchanged. Missing metadata does not prove no reactions.
3. Refine candidate IDs in batches with the default totals-only mode.
4. Rank successful totals with deterministic tie-breaking; record failures as
   unknown. No candidates means no observed candidates, not zero chat reactions.
5. Request detail mode for selected leaders if a type breakdown is needed; if
   totals changed between phases, update/re-evaluate that candidate ordering.

The result is the maximum among successfully refined candidates, not a verified
maximum over every message. Exhaustive coverage requires probing all messages or
a separate bulk server mechanism. No background polling or new storage is added.

## PDE Access Rule

A host exposing Desk operations to external Clients must validate the access token, establish trusted Client context, select one authority layer, call `contribution.authorize`, and enforce its result before handler invocation.
This package owns Capability/Permission semantics and performs that decision; Runtime owns enforcement.
MCP tool discovery and possession of a Client credential never independently authorize a Telegram action.

Never pass Telegram credentials, login details, TDLib session paths, raw TDLib requests, or secrets as Desk operation data.

## Trusted Configuration and Session Setup

The package reads `PDE_DESK_TELEGRAM` cfg namespace.
Current keys include `API_ID`, `API_HASH`, `TDJSON_PATH`, `TDLIB_DIRECTORY`, `USE_TEST_DC`, `SEND_TIMEOUT_MS`, `AUTHORIZATION_TTL_SECONDS`, `TEST_BOT_TOKEN`, `TEST_CHAT_ID`, and `PRODUCTION_ACCEPTANCE`.
Supply configuration through host cfg lifecycle; do not use direct `process.env` reads.

Keep credentials and persistent TDLib session data local.
Change Test DC versus Production values and database/files directories together; never reuse one environment's state for the other.

When hosted by Runtime, open `/desk/telegram/` as the Owner. The page starts
QR-only Telegram authorization, fetches server-generated QR images by opaque
revision, receives safe state through protected same-origin SSE, and submits a
2FA password only in TDLib `WaitPassword`. There is no interactive CLI command
and no phone/code/email/registration fallback.

The QR link/token, API credentials, 2FA password, login codes, Owner-session
data, reusable TDLib state, and private storage paths are secrets. They must
not appear in browser code/markup, URLs, storage, logs, audit records, JSON,
SSE, fixtures, or documentation examples. TDLib QR lifetime is not guaranteed
until measured by real acceptance tests.

## Verification

Run deterministic checks first: `npm test`, `npm run test:plugin`, `npm run typecheck`, and host DI integration checks.

Run Test DC integration only with dedicated Test DC credentials/state.
Run Bot API acceptance explicitly with both test Bot API variables; it calls `getMe` and sends exactly one timestamped message to configured test chat.
Run Production acceptance only after explicit opt-in and only where its side effect is authorized.
A skipped real-Telegram test is not successful Telegram verification.
