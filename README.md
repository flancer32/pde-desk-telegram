# @flancer32/pde-desk-telegram

## Architecture and API Scope

The canonical isolated-Desk target is [pde-skill](https://github.com/flancer32/pde-skill/blob/main/skills/pde-skill/SKILL.md). Read the package target context/public skill before target development. Existing usage, browser PRT examples and API/verification claims below describe the unchanged source version, not implementation of the target isolation, attachment or routing mechanisms.


Browser-local Telegram Resource Adapter for PDE v2. `main` starts the new implementation;
`v0.x` preserves the previous Node/TDLib/Bot API Desk at `73ab307b157a911b3e8fca541c9195ae39096390`.
The browser Adapter and PRT integration are implemented; live-account acceptance remains pending.

The implemented Adapter uses public SDK Desk API v1 (`describe`, `subscribe`, `isAvailable`, `invoke`).
It declares Adapter Code `telegram` with identity, contact search, bounded chat/history reads and plain-text sending.
`get_me` takes `{}` and returns `{userId, firstName?, lastName?, username?}`. Output is direct bounded JSON, not the previous
Desk outcome envelope. Temporary session loss changes Availability; it does not remove Capability.

## Browser setup

Resolve `Pde_Desk_Telegram_Adapter$` and `Pde_Desk_Telegram_Session$` in the same browser DI Container.
The package initializer at `/desk/telegram/init.mjs` exports declarative namespace mappings and
an Adapter candidate. PRT owns persisted enablement and per-Binding Exposure. Installation grants no access.

`web/connect.mjs` adapts the [browser POC](https://github.com/flancer32/pde-poc-desk-tg-web/tree/e49e9c1d754820ebaafb7c5c19737c12239e1b21).
The host supplies `{apiId, apiHash, phone}` and an in-memory UI with `ask`, `status`, `feedback`,
and `connected` callbacks. `connect({session, config, ui})` restores/authorizes mtcute under the origin
Web Lock `pde-telegram-desk`, attaches it after success and returns `{close}`. `close()` detaches the
session and destroys the client before releasing the lock; it preserves IndexedDB for later reuse.
`signal` cancels setup even while a phone/code/password callback is pending. The returned handle also
provides `logout()`, which detaches before revocation and always tears down the client.
The PRT setup UI must clear code/password fields and close the handle when ending the setup owner.
It must render all identity text through text nodes. Setup is local human interaction, never an Operation.

Session/authorization keys stay in mtcute's `pde-telegram-desk` IndexedDB database at this origin.
Use HTTPS or localhost with Web Crypto, IndexedDB, WebAssembly, WebSocket and Web Locks.
Missing Web Locks refuses setup; no unsafe multi-tab fallback exists. One account is supported.
TDLib state is not imported; explicitly authorize the browser account again. Browser-close destroys
in-memory state but is not Telegram logout. Clearing site data affects the whole PRT and its Bindings.

The Node CLI plugin only mounts allowlisted browser-safe modules; it does not authorize Telegram.
The package also mounts pinned npm ESM/WASM dependencies below `/desk/telegram/vendor/`.
`web/setup.mjs` exports `createSetup({root, container})`; the optional `setup` declaration in the initializer
lets PRT App mount it with its existing browser Container. The current PRT App includes the import map,
per-Desk local setup mounting, public-asset caching and explicit Telegram storage deletion during full PRT reset.
The form takes application API ID/hash locally and saves them in browser IndexedDB for automatic reconnection. The saved
Telegram session avoids ordinary phone/code/password authorization. The POC's unauthenticated `/runtime-config` endpoint is not copied.
The API hash delivered to JavaScript cannot be treated as a server-protected secret.

## Boundaries and progress

Hub owns Invoker OAuth/MCP and Permission. PRT owns local Adapter hosting, Exposure and dispatch.
Adapter owns Resource execution and validates its inputs/results. SDK Core/Desk provide public contracts;
this package has no Hub/PRT implementation dependency or legacy SDK Registry requirement.

One account is supported; there is no multi-account selector, background queue or dedicated worker.
Real Chromium checks verify ESM/WASM loading, setup cancellation, transient-input clearing and native
storage restoration with a deterministic provider. An assembled actual Hub/browser PRT test also verifies
OAuth/Permission, qualified and merged MCP `get_me`, deny/prune/non-restoration and closed-session refusal.
These do not prove live Telegram authorization; live-account acceptance remains pending.
See the [migration plan and package analysis](ctx/docs/architecture/migration/overview.md) for staged work,
acceptance criteria, failure semantics and rollback limits.

## Operations and access

| Operation | Input | Result |
| --- | --- | --- |
| `get_me` | `{}` | `{userId, firstName?, lastName?, username?}` |
| `search_contacts` | `{query, limit?: 1..20}` (default 10) | `{contacts: [{userId, firstName?, lastName?, username?}]}` |
| `list_chats` | `{limit: 1..20, cursor?}` | `{chats: [{chatId, kind, title}], nextCursor?}` |
| `get_chat` | `{chatId}` | `{chatId, kind, title}` |
| `get_chat_history` | `{chatId, limit: 1..10, beforeMessageId?}` | `{messages: [{messageId, chatId, date, text}], nextBeforeMessageId?}` |
| `send_message` | `{chatId, text}` | `{status: "confirmed", chatId, messageId}` or `{status: "uncertain", chatId}` |

Use canonical signed decimal Telegram IDs as strings, including negative group/channel IDs. Usernames,
leading zeros and unsafe integers are rejected. `get_chat` accepts private peers as well as group/channel chats.
History returns descending message IDs, UTC dates and text only; media bodies and reactions are excluded. Even populated provider reaction metadata is deliberately ignored: history makes no claim about reaction presence, absence or counts. Reaction reads require a separate declared/authorized operation; main currently exposes none. See [reaction contract migration notes](skills/pde-desk-telegram/references/reactions-migration.md) for the distinction from the Node/TDLib v1 profile. Messages
longer than 4096 code points or malformed/cross-chat results fail rather than returning truncated data.
The public SDK JSON size cap also applies. A full final page may yield one extra empty page.
Discovery includes archived and pinned dialogs in provider order; opaque cursors expire on teardown or after
64 retained pages. They never contain Telegram access hashes; offsets remain in browser memory.
An unknown/evicted cursor fails with `invalid_input`; an exhausted cursor returns an empty page.
Discovery follows the live provider order, not a snapshot across concurrent Telegram updates.
Local assembly may register an optional `Session.setDiagnostics(callback)` sink for page counters
(operation, requested limit, continuation flag, yielded count and next-cursor presence). No cursor
values or Telegram data are passed; callback failures do not affect results.

`get_chat`, `get_chat_history` and `send_message` declare scalar `chatId` membership. Set both local
Exposure and Hub Permission to the intended IDs, for example `["123456"]`. **`list_chats` discovers the
whole account**: allow it separately only if sharing any chat ID/title is intended; it has no per-chat filter.

`telegram.search_contacts` reads the account's actual contact list with mtcute `getContacts()`;
it does not search chats, global Telegram users, messages or phone numbers. For example:

```json
{"query": "Татьяна", "limit": 10}
```

```json
{"contacts": [{"userId": "123456789", "firstName": "Татьяна", "lastName": "Гусева", "username": "example_user"}]}
```

`query` is required: 2–100 Unicode code points after trimming. Empty, whitespace-only, malformed
Unicode and embedded control characters reject. `limit` is an optional integer 1–20, default 10.
Unknown input fields reject. Matching uses NFKC Unicode normalization and case-insensitive substring
search on first name, last name, combined full name and username. A leading `@` is ignored for username
matching only. Cyrillic and Latin work without transliteration or fuzzy matching. Results preserve
provider order; no matches return `{"contacts": []}`. There is no pagination or ranking.

Every contact ID is a positive canonical decimal string from a safe integer. Optional names/username
are omitted when absent; present fields must be valid Unicode strings of at most 256 code points,
without control characters. Malformed provider lists/fields fail with sanitized `execution_failed`;
no partial malformed output succeeds. Phone numbers, access hashes, raw MTProto data and session
material never enter results, errors or diagnostics. There is no extra persistent contact copy.
Disconnected/missing-method sessions and detached/replaced accounts refuse; aborted/expired
Invocations cannot deliver completed results. Reads have no contact mutations or automatic retries.

**`search_contacts` grants account-wide contact discovery.** Expose and grant/revoke it independently
through the ordinary per-Binding Exposure and Invoker Permission controls. A result limit is not a
security boundary against repeated enumeration. Finding a contact never grants `get_chat`,
`get_chat_history` or `send_message`; their current chat-ID grants remain separate. SDK v1 has no
trimmed-length or canonical-ID schema keyword: Session validates those domain rules locally while
SDK validates object shapes, types, result bounds and generic policy. No shared contract was invented.

Send plain text of at most 4096 UTF-16 code units, with link previews disabled. The Adapter calls mtcute
once; its transport may retry the same request with the same Telegram random ID. An acknowledgment must
match target/text before `confirmed`. Abort, session closure, deadline, mismatched acknowledgment or
provider failure after dispatch return `uncertain`. A lost Hub reply or generic host timeout is also
uncertain: inspect history manually before deciding on another send, never automatically resend.
Repeated invocation IDs and more than 128 sends during a single attached client lifetime are refused.
This is in-memory replay protection, not durable idempotency across browser restarts. Cancellation is
not proof that Telegram did not send. Invocation IDs remain host correlations, not caller-supplied access.

## Verification

```sh
npm ci --ignore-scripts
npm test
npm run typecheck
npm run check:context
npm run check:topology
npm run check:esm
```

Deterministic tests cover SDK/DI composition, bounded identity projection, stale in-flight calls,
availability changes, lock ownership, setup failure cleanup and secret-free errors. Browser-profile
tests use injected clients/locks in Node; they do not prove native browser storage or Telegram login.
Real browser/Telegram acceptance remains explicit human work. No live Telegram call is made by `npm test`.

## Live-account acceptance (human-run)

Run the PRT host on a stable localhost/HTTPS origin and keep the page open. Complete local PRT setup,
enable `telegram`, open its Desk page and enter your own application API ID/hash there. Authenticate
locally; never copy a login code or password into chat, command arguments, logs or an Invocation.
Check the displayed account; reload and confirm that saved
authorization restores without another phone/code/password challenge. Connecting does not grant PDE access.

Pair a Hub and grant only `get_me` first in both local Exposure and the human Hub Permission. Call its
qualified Tool `<binding>.telegram.get_me` (or `telegram.get_me` in merged presentation). Check that the
returned userId matches the local account. Restrict `get_chat` and `get_chat_history` to that userId string
in both controls, then read that private peer/Saved Messages. Grant `search_contacts` separately when account-wide contact discovery is intended; call
`telegram.search_contacts` with a known name/username, compare the local account contacts, then revoke
the grant and verify refusal. Search acceptance has not been performed against a live account.
Grant `list_chats` separately only when
account-wide discovery is intended. Avoid returning real history into public test logs or fixtures.

**Only after explicit owner approval**, restrict `send_message` to the same userId in both controls and
make exactly one call with `{chatId: "<your-userId>", text: "PDE v2 Telegram integration check"}`.
Check `confirmed`/messageId and the actual Saved Messages entry in Telegram. For uncertain/timeout/lost
reply, check Telegram manually and do not repeat automatically. Remove the send Exposure/grant afterward.
Check ordinary Close versus confirmed Logout independently; reset deletes local storage and is not proof
of remote revocation. Record only browser/library versions and pass/fail outcomes, never keys or raw history.

Automatic checks deliberately do not perform this live login or controlled external send.

## Browser connection lifetime

Successful local authorization saves only application API ID/hash in `pde-telegram-preferences`.
Telegram authorization keys remain in mtcute's `pde-telegram-desk`. Both are trusted-origin browser
data; this is not a vault against malicious same-origin JavaScript. Phone, login code and 2FA password
are never saved by the setup. Parameters are not sent to the PDE host or included in diagnostics.

`createSetup` restores saved connection intent on mount, independently of whether its root is visible.
The host must mount and retain this owner during PRT startup, not only when visiting the setup route.
Reload, browser shutdown and pagehide preserve intent. pageshow/online retry restoration after local
teardown; failed restoration retries with bounded exponential delay (1–60 seconds), without parallel
clients. Web Locks retain the single-origin client owner. mtcute owns live transport reconnection.
No background execution or physical socket survival after browser termination is promised.

Close connection deletes reconnect parameters before closing the client, preserving Telegram login.
Sign out deletes parameters and calls Telegram logout; uncertain revocation is displayed honestly.
Storage failure is visible and never reported as durable restoration/stop success. Site-data reset
must delete both databases. Revoked authorization may require interactive login again. Temporary
get_me errors preserve the client; confirmed revoked/invalid authorization detaches it. Uncertain
operations are never replayed by restoration.

Optional platform logger source `Pde_Desk_Telegram_Browser_Setup` emits `telegram.connection_starting`,
`telegram.connection_ready`, `telegram.connection_failed`, `telegram.connection_paused`,
`telegram.connection_stopped` and `telegram.signed_out` with fixed event/reason only. Ready describes
completed authorization at that moment, not proof of continuous network availability. Writer failure
cannot affect connection state.
