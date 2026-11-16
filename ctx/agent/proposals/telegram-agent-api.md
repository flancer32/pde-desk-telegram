# Telegram Agent API: Design Proposal

- Path: `ctx/agent/proposals/telegram-agent-api.md`
- Changed: `20261116`

Status: **accepted direction** under issue [#9](https://github.com/flancer32/pde-desk-telegram/issues/9); read/discovery implementation is authorized by issue [#12](https://github.com/flancer32/pde-desk-telegram/issues/12). Issue #9 supersedes the compatibility and Telegram-local policy decisions in issues #7 and #8. Resolver: `flancer32/pde-desk-telegram`. The accepted [product](../../docs/product/overview.md) and [architecture](../../docs/architecture/overview.md) describe the current system. This contract grants no Operation Policy and authorizes no deployment.

## Purpose and authority

A Consumer identifies the connected Telegram account, finds peers, reads text and communicates on that account's behalf. Requests are Consumer initiated; browser suspension or closure can interrupt them. Telegram permits only the actions available to the connected account.

Gate/Desk signature verification, trust, enrollment, replay protection and Desk Core Operation Policy remain effective. Each Operation requires the applicable Core grant: the absence of an additional Resource policy grants nothing. An authorized Operation may address any peer, dialog or message that the account and Telegram allow. No Telegram-local Consumer, peer, read/write or action policy and no local scope Settings are required. Future Resource policy could use verified `ExecutionContext.consumer`, but is outside this proposal. Initial Default Exposition is identity only (`get_me`); the Person may grant other Operations through existing Desk Core Operation Policy.

This is a greenfield replacement: later implementation explicitly replaces the six current MVP Operations and their schemas. There is no compatibility phase, alias, migration map or permission translation. This document itself does not change production behavior.

## Operation contracts

Definitions use PDE JSON Schema 2020-12, reject unknown input properties and describe success data, not the PDE outcome envelope. The following notation is the proposed shape contract: `?` is optional; all other properties are required. Bounds count Unicode code points for strings and array elements for lists. An optional page `limit` is an integer from 1 to 50, default 20; `cursor` is an opaque nonempty string, max 256 characters. Page outputs are `{items: T[], nextCursor: string|null}`. Queries are trimmed nonempty strings of at most 100 characters; `find_peers` requires at least 2 characters. Text is 1–4096 characters. Validate before provider interaction and reject unsupported combinations visibly.

| Operation | Input | Success data and meaning |
| --- | --- | --- |
| `get_me` | `{}` | `{id, name, username}`: connected account's canonical user peer ID, display name, and username string or null. This is a new identity shape. |
| `get_peer` | `{peerId}` | `{peer: Peer}` for an exact ID resolvable by this account; unavailable peer is an error. |
| `find_peers` | `{query, limit?}` | `{items: Peer[]}`: bounded contact name/username matches and exact public username resolution when available. Not an exhaustive Telegram directory. |
| `list_dialogs` | `{limit?, cursor?, unreadOnly?}` | Page of `Dialog` in provider order, most recent first; `unreadOnly` is boolean, default false. Bounded filtering can return an empty page with a continuation. |
| `list_messages` | `{peerId, limit?, cursor?}` | Page of `Message` in provider history order, newest first. |
| `get_messages` | `{peerId, messageIds}` | `{items: Message[]}` for 1–20 distinct IDs in the peer; unavailable IDs are omitted. |
| `search_messages` | `{query, peerId?, limit?, cursor?}` | Page of `Message`; search within the peer when supplied, otherwise across dialogs supported by Telegram. Results and coverage are provider-dependent, not an exhaustive archive. |
| `send_text` | `{peerId, text, replyToMessageId?}` | `{message: Message}` after acknowledgment. An optional reply targets a message in the same peer. |
| `edit_message` | `{peerId, messageId, text}` | `{message: Message}` after acknowledgment; Telegram determines whether the account can edit it. |
| `forward_messages` | `{sourcePeerId, messageIds, targetPeerId}` | `{messages: Message[]}` after acknowledgment of 1–10 distinct source IDs. Only text-only messages are eligible. Resolve and inspect all sources before dispatch; reject the entire request if any has non-text content or cannot be inspected. Telegram may itself reject forwarding. |
| `mark_read` | `{peerId, throughMessageId}` | `{peerId, throughMessageId}` after Telegram acknowledges marking history through that message as read. This changes read state. |

Eleven operations are retained because identity, exact lookup, discovery, dialog attention, history, retrieval by ID and search answer different agent questions; sending with an optional reply combines two effects without a separate reply Operation. Edit, forward and mark-read each have distinct effects. Threads and advanced search options are not promised. No read implicitly marks messages read. Forwarding never downloads or uploads content; source inspection and forward are separate provider calls, so Telegram's current content and forwarding restrictions still govern the outcome.

## Models, IDs and pagination

Shapes below are JSON-compatible and contain no SDK data. All objects reject extra properties; optional fields are omitted when unavailable. Timestamps are UTC RFC 3339 strings.

- `Peer`: `{id: peerId, kind: "user"|"group"|"channel", name: string, username: string|null}`. Name is a display name, at most 256 characters; username is at most 256 characters.
- `Dialog`: `{peer: Peer, unreadCount: integer|null, lastMessage: Message|null}`. A known unread count is nonnegative; null means unavailable.
- `Message`: `{id: messageId, peerId, sender: Peer|null, sentAt: timestamp, text: string|null, hasNonText: boolean, replyToMessageId?: messageId}`. `text` is the visible text or caption when present, otherwise null. `hasNonText: true` tells the agent that content was not read as text; no content type or payload is represented. A hidden sender is null. A message with text and non-text content retains both its text and the flag. Plain empty text is represented as an empty string when provided.

A `peerId` is `user:<id>`, `group:<id>` for a basic group, or `channel:<id>` for a channel or channel-backed group; `<id>` is a positive canonical decimal with no leading zero, at most 16 digits and no greater than 9007199254740991. A `messageId` is a positive canonical decimal string, no leading zero, at most 2147483647, meaningful only together with its peer ID. Names and usernames are never parsed as IDs. The Client Port converts provider IDs without precision loss and resolves access hashes privately. ID validity does not prove that a peer exists or remains accessible.

Cursors are opaque, short-lived Resource handles tied to the connected Telegram account, Operation and input query/peer; reject stale, mismatched or invalid cursors. Account replacement invalidates cursors. Results follow Telegram's order and may change between pages; no snapshot or completeness is promised. Bound provider work as well as returned items, including unread filtering; never scan indefinitely to fill a page. `find_peers` returns one bounded result set rather than suggesting unsupported directory pagination.

## Client Port and feasibility

The internal port exposes identity, exact peer resolution, peer discovery, dialogs, history, direct message retrieval, search, send, edit, forward and mark-read in the models above. It hides SDK types, provider offsets, sessions, access hashes and errors. mtcute is primary; teleproto is an optional second driver only if the first feasibility slice succeeds. No generic MTProto API or plugin framework is required.

The currently installed mtcute declarations expose `getMe`, `getChat`/`resolvePeer`, `getContacts`, `iterDialogs`, `getHistory`, `getMessages`, `searchMessages`, `searchGlobal`, `sendText`, `editMessage`, `forwardMessagesById` and `readHistory`. Exact public-username resolution uses `getUser(username)`; a typed `MtPeerNotFoundError` means no exact match, while unrelated provider failures remain errors. The mapping of typed IDs to provider-resolvable peers may require private access information that Telegram supplies through the account session. `readHistory` returns void on completion; success requires successful completion of that provider call. Declarations establish method availability, not browser execution, search completeness, retry guarantees or acknowledgment quality. The driver must preserve the one-dispatch and evidence rules below, or fail the affected effect rather than silently retry.

The first Luna slice is a disposable browser fixture for the currently resolved teleproto package. Bundle/import it, construct the client and exercise transport/session dependencies using fake inputs; map synthetic identity, peer, dialog and history. Inspect and exercise a stubbed effect for retry and flood-sleep behavior. Pass only if the browser runtime works and a second effect attempt cannot occur unobserved; fail on incompatible runtime/session dependencies or unbounded/unobservable retries. No real account, messages, LIVE deployment or permanent production dependency. Record the result; if unsuitable, continue with mtcute. Browser feasibility remains unproven: [package metadata](https://github.com/sanyok12345/teleproto/blob/main/package.json) and the [FAQ](https://docs.teleproto.dev/faq) have made conflicting browser claims.

## Execution evidence

Reject invalid inputs or an unavailable session before dispatch with `not-executed` and `effects: none`. Successful reads return `execution-success` and `effects: none`; read failures return a sanitized `execution-error`. For effects validate and resolve inputs first, dispatch once at Resource level, and return `execution-success` with `effects: confirmed` only on an explicit, matching provider acknowledgment. If an effect's completion or acknowledgment is ambiguous after dispatch, return `unknown-outcome` with `effects: unknown` or `possible`; never blindly resend. A partial forward acknowledgment must not be reported as full success: return evidence honestly without resending the batch. Gate timeout or a lost response does not prove nonexecution. Desk Core owns replay protection; invocation ID is correlation, not a second Resource replay subsystem. Errors and diagnostics exclude credentials, sessions, access hashes, raw provider errors and message content.

See the [implementation plan](telegram-agent-plan.md).
