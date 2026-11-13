# Message and Reaction Contract Migration

Historical v1/v2 migration evidence; current PDE v3 outcomes are defined by the Resource Adapter.

## Current Browser `main`

`get_chat_history` continues to return only `{messageId, chatId, date, text}`
messages and its optional continuation. Provider reaction fields are ignored,
including populated aggregates. No reaction-presence or zero-count claim is
implied by history. Its closed public schema rejects extra reaction fields;
its inputs do not accept `includeReactions`.

This is an explicit policy and regression guard for the existing browser shape,
not a breaking browser-history shape change. Main currently declares no
reaction-read or individual message-get operation. Whole-operation failures use the current v3 execution outcomes; do not add a `totalCount` sentinel to
browser history or assume the Node facade exists here.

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
