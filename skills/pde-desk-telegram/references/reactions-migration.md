# Separate Reaction Read Migration

## Scope and Reason

This is a breaking output change in the unreleased Node/TDLib `v1` Desk.
TDLib message/history snapshots can omit reaction aggregates that a separate
server-backed read finds. A live 24-hour check found 39 reacted messages while
the initial history exposed reaction metadata for only one. The precise initial
cache/update cause remains unproven. A missing snapshot field was therefore an
unsafe candidate filter, even with a freshness disclaimer.

## Message Reads

`telegram.chat.history` and `telegram.message.get` never return `reactions`, even
when TDLib supplied them. Their inputs, content, reply references and history
cursors remain unchanged, and no hidden reaction requests are added.
Remove use of `message.reactions` and the old snapshot-only
`Pde_Desk_Telegram_Message_Reaction` / `Pde_Desk_Telegram_Message_Reactions` aliases.
Explicit breakdowns use `Pde_Desk_Telegram_NonPaid_Reaction`.

## Explicit Reaction Results

Use `telegram.message.reactions` with the separately granted
`telegram.reactions.read` Capability. Existing history access is insufficient.
Inputs remain `{chatId, messageIds, includeBreakdown?}` with 1–100 unique IDs.

```js
// Success: confirmed non-paid count, optionally a complete requested breakdown.
{messageId: '20', status: 'success', totalCount: 0, reactions: []}
// Failure: unknown, never a negative reaction count or confirmed zero.
{messageId: '19', status: 'failed', totalCount: -1,
    error: {code: 'TELEGRAM_GET_MESSAGE_REACTIONS_FAILED', message: 'Reaction counts are unavailable for this message.'}}
```

The failed item previously omitted `totalCount`; it now requires exactly `-1`.
Keep checking `status`, preserve `error`, and exclude failures from ranking,
sums and averages. Failed items never contain `reactions`. Successful counts
are non-negative safe integers; zero requires a successful empty list.
Whole-operation errors retain `{operation, status, error}` without inventing
per-message results. `paidReactionsIncluded: false` remains explicit.

## Consumer and Host Updates

1. Refresh generated operation descriptors, JSON/MCP schemas and client types.
2. Collect all message IDs for the publication period; do not filter by reaction
   presence in history. Request explicit totals for every selected message.
3. Rank positive successful counts descending. Include five messages plus every
   message tied with the fifth message's count; ties must not be truncated.
4. Request type breakdowns explicitly when needed. If counts change between
   total/detail reads, re-evaluate ordering and the cutoff group.
5. Retain unknown coverage and label the ranking provisional while failures
   remain. `MSG_ID_INVALID` and other list errors are not zeros. Paid reactions
   are excluded and reads across messages/pages are not an atomic snapshot.

This change does not implement a new refresh provider, solve unavailable list
reads, broaden any grant, or deploy the package automatically.

## Browser `main` Profile

The browser Adapter has a different SDK API and operation naming.
Its existing `get_chat_history` already returns only message IDs, chat IDs,
UTC dates and text; provider reaction fields remain excluded. It currently
declares neither `message.get` nor a reaction-read Operation. The v1 operation
name, TDLib session and failure envelope must not be assumed to exist there.
A future browser reaction Operation must be separately declared/authorized and
preserve the same separation and explicit unknown semantics; it is not added
by this migration note.
