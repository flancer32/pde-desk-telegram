# Message and Reaction Contract Migration

Historical v1/v2 migration evidence; current PDE v3 outcomes are defined by the Resource Adapter.

## Historical Browser `main` Before the Seven-Operation Replacement

The previous Browser `main` catalog returned `get_chat_history` as only `{messageId, chatId, date, text}`
messages and its optional continuation. Provider reaction fields are ignored,
including populated aggregates. No reaction-presence or zero-count claim is
implied by that historical shape. Its closed public schema rejected extra reaction fields;
its inputs did not accept `includeReactions`.

This records the historical browser contract before issue #12 replaced the
catalog. The current seven-operation shape is in
`ctx/docs/architecture/migration/v3-resource-contract.md`. Do not infer a
reaction-read operation or a Node facade from this historical migration note.

## Node/TDLib `v1` Breaking Output Change

The separately maintained v1 profile removes `reactions` from
`telegram.chat.history` and `telegram.message.get`, including its schemas/types.
The snapshot-only `Pde_Desk_Telegram_Message_Reaction` and
`Pde_Desk_Telegram_Message_Reactions` type aliases are removed. Explicit
breakdowns use `Pde_Desk_Telegram_NonPaid_Reaction`.

v1 reaction facts are available through its existing separately authorized
`telegram.message.reactions` operation under `telegram.reactions.read`, with
`{chatId, messageIds, includeBreakdown?}` input. Failed items now require
`{messageId, status: 'failed', totalCount: -1, error: {code, message}}` and no
breakdown. Successful counts are non-negative; a confirmed empty list is zero.
Whole-operation errors retain v1's outer outcome envelope.
Refresh generated descriptors, JSON/MCP schemas and types for that profile.
Its operation names, TDLib session and failure envelope are not browser APIs.

## Reason and Consumer Obligations

In a trusted v1 TDLib scan of 193 messages over 24 hours, separate lists found
39 reacted messages while the first history snapshot exposed reactions for only
one. That proves incomplete TDLib snapshot coverage, not an mtcute defect; the
precise original cache/update cause is unproven. Another 154 list reads failed
with `MSG_ID_INVALID`, which is not a confirmed zero.

Reaction facts must therefore be obtained through an explicit, independently
declared and authorized reaction read. A future browser operation must define
and verify its own provider/SDK contract; this note does not implement one.
For a period ranking, check every selected message ID, exclude unknown failures
from arithmetic, and label results provisional while coverage is incomplete.
Include five positive successful messages plus the entire group tied with the
fifth message's count. A detail read that changes totals requires re-evaluating
ordering and cutoff membership.

Providers must explicitly state paid-reaction support, failures and observation
limits. Checking every ID does not guarantee success, and counts collected
across calls/pages are not an atomic snapshot. There is no new background
polling, durable store, automatic deployment or grant expansion in this change.
