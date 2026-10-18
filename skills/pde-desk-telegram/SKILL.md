---
name: pde-desk-telegram
description: Consume pde-desk-telegram target responsibilities and explicitly retained version-specific APIs for independent PDE Desk architecture.
---
# pde-desk-telegram Integration

Read [target integration](references/isolated-desks.md) first for responsibility, authority, execution profile and public contract areas. This is an architectural target, not a list of newly exported APIs. It requires no dependency-private context.

## Retained Version-Specific Consumer API

The following contract describes the unchanged package/source version. Browser PRT, host-owned Exposure, Binding selectors and shared-host examples are scoped to that retained API profile; they do not override the isolated-Desk architecture. Verify actual package version/exports and evidence before using examples or claiming enforcement.

# Browser Telegram Adapter

This package targets PDE v2 and SDK Desk API v1. Legacy Node/TDLib interfaces remain in repository branch
`v0.x`; do not use them with `main`. Resolve `Pde_Desk_Telegram_Adapter$` and `Pde_Desk_Telegram_Session$`
in the same browser DI Container. Adapter Code is `telegram`; `get_me` takes `{}`,
output `{userId, firstName?, lastName?, username?}`. Output is direct JSON; failures reject with fixed codes.

Host owns enablement, per-Binding Exposure and current local checks. Hub owns Invoker Permission/MCP/OAuth.
Do not add legacy SDK Registry, `Pde_Runtime_*` or Hub/PRT implementation dependencies to this Adapter.

For local human setup import the mounted `connect.mjs`, supply private application configuration and
in-memory UI callbacks, and retain/close its handle. It owns the origin Web Lock until client destruction.
The Node plugin mounts pinned npm ESM/WASM assets; host supplies the local import map. Optional
`setup` in the initializer points to `createSetup({root, container})` and uses the same Session singleton.
AbortSignal cancels pending authorization; the returned connection handle also supports confirmed local logout. Missing Web Locks refuses setup. Browser storage
contains authorization keys; login code/password never enter descriptors, events, Operations or logs.

Temporary unavailability leaves the descriptor unchanged. The current implementation is one account,
identity, contact search, bounded chat/history reads and uncertainty-safe text sending. Live-account acceptance remains pending. PRT App includes local setup and
actual Hub/browser MCP identity acceptance with a deterministic provider; it does not prove live Telegram login. See the package README for current integration requirements and verification limits.

`search_contacts({query,limit?})` reads actual account contacts through the current mtcute client.
Query is 2–100 Unicode code points after trimming; limit defaults to 10 and is bounded to 1–20.
NFKC-normalized case-insensitive substrings match first/last/full name and username (optional `@`).
Output is `{contacts: [{userId, firstName?, lastName?, username?}]}` in provider order, or an empty array.
IDs are positive canonical decimal strings; optional fields are omitted when absent and bounded to
256 code points. No phone/access hash/raw data, persistent extra contact list or global user search.
Grant/revoke this account-wide discovery Operation independently in local Exposure and Hub Permission.
Result limits do not prevent repeated enumeration. A discovered ID never grants chat/history/send access.
SDK v1 cannot express trimmed-length/canonical-ID rules; Session enforces them before provider/result release.

`list_chats({limit,cursor?})` is separately granted account-wide discovery, not a chat-filtered listing.
`get_chat({chatId})`, `get_chat_history({chatId,limit,beforeMessageId?})` and `send_message({chatId,text})`
expose `chatId` membership restrictions. Use canonical signed decimal IDs as strings; host checks current
local Exposure before dispatch and Hub checks current Permission. Page limits are 20 chats/10 messages.
Keep cursors local to the current session; output excludes raw peers/access hashes/media bodies.
A send returns `confirmed` with messageId or `uncertain` without one. Uncertain, timeout or lost reply
must never trigger automatic resend. Check history manually. No durable queue or cross-restart idempotency.
The current session refuses reused invocation IDs and sends beyond 128; ordinary close preserves stored login.

Mount and retain `createSetup` at host startup even if the setup root is detached from the visible UI.
It restores saved API ID/hash from `pde-telegram-preferences`; closing the browser preserves intent.
Explicit Close connection forgets parameters, while Sign out also revokes Telegram authorization.
Host site-data reset must remove preferences and mtcute session databases. No automatic replay of
operations occurs. Parameters/session remain browser-local trusted-origin data, not an encrypted vault.

## Execution Compatibility

This `main` implementation requires browser mtcute facilities, Web Locks, ESM/WASM and origin-local IndexedDB session/preferences stores. Its Node lifecycle plugin delivers browser assets; it does not execute Telegram Operations in an autonomous Node PRT. Restoration occurs while the browser page runs. PWA installation/Wake Lock do not guarantee continuous background MTProto/PRT execution; OS/page suspension affects current Availability and transport, not Hub Binding trust.

A native or Node equivalent requires a separately supported facility/session/lifecycle implementation; none is promised here. Those platform requirements preserve the common public SDK API and [PRT authority model](https://github.com/flancer32/pde-skill/blob/main/skills/pde-skill/references/adapters.md#platform-compatibility); no credentials move into the Hub or management console.

## Message and Reaction Separation

`get_chat_history` returns content only, never reaction counts or presence flags, even when provider aggregates exist. Main currently has no separate reaction-read or individual message-get operation. Do not use the Node/TDLib v1 names or credentials here. Reaction access must be separately declared and authorized before it is usable.
For the v1 contract change and future integration constraints, read [reaction migration](references/reactions-migration.md). Unknown reads must never become zeros or enter ranking arithmetic. A complete period ranking checks every message and includes the entire fifth-message tie group; unresolved failures prevent claiming completeness. Current browser history failures keep their fixed-code rejection behavior, without an invented `totalCount` field.
