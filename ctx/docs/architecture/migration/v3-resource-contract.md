# Telegram Resource v3 Contract

- Path: `ctx/docs/architecture/migration/v3-resource-contract.md`
- Changed: `20261218`

This records the current browser Resource boundary. [Product scope](../../product/overview.md), [architecture](../overview.md), [Resource integration](v3-baseline.md), and `pde-desk-api/types.d.ts` govern the public boundary.

## Session lifecycle

Resource application startup creates the Session and starts controlled restoration when saved intent and browser facilities permit; Settings visibility does not control initialization. A missing configuration, failed restoration, unauthorized account, unavailable Web Lock or Telegram transport does not block Desk initialization or alter Desk identity, attachments, trust or Policies. Report status through Resource UI without provider objects, credentials or login input. Restore uses the same Session as Operations. Own at most one client per effective storage context; retain the origin Web Lock for its lifetime, detach before destroying the client and fence stale asynchronous results. Do not queue operations while disconnected.

Local API ID/hash and mtcute session stay in the Resource browser storage context. Same-context trusted scripts can read this data; it is not an encrypted credential vault. Phone/code/2FA inputs are transient. Internal connection teardown, saved reconnect intent, Telegram logout, clearing local Resource data, resetting PDE installation and detaching Office retain distinct effects. Ordinary lifecycle teardown preserves saved intent and session. Disconnect initiates local shutdown and cleanup independently of provider revocation, with evidence and retry behavior defined by the [architecture](../overview.md#live-session-evidence). Previously disabled restoration is not silently enabled by upgrade; explicit Connect or Reconnect may reuse valid authorization. No automatic reauthorization follows intentional disconnection. Telegram cleanup clears only Resource-owned stores; PDE reset deletes only the Desk installation database and reloads with a new Desk identity.

## Operation catalog and Definitions

The Resource Adapter exposes eleven Operation Codes: seven read Operations (`get_me`, `get_peer`, `find_peers`, `list_dialogs`, `list_messages`, `get_messages`, `search_messages`) and four state-changing Operations (`send_text`, `edit_message`, `forward_messages`, `mark_read`). All eleven current Operations are the initial Default Exposition of a new attachment; the Person can change the saved default, and new Policies use its current value; saved Policies do not automatically expand. The old MVP catalog is removed without aliases or a migration mechanism. Historic Desk Policies do not transfer to the Person-initiated clean Desk installation. Desk Core Operation Policy remains the authorization boundary; there is no Resource-local chat scope or Consumer confirmation. Text effects validate and preflight before dispatch, forward only inspected text-only messages, and report uncertain acknowledgments honestly without Resource-level retries. See the [effect implementation report](../../../assets/reports/issue-14-telegram-text-effects.md).

When Telegram explicitly reports a rate limit on a read, return a sanitized actionable failure identifying the limit and the provider-specified wait before retry to the Consumer. Record an unambiguous rate-limit event with the wait duration in Resource diagnostics for counting; exclude raw errors, credentials, query text and private provider data. Do not automatically retry or substitute cached results. Other provider failures remain failures and are not represented as empty results.

Each Definition has format `urn:pde:definition:json-schema:1`, title, meaningful description, inputSchema and outputSchema using JSON Schema 2020-12. All objects reject additional properties. Output schemas describe success data, not the PDE outcome envelope. Read annotations are `{readOnlyHint: true, openWorldHint: true}`. Validate canonical IDs, Unicode queries, limits, uniqueness and cursor shape before provider interaction.

Input limits govern caller requests, not provider results. Read projections and their output schemas preserve provider text, captions and peer names without truncation or limits borrowed from text effects. A page bound limits the number of results and provider work, not the length of each result. Fail fast for actual violations of the Resource's public contract; do not invent inbound restrictions or repeat guarantees of the trusted provider.

Before adding an explicit validation or schema constraint, identify the contract owned by this boundary and its source; for a provider-derived restriction, verify it against the applicable provider contract. A requirement for one direction does not establish a requirement for the other. If there is no such basis, do not add the constraint. Do not mask valid provider data through truncation, fallback or skipped records.

IDs use `user:<id>`, `group:<id>` for basic groups and `channel:<id>` for channel-backed peers. Peer IDs use positive canonical decimal values without leading zero, within the safe numeric range accepted by the provider. Message IDs are positive canonical decimal strings up to 2147483647 and are meaningful only with a peer ID.

| Operation | Input | Success data |
| --- | --- | --- |
| `get_me` | `{}` | `{id, name, username}` for the connected account; account selection is never caller-controlled. |
| `get_peer` | `{peerId}` | `{peer: Peer}` resolved by exact canonical ID. |
| `find_peers` | `{query, limit?}` | `{items: Peer[]}` from account contacts by name/username; if contact results leave room within the limit, a query beginning with `@` additionally resolves that exact public username when supported, including users and channels. Bare queries search contacts only. This is not an exhaustive directory. |
| `list_dialogs` | `{limit?, cursor?, unreadOnly?}` | `{items: Dialog[], nextCursor}` in provider order, newest first. `unreadOnly` filters each bounded provider page; an empty result page can continue. |
| `list_messages` | `{peerId, limit?, cursor?}` | `{items: Message[], nextCursor}` for bounded newest-first history in one peer. |
| `get_messages` | `{peerId, messageIds}` | `{items: Message[]}` for 1–20 distinct IDs in one peer; unavailable messages are omitted. |
| `search_messages` | `{query, peerId?, limit?, cursor?}` | `{items: Message[], nextCursor}` using peer search or Telegram global search. Search is provider-dependent, may be capped around 10,000 results, and is not an exhaustive archive. |
| `send_text` | `{peerId, text, replyToMessageId?}` | `{message: Message}` after a matching acknowledgment; a reply target belongs to the same peer. |
| `edit_message` | `{peerId, messageId, text}` | `{message: Message}` after acknowledgment matching the peer, message and text; Telegram determines edit permission. |
| `forward_messages` | `{sourcePeerId, messageIds, targetPeerId}` | `{messages: Message[]}` after a complete matching-target acknowledgment; inspect all 1–10 distinct source messages as text-only before dispatch. |
| `mark_read` | `{peerId, throughMessageId}` | `{peerId, throughMessageId}` after the provider method completes; this confirms completion, not a returned message. |

For `send_text` and `edit_message`, input text is 1–4096 Unicode code points, well-formed and permits tab, newline and carriage return but not other control characters. This is an input contract and does not limit read results.

Page limits range from 1 to 50 and default to 20. Queries are well-formed, trimmed, nonempty strings of at most 100 Unicode code points; `find_peers` requires at least two. `Peer` is `{id, kind, name, username}`. `Dialog` is `{peer, unreadCount, lastMessage}`. `Message` is `{id, peerId, sender, sentAt, text, hasNonText, replyToMessageId?}`. Text and captions are projected as text; unavailable text is null, and non-text presence is a boolean only. No media, reaction facts, access hashes or raw provider fields are returned. Reads do not implicitly mark messages as read.

Cursors are random opaque Resource handles bound in memory to the current Session revision, connected account, Operation and page parameters. They are one-use, expire after 15 minutes, are bounded in count, invalidated by detach/account replacement, and contain provider offsets only inside Session memory. No Telegram offset or peer access context is returned. Provider work per dialog/history/search page is bounded by the requested limit, including unread filtering.

## Execution and evidence

Invalid input or unavailable Session before provider interaction returns `not-executed` with Desk origin and `effects: none`. Successful reads return `execution-success` with Desk origin and `effects: none`. Provider failures and unsupported projections return sanitized `execution-error` evidence, never a false empty result.

`ExecutionContext.invocationId` is correlation only. Desk Core owns Operation Policy, signature/trust and routing. No Telegram-specific access filter, second PDE replay subsystem is part of the shared authorization boundary. Real Telegram authorization and LIVE deployment require separate human authorization; controlled fake-client checks do not establish live acceptance.

A minimal non-sensitive durable Disconnect intent marker outside the deleted stores fences restoration and remote-owner joining across later Runtime startup until explicit Connect. It carries no credentials, account identity, session or cached personal data. Failure to persist the marker must be visible; it is not evidence that an unresponsive owner stopped or that Telegram revoked the session.
