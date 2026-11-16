# Telegram Agent API: Design Proposal

- Path: `ctx/agent/proposals/telegram-agent-api.md`
- Changed: `20261116`

Status: **proposed for Person review**, 2026-11-16; not implemented or accepted context. Issue [#7](https://github.com/flancer32/pde-desk-telegram/issues/7). Resolver: `flancer32/pde-desk-telegram`. The [product](../../docs/product/overview.md) and [architecture](../../docs/architecture/overview.md) remain authoritative for the existing six Operations. This proposal changes neither the active contract nor grants.

## Purpose and boundaries

A Consumer can inspect attention-worthy dialogs, locate a person/group/channel, read context, search and communicate as the Person. It initiates each request: browser suspension and closure preclude guaranteed background availability, and PDE has no unsolicited Resource-to-Consumer invocation. Polling is on demand; an event-driven agent initiative requires separate design.

Desk Core authenticates Wire, enrollment, trust, replay and Operation Policy; the Telegram Resource applies additional local restrictions, never an independent grant. Telegram retains its own account and chat restrictions. Default Exposition remains `get_me`. No provider types, access hashes, sessions or SDK errors cross the Operation boundary.

## Proposed MVP Operations

Each Definition uses PDE JSON Schema 2020-12, rejects unknown fields and uses the codes shown (all match `^[a-z][a-z0-9_]*$`, max 32). The compact notation below is an actionable schema specification, not a claim that JSON Schema documents exist today. IDs and shapes are defined below. `?` means optional; input objects otherwise require every field shown. No implicit write is performed by a read. Limits are proposed defaults and maxima, subject to Person review and implementation validation.

| Code | Purpose, inputs | Success data; policy |
| --- | --- | --- |
| `get_me` | Read connected identity; `{}` | `{peer: Peer}`; identity only, still requires Core Operation grant. |
| `find_peers` | Locate peers by `query` (2–100 characters), `limit?` (default 10, max 20), `cursor?` | `{items: Peer[], nextCursor: string|null}`; read scope filters all results. Contact-only and public username search must be described separately in the Definition; no claim of exhaustive directory search. |
| `list_dialogs` | Recent dialogs; `limit?` (20, max 50), `cursor?`, `unreadOnly?` boolean | `{items: Dialog[], nextCursor}`; read scope filters metadata and last message. Unread-only may require bounded local filtering. |
| `list_messages` | Read recent history or thread; `peerId`, `limit?` (20, max 50), `cursor?`, `threadId?` | `{items: Message[], nextCursor}`; read scope for resolved peer. |
| `get_messages` | Retrieve specific messages in one peer; `peerId`, `messageIds` (1–20 distinct IDs) | `{items: Message[]}`; read scope. Missing or inaccessible IDs are omitted without identifying which are restricted. |
| `search_messages` | Search content; `query` (1–100 characters), `peerId?`, `limit?` (20, max 50), `cursor?` | `{items: Message[], nextCursor}`; read scope filters every hit, including cross-dialog search. Omitted peer means accessible dialogs only, not all Telegram. |
| `send_text` | Send/reply; `peerId`, `text` (1–4096 characters), `replyToMessageId?`, `threadId?` | `{message: Message}` on provider acknowledgment; write scope and action mode. Reply/topic must belong to target; no unsupported combination silently ignored. |
| `edit_message` | Edit own text; `peerId`, `messageId`, `text` (1–4096 characters) | `{message: Message}` on acknowledgment; write scope and action mode; Telegram determines editability. |
| `forward_messages` | Forward 1–10 messages; `sourcePeerId`, `messageIds`, `targetPeerId` | `{messages: Message[]}` on confirmed acknowledgment; read scope for source, write scope and action mode for target. Partial provider results must be described honestly; never repeat the batch automatically. |
| `mark_read` | Change read state; `peerId`, `throughMessageId` | `{peerId, throughMessageId}` on provider acknowledgment; write scope and action mode. It is an effect even though no message is sent. |

`get_chat` is not retained as a separate MVP Operation: `find_peers` and `list_dialogs` supply identity and metadata. A direct lookup by ID may be added to `find_peers` only after a concrete task proves necessary; do not silently interpret an ID as a free-text search. This is a breaking proposal, not permission to remove the current Operation.

For all reads, provider errors and flood limits are failures, not empty pages; policy-denied targets fail before content is returned. For all writes, invalid input, denial or refusal before dispatch can be `not-executed` with Desk evidence and `effects: none`. A confirmed provider rejection may be `execution-error` with only evidence actually known. After a dispatch with missing/ambiguous acknowledgment use `unknown-outcome`, including partial forwarding, timeouts, disconnects and malformed responses. A successful transport call alone is not acknowledgment. Never blindly resend; `invocationId` correlates and is not an idempotency key. Gate timeout does not cancel a dispatched call. Translate provider errors to meaningful secret-filtered evidence, including flood wait and write restriction when known; do not leak restricted peer existence.

## Models and pagination

JSON uses I-JSON values, RFC 3339 UTC timestamps, absent optional fields rather than fabricated values, and string IDs. `Peer` has `{id, kind: "user"|"group"|"channel", displayName, username?}`. `Dialog` has `{peer: Peer, unreadCount: integer|null, lastMessage: Message|null}`; unknown unread state is null. `Message` has `{id, peerId, sender: Peer|null, direction: "incoming"|"outgoing"|"unknown", sentAt, text: string|null, editedAt?: string, replyToMessageId?: string, threadId?: string, media?: Media[]}`. `Media` has `{type: "document"|"image"|"voice"|"video"|"other", mimeType?: string, name?: string, sizeBytes?: string}`; metadata does not promise byte retrieval or reactions. Sender may be hidden; media may be unavailable. No raw provider object is serialized.

Example: `{"id":"42","peerId":"user:123","sender":{"id":"user:123","kind":"user","displayName":"Alex"},"direction":"incoming","sentAt":"2026-01-01T12:00:00Z","text":"Hello","replyToMessageId":"41"}`. The example is synthetic.

Canonical peer IDs are `user:<positive decimal>`, `group:<positive decimal>` for basic chats, `channel:<positive decimal>` for channels/supergroups. Use raw Telegram peer type plus unsigned ID, not an SDK's signed/marked integer; preserve full integer precision as strings. Message IDs are positive decimal strings scoped to their peer, never global IDs. Conversion between mtcute marked IDs and teleproto representations is driver-owned and tested in both directions. Resolve access hashes internally from provider state; inability to resolve is a failure, never an invitation to expose them. Changing Telegram account invalidates account-scoped policy and cursors; ID equality does not prove ongoing access.

Pages are provider-ordered newest first with provider tie-breakers; no snapshot or completeness across concurrent changes is promised. Opaque, short-lived cursors bind account, Consumer Access, Operation, query, peer and scope revision; invalid/stale cursors fail visibly. Each call has bounded provider work as well as result count. Apply policy before projection, including nested last messages and search results; filtering may produce an empty page with a continuation. Do not fetch unbounded pages to fill a result. Search semantics and global-search coverage depend on Telegram; report unsupported features explicitly.

## Port and feasibility

A small internal Client Port supplies `identity`, `resolvePeer`, `findPeers`, `listDialogs`, `listMessages`, `getMessages`, `searchMessages`, `sendText`, `editMessage`, `forwardMessages`, and `markRead`, each returning own models or normalized evidence. It does not expose generic MTProto invocation or promise every provider feature. Resource owns policy, arguments and outcomes; drivers own mapping and private provider resolution. No second driver or plugin framework is introduced by this issue.

| Capability | Installed `@mtcute/web` 0.32.3 / `@mtcute/core` declarations | teleproto 1.233.0 source assessment |
| --- | --- | --- |
| Browser/session | Existing `web/connect.mjs` and mtcute web; origin Web Lock held for client lifetime | [tagged package](https://github.com/sanyok12345/teleproto/blob/v1.233.0/package.json) exports browser platform; [published package](https://www.npmjs.com/package/teleproto/v/1.233.0) README claims bundler/browser support. Its [FAQ](https://docs.teleproto.dev/faq) contradicts this; browser operation remains unproven. |
| Identity/peers/dialogs | `getMe`, `getPeer`, `resolvePeer`, `iterDialogs`; current contact search uses `getContacts` | Published 1.233.0 `client/TelegramClient.d.ts` declares `getMe`, `getEntity`, `getInputEntity`, `iterDialogs` and `getDialogs`; prove resolution, pagination and peer-search coverage. |
| History/search | `getHistory`, `getMessages`, `searchMessages`, `searchGlobal` declarations | `iterMessages` and `getMessages` declare history, ID lookup, search and thread parameters; prove bounded mapping, cursors and cross-dialog coverage. |
| Effects | `sendText`, `editMessage`, `forwardMessagesById`, `readHistory` declarations | Declarations expose `sendMessage`, `editMessage`, `forwardMessages`, `markAsRead`; request retries and flood sleeps exist, so prove their effect on dispatch and acknowledgments before use. |
| Media | Metadata projections and provider methods require mapping; bytes are outside MVP | File methods are documented; no portability or PDE payload guarantee inferred. |

Declarations and upstream descriptions are feasibility evidence, not live behavior. Shared domain owns stable IDs, outcomes and policy; driver owns authentication, session format/storage, client transport and reconnect. Browser Resource owns local configuration, login UI and a single active client under Web Lock; login codes/passwords are transient. Disconnect, logout, clearing data and Desk detachment remain distinct. Browser suspension may interrupt execution; no hidden queue or automatic effect replay. Inspect actual library retries, flood sleeps and reconnect behavior before enabling effects: if a driver cannot enforce single-attempt semantics it cannot implement that Operation.

After mtcute slices, a separately approved small teleproto proof should bundle 1.233.0 in a disposable browser fixture, use synthetic provider responses to map identity, one dialog/history page, one search and one send acknowledgment, verify ID conversions and inspect retry controls. Record bundle/runtime incompatibility and upstream documentation conflict. Do not authenticate a real account, send a message, add a production dependency, bridge to a server or promise portability without separate approval and evidence.

## Telegram-local Consumer Access policy proposal

Index policies by exact verified `{gateId, accountId, consumerAccessId}` from immutable `ExecutionContext.consumer`, also bound to the connected Telegram account. Missing policy or account mismatch denies access, except `get_me` only if explicitly selected for this Resource policy. Each record contains independent `read: {allow, deny}` and `write: {allow, deny}` sets of canonical peer IDs; explicit `all` is a Person choice, empty allow denies all, deny wins. A new Consumer Access inherits no previous local grants. For discovery, search and lists, check each resolved peer before any metadata/content projection; forwarding checks source read and target write. Never infer policy from usernames or caller-provided identity.

Each write has `action: autonomous | confirm | deny`; deny dominates, autonomous requires both Core grant and local write scope. Confirm binds the actual Consumer Access, Operation, resolved target, arguments and policy revision to an in-memory request shown privately in Desk UI; show enough content for informed consent without persisting raw message content. On rejection, disappearance or inability to verify current authority, refuse before effect. Immediately before effect re-resolve aliases, recheck resolved peer and current local policy and **current Core Policy**. The Person can change local policy while waiting. A local confirmation is not an authorization grant or execution success.

**Implementation blocker:** Core currently makes its last Policy decision before calling `execute`; `ExecutionContext` supplies immutable identity, not a Core recheck or confirmation hook. Waiting inside `execute` and rechecking only Resource policy would violate the canonical requirement to recheck current Desk Policy after delayed confirmation. Until a separately designed Core-supported coordination mechanism exists, `confirm` must fail closed; no delayed effect may be dispatched. The issue does not approve a shared infrastructure change. Autonomous effects must also check local policy immediately before dispatch. Gate revocation and already dispatched requests follow canonical PDE semantics.

Persist policy and Person settings in Resource-owned browser storage, bound to account identity; expose a local Settings view for per-Consumer read/write scopes and action mode, with explicit wildcard and deny precedence. Show account-wide implications and current Core grants without treating Resource settings as grants. Do not store message text for diagnostics, and never expose API keys, hashes, session or access hashes. Settings changes and identity replacement invalidate pending confirmation and cursors; use minimal, sanitized error evidence.

## Phased extension

Defer `delete_messages` (destructive, explicit peer/message IDs and confirmation design), `get_media` / `send_media` (bytes, size, lifecycle and PDE/MCP payload limits need a separate design) and `set_reaction` (effect and separate scope) until concrete use and approval. Decide byte transport and upper bounds before advertising it. Forwarded messages may contain media, but this does not grant byte download or new media upload. No implicit reactions or download are promised.

See [implementation plan, migration and review](telegram-agent-plan.md).
