# Missing Telegram reactions: v1 investigation

Investigated on 2026-10-17 at `68164abeb7765d9ca667245cc8447dd7154288b8` on `v1`, matching upstream `v1` at inspection time. The initial investigation added this report and an explicit normalization fixture. Following the live test and user review, a separate batch refinement operation was implemented in the v1 worktree (section 8); it has not been deployed.

**Live follow-up, 2026-10-17 19:03:58 UTC:** a trusted diagnostic against the installed PDE v1 session now confirms the missing data occurs before Desk normalization. TDLib 1.8.66 returned the target message without `interaction_info` from both message/history reads, while `getMessageAddedReactions` returned **two 💯 reactions**. Immediate message/history reads after the list query still omitted `interaction_info`. The initial evidence limitations below describe the earlier workspace-only investigation; the live results in section 7 supersede that uncertainty for this message.

## 1. Findings

The configured Telegram account belongs to TDLib, which obtains server data and maintains its own message cache. `src/Bridge/Tdl.mjs` loads `tdl@8.1.0` and either the configured custom library or `prebuilt-tdlib@0.1008066.0`. Installed prebuilt metadata identifies TDLib **1.8.66**, commit `022d60202e446ad1287b9fb68e687c8a0760788b`. A deployed custom library/version was not inspected.

In `src/Adapter/Tdlib.mjs`:

- `getMessage()` invokes TDLib once and immediately normalizes the returned message (line 1094).
- `getChatHistory()` assembles batches using `offset: 0`, `only_local: false`, then normalizes each returned message (line 1128).
- Both use `normalizeHistoryMessage()` (line 362), which passes `message.interaction_info?.reactions` to `normalizeReactions()` (line 335).
- `messageReactions.reactions[]` entries of type `messageReaction` become `{type, count, emoji? / customEmojiId?}`. **`count` is copied from `total_count`**, not calculated from entry count or recent sender IDs. One emoji used twice becomes one entry with `count: 2`.
- Multiple emoji, lossless custom emoji IDs, and paid reaction aggregates are supported. Paid counts count additions, not distinct people. Tags, invalid/unknown entries, zero/unsafe counts and empty results are omitted. No reactor identities are returned.
- The adapter does not handle `updateMessageInteractionInfo`; its message-update handler handles send outcomes and deletion. It does not maintain a separate cache of normalized history messages.

`src/Service/Telegram.mjs:92` validates the normalized reaction union; message/history success paths (lines 175–195) preserve it through object spreads. The real DI/public-handler fixture in `test/plugin/plugin-resolution.test.mjs:80` exercises the adapter → service → public handler path with emoji/custom/paid aggregates. There is no demonstrated aggregate-count loss in this path. The deployed Runtime/MCP implementation was not inspected.

The [pinned schema](https://github.com/tdlib/td/blob/022d60202e446ad1287b9fb68e687c8a0760788b/td/generate/scheme/td_api.tl#L2949-L2971) matches these field names. This is not evidence of an obsolete reaction shape in the pinned dependency. Existing usage documentation explicitly describes snapshot counts without a freshness guarantee (`skills/pde-desk-telegram/references/usage.md:69`).

## 2. Reproduction and limits

Actual read-only calls through the existing `mcp__pde__` connection both succeeded:

```json
{"operation":"telegram.message.get","input":{"chatId":"-1002446873068","messageId":"108836945920"}}
{"operation":"telegram.chat.history","input":{"chatId":"-1002446873068","beforeMessageId":"108836945921","limit":1}}
```

Both returned the target `108836945920`, date `1792234217`, content type `text`, and the expected text. Neither had a `reactions` key. History returned `nextBeforeMessageId: "108836945920"`. The history bound above records the exact successful experiment; it is not a general recipe for constructing TDLib identifiers. The visible-to-TDLib ID pair was supplied by the reproduction case.

The expected UI total of two is user-provided evidence; I did not independently inspect the Telegram UI. No other chat content was fetched for comparison.

**Raw live TDLib responses were not accessible through MCP.** Therefore this experiment cannot distinguish absent/null interaction info, absent/null reactions, an empty valid container, stale entries, or malformed/correct entries lost elsewhere. A missing public key does not prove a raw empty array or a zero server count.

The local effective configuration was inspected through the existing configuration loader, printing booleans only: API credentials absent, canonical `TDLIB_DIRECTORY` absent, custom library absent, Test DC enabled. No local Telegram client was started and no authorization/session was created. Legacy directory variable names in `.env` do not satisfy current configuration. A remote authorized MCP connection does not expose its private TDLib client to this workspace.

No `viewMessages`, `openChat`, send, reaction modification, integration test, or acceptance test was invoked. Existing live test commands include sends and are unsuitable for this investigation.

## 3. Root cause: confirmed behavior and remaining uncertainty

Pinned TDLib source confirms a freshness gap in these reads:

- [`get_message_force_from_server`](https://github.com/tdlib/td/blob/022d60202e446ad1287b9fb68e687c8a0760788b/td/telegram/MessagesManager.cpp#L14560-L14592) fetches from the server when the message is missing locally; an existing message can complete without a network fetch, despite the helper's name.
- [`get_dialog_history`](https://github.com/tdlib/td/blob/022d60202e446ad1287b9fb68e687c8a0760788b/td/telegram/MessagesManager.cpp#L17535-L17602) can return locally known messages. `only_local: false` permits loading missing history; it does not force reaction refresh.
- `on_update_message_reactions` updates TDLib state; `send_update_message_interaction_info` publishes that state afterward. Ignoring the event in Desk does not stop TDLib's own cache update. A handler alone cannot ensure freshness.
- `process_viewed_message` queues reaction reloads; automatic viewed-message refresh depends on open/online state. The schema documents read/view side effects for `viewMessages`, so it is not an acceptable hidden repair here, even with `force_read: false`.
- `get_message_interaction_info_object` can return null when no visible interaction facts are known. Null is therefore compatible with a stale message snapshot.

**Conclusion:** normalization is correct for valid pinned-schema fixtures. Cached/missing TDLib reaction information is the leading explanation, supported by source behavior but **not proven for this message**. There is no live raw evidence yet to blame TDLib, update delivery, a custom deployed library, malformed data, or the deployed downstream path conclusively. Do not classify this as a confirmed normalization defect or a proven missed-event bug.

## 4. Tests

Existing adapter fixtures cover missing interaction info, missing/null reactions, an empty vector, several emoji, custom emoji IDs, paid reactions, mixed types, tags, and malformed entries. Every case compares history and individual lookup. A count of seven with only one recent sender already demonstrates aggregate preservation; history pagination also exercises an emoji count of two.

Added the explicitly named `two users with the same emoji` case to `test/unit/Adapter/Tdlib.test.mjs`. It asserts one emoji entry with `total_count: 2` becomes one `count: 2` entry in both operations, despite a shorter recent-sender list. This is a focused contract fixture, not a regression reproducing the live freshness issue.

Executed successfully:

- `node test/unit/Adapter/Tdlib.test.mjs`: 38 tests, zero failures.
- `node test/unit/Service/Telegram.test.mjs`: 7 tests, zero failures.
- `node test/plugin/plugin-resolution.test.mjs`: 3 tests, zero failures.
- `npm test`: all 87 deterministic tests passed (78 unit, 4 component, 4 plugin, 1 package), including the added fixture, with a temporary npm cache and scoped elevated execution. Initial sandbox runs reached the package test but failed on npm cache `EROFS` and child-process `EPERM`; these were execution restrictions, not reaction assertion failures.
- `npm run typecheck`: passed.
- `git diff --check`: passed.
- `adsm-ctx validate .`: passed, zero errors/warnings.
- `teqfw-platform .`: exit 0, `{"valid":true,"violations":[]}`.

These fixtures cannot prove freshness from Telegram servers or the remote deployed version.

## 5. Smallest practical correction to evaluate

First capture the raw baseline below on the existing running instance. If valid raw `total_count: 2` is present, compare its normalized result and deployed build; correct only the proven loss point. Do not add fetching to compensate for an unverified normalization/version mismatch.

If the baseline confirms missing/stale TDLib aggregates, evaluate an **on-demand TDLib-only read** using `getMessageAddedReactions`, with `reaction_type: null`, `offset: ""`, `limit: 100`, followed by pagination when per-type aggregates are needed. Retain only aggregate facts; discard sender identities. The returned `total_count` can answer the non-paid total without counting the first page's entries. Per-type counts require all pages or type-filtered server totals; totals can change during pagination, so do not present an inconsistent partial snapshot as complete.

Limitations matter: the [pinned method contract](https://github.com/tdlib/td/blob/022d60202e446ad1287b9fb68e687c8a0760788b/td/generate/scheme/td_api.tl#L12652-L12658) requires list availability and excludes paid reaction type. Public `reactions` needs types, not just a combined total. Missing metadata must not be treated as proof that the list is unavailable or that zero reactions exist. Probe availability on the trusted instance before adopting this route.

Crucially, this is not reliably fixed by calling the list method and then re-reading `getMessage`. [`GetMessageReactionsListQuery`](https://github.com/tdlib/td/blob/022d60202e446ad1287b9fb68e687c8a0760788b/td/telegram/MessageReaction.cpp#L211-L302) makes a server query and returns list data. `MessagesManager::on_get_message_reaction_list` returns immediately when cached reactions are absent; when existing reactions conflict, it queues an asynchronous reload. A subsequent message read is not a completion barrier for that reload. Use the list response directly for a supported non-paid aggregate solution.

For general per-type aggregates, inaccessible lists, or paid reactions, the current public TDLib schema has no explicit force-refresh-reactions method. TDLib internally uses `messages.getMessagesReactions` in [`GetMessagesReactionsQuery`](https://github.com/tdlib/td/blob/022d60202e446ad1287b9fb68e687c8a0760788b/td/telegram/MessageQueryManager.cpp#L1080-L1132), batching up to 100 IDs. Telegram exposes the same [read method](https://core.telegram.org/method/messages.getMessagesReactions) to user accounts. It is an MTProto method, not a JSON `client.invoke` method available through `tdl`; sending that name to TDLib will not expose it. If the limited list route is insufficient, evaluate a small TDLib public refresh extension or an existing trusted MTProto provider. A new parallel Telegram session/client stack is a larger alternative, not the first correction. An untested dependency upgrade alone is not a demonstrated fix.

For a daily digest, select messages with publication timestamps in `[runTime - 86400, runTime)`, then refresh their aggregates once on demand in bounded batches. Include messages with missing reaction metadata; skipping them would preserve this defect. Return current reaction totals for those messages, not just reactions added in that period. No persistent Desk store, background synchronization, or periodic polling is needed for this flow.

Expected implementation scope after review: `src/Adapter/Tdlib.mjs` and its tests; `src/Bridge/Tdl.mjs`/dependency wiring only if a refresh-capable provider is selected. Keep `src/Service/Telegram.mjs` and public schemas unchanged unless a demonstrated failure requires a separate decision. Never silently report stale/partial data as guaranteed fresh after a refresh failure.

## 6. Exact raw diagnostic procedure on the running Desk

Use the **already authorized client in the running trusted host**, not a second client opening the same database. Install a temporary trusted bridge wrapper around `invoke` before adapter construction, or temporarily insert the projection below immediately after `const response = await invoke(request)` in `src/Adapter/Tdlib.mjs`. Keep ordinary reaction redaction enabled; enabling global debug logs will redact reaction containers and cannot replace this projection. Do not log entire requests, messages, updates, configuration, or reactor lists.

Define this target-only helper in temporary instrumentation:

```js
const targetChat = '-1002446873068';
const targetMessage = '108836945920';
const own = (value, key) => Object.hasOwn(value, key);
function reactionSnapshot(message) {
    if (String(message?.chat_id) !== targetChat || String(message?.id) !== targetMessage) return;
    const info = message.interaction_info;
    const container = info?.reactions;
    let state;
    if (!own(message, 'interaction_info')) state = 'interaction-info-absent';
    else if (info == null) state = 'interaction-info-null';
    else if (!own(info, 'reactions')) state = 'reactions-absent';
    else if (container == null) state = 'reactions-null';
    else if (container._ !== 'messageReactions' || !Array.isArray(container.reactions)) state = 'invalid-container';
    else state = container.reactions.length ? 'entries' : 'empty';
    return {
        chatId: targetChat, messageId: targetMessage, state,
        containerType: typeof container?._ === 'string' ? container._ : null,
        areTags: typeof container?.are_tags === 'boolean' ? container.are_tags : null,
        canGetAddedReactions: typeof container?.can_get_added_reactions === 'boolean'
            ? container.can_get_added_reactions : null,
        entries: Array.isArray(container?.reactions) ? container.reactions.map(entry => ({
            entryType: typeof entry?._ === 'string' ? entry._ : null,
            type: typeof entry?.type?._ === 'string' ? entry.type._ : null,
            emoji: typeof entry?.type?.emoji === 'string' ? entry.type.emoji : null,
            customEmojiId: ['string', 'number'].includes(typeof entry?.type?.custom_emoji_id)
                ? String(entry.type.custom_emoji_id) : null,
            totalCount: typeof entry?.total_count === 'number' ? entry.total_count : null,
        })) : null,
    };
}
```

At the invoke boundary, before normalization:

```js
if (request._ === 'getMessage' || request._ === 'getChatHistory') {
    const candidates = request._ === 'getMessage' ? [response] : response?.messages ?? [];
    for (const message of candidates) {
        const snapshot = reactionSnapshot(message);
        if (snapshot) console.log(JSON.stringify({source: request._, ...snapshot}));
    }
}
```

For a temporary `update` listener, call the same helper with
`{chat_id: update.chat_id, id: update.message_id, interaction_info: update.interaction_info}`
only when `update._ === 'updateMessageInteractionInfo'`. Record timestamp and projected aggregate snapshot, never the whole update. Attach before the reads, remove in `finally`. Absence of an event during a finite observation window is not evidence of zero server reactions.

Then, on that same client, execute sequentially:

```js
const version = await client.invoke({_: 'getOption', name: 'version'});
// Retain only the version's scalar value and trusted host build/package versions.
await client.invoke({_: 'getMessage', chat_id: targetChat, message_id: targetMessage});
await client.invoke({
    _: 'getChatHistory', chat_id: targetChat, from_message_id: targetMessage,
    offset: -1, limit: 2, only_local: false,
});
```

This raw diagnostic history request uses the pinned inclusive-anchor behavior; the production adapter's offset stays zero. Inspect whether the target actually occurs; a short batch without it means **target not observed**, not empty reactions. If needed, use a known newer real message as the exclusive cursor and page to the target. Do not derive new IDs by arithmetic.

Repeat the two public MCP calls from section 2 to correlate raw and normalized results. If the snapshot shows list availability, separately invoke the following read-only request and retain **only** scalar `total_count`, per-type aggregates, and whether `next_offset` is nonempty; do not print `addedReaction.sender_id`:

```js
const added = await client.invoke({
    _: 'getMessageAddedReactions', chat_id: targetChat, message_id: targetMessage,
    reaction_type: null, offset: '', limit: 100,
});
console.log(JSON.stringify({
    source: 'getMessageAddedReactions',
    totalCount: added.total_count,
    hasNextPage: Boolean(added.next_offset),
    // This sample records only the combined total. Per-type aggregation must
    // consume every page, projecting type fields and discarding sender data.
}));
```

Interpret `entries` with `totalCount: 2` but missing public reactions as a downstream/normalization/build issue. Interpret an empty/missing/stale raw snapshot plus a fresh server list total of two as evidence of cached aggregate staleness. An error or unavailable list leaves freshness unresolved; capture a sanitized error code, not arbitrary error payloads. Distinguish immediate list results from later interaction updates. Remove all temporary hooks afterward and keep projected diagnostic evidence in trusted local storage only.

After the reviewed fix, verify both public operations return message `108836945920` / visible `103795` with one reaction entry whose `count` is **2**, provided the UI/server total is still two at that time. Compare against the fresh server projection from the same run. Also verify a previously cached no-reaction snapshot can become two after an on-demand refresh; mixed types/custom/paid remain correct; identities stay absent; and no read-state-changing requests appear. Run all deterministic tests and type checks again. A green fixture without fresh live evidence is not acceptance of the original discrepancy.

## 7. Live follow-up: confirmed missing TDLib aggregate metadata

At the user's explicit request, installed a standalone `check-telegram-reactions.mjs` and README in the specified trusted installation directory, outside its `prod/` application. The script loads installed cfg/DI and the Telegram Config factory, uses the existing authorized production session, and projects only this message's aggregate data. Self-tests cover counts 1/2/7/15, pagination, list errors, repeated cursors, secret omission, and listener cleanup. Offline preflight verified configuration and detected the running process holding the database.

To avoid two clients opening the same database, temporarily stopped only the matching `pde-alex.service`, ran the diagnostic, closed TDLib and restarted that service with an EXIT-trap recovery path. The command completed successfully and systemd reported the service active/running afterward. No application implementation/configuration was changed. No login, logout, send, read/view-state change or reaction mutation was performed; TDLib performed normal initialization/cache work and close.

Observed on TDLib **1.8.66**, same chat/message as the original reproduction:

| Request | Raw projected result |
| --- | --- |
| `getMessage`, before list | Target present; `interaction_info` absent; aggregate unknown |
| `getChatHistory`, before list | Target present; `interaction_info` absent; aggregate unknown |
| `getMessageAddedReactions`, null type, first page, limit 100 | `total_count: 2`; 2 entries, both `reactionTypeEmoji` 💯; no next page |
| `getMessage`, immediately after list | Target present; `interaction_info` still absent |
| `getChatHistory`, immediately after list | Target present; `interaction_info` still absent |

The diagnostic retained no reactor identities, message text, credentials, or unrelated message content. There was no target interaction update during this brief observation window; no claim is made about future update delivery.

**Confirmed conclusion:** ordinary TDLib message/history snapshots lacked aggregate metadata even though a separate server-backed list query returned 💯 ×2. Desk normalization cannot recover facts absent from its input. This disproves a count-greater-than-one filter as the explanation for this message and demonstrates the need for a separate reaction read/freshness mechanism in this flow. It does not determine when/why the TDLib snapshot first became incomplete, nor establish that the same cause explains every missing reaction in other chats.

The smallest demonstrated correction candidate for this supergroup is to aggregate the direct `getMessageAddedReactions` response on demand. Do not rely on this query to refresh a subsequent `getMessage`, and do not require existing `can_get_added_reactions` metadata as the sole prerequisite: it was absent here and the list query succeeded. Handle unavailable lists, errors, pagination, and unsupported paid reactions as described in section 5. At the time of this live follow-up no production correction had been implemented; the subsequent worktree implementation is described in section 8.

## 8. Reviewed v1 correction: explicit candidate refinement (superseded on 2026-10-18)

The user accepted incomplete candidate coverage for digest maxima: retrieve the
24-hour history, select messages reporting positive snapshot reactions, and refine
only those candidates. The maximum is among successfully refined candidates;
messages with missing metadata may remain unobserved.

Implemented `telegram.message.reactions` with input `{chatId, messageIds,
includeBreakdown?}` (1–100 unique IDs, default breakdown false) and the separate
`telegram.reactions.read` Capability. Ordinary message/history snapshot behavior
is unchanged. A batch returns `{chatId, paidReactionsIncluded: false, results}`;
each result is success with `messageId`, `totalCount`, and optionally `reactions`,
or failed with `messageId`/`error` and no fabricated zero. Existing history grants
are not expanded; Runtime must separately authorize the new Capability.

Totals-only mode reads `total_count` with `limit: 1`. Detail mode collects complete
pages and returns the existing emoji/custom emoji aggregate shape. Concurrency is
bounded at four candidates; errors, incomplete/changing/malformed pages, repeated
entries/cursors, or exceeding 100 pages produce unknown failure for that candidate.
Saved Messages/tags are excluded; paid reactions are explicitly unsupported.
No identities/cursors escape to public results or diagnostics; no storage,
background work, view/read-state changes or send operations are introduced.

Validation: 111 deterministic tests passed (102 unit, 4 component, 4 plugin,
1 package); typecheck, context validation, topology and diff checks passed.
ESM validation remained non-zero; a comparison against an isolated unchanged
HEAD v1 produced the same 55 type-map/JSDoc violations with no new violations.
The earlier live test validates the TDLib method and missing-metadata diagnosis;
the new public batch operation has deterministic DI/public-handler coverage but
has not been deployed or accepted against the production Runtime.

## 9. Local 24-hour follow-up and accepted contract change (2026-10-18)

A trusted local invocation of the installed DI-resolved Desk scanned 193 messages from one supergroup in a 24-hour window. Separate reaction lists succeeded for 39 messages; 38 of those messages had no reaction metadata in the first history snapshot. Later runs exposed snapshot metadata for 38 of the 39 successful messages, while the refined ranking remained stable. This observation does not establish which background cache/update event changed the snapshots. The remaining 154 list reads returned `400 MSG_ID_INVALID`; their counts remain unknown. Paid reactions were excluded. The provisional fifth-message cutoff contained a tie, giving six included messages.

The Owner approved replacing the former candidate-filter workflow: both history and individual message reads must exclude reactions, and reactions must be read explicitly. For per-message errors, the approved representation is `status: failed`, `totalCount: -1` and a safe error, not zero. The exact initial cache cause remains unproven. See the canonical [architecture decision](../ctx/docs/architecture/decisions.md) and [consumer migration](../skills/pde-desk-telegram/references/reactions-migration.md).

### Change issue: reaction-only public facts

- Capability/resource/inputs: existing `telegram.message.reactions` / `telegram.reactions.read`, bounded selected message IDs in one explicit chat; message/history inputs unchanged.
- Public outputs: remove cached snapshot reaction fields and obsolete snapshot type aliases; failed reaction items gain the mandatory unknown sentinel while successful counts and optional non-paid breakdowns keep their meaning.
- Authority/security: Runtime authorization remains required in deployment; trusted local diagnostics are not a Client bypass. No credentials, reactor identities, offsets or new grants are exposed.
- Side effects/idempotency: read-only provider requests; no send, reaction mutation, read/view-state changes, background work or durable Desk store. Repeated reads can observe changed server state and are not an atomic snapshot.
- Failure modes: malformed, incomplete, unavailable and changing lists remain explicit failures with -1 and no breakdown. Whole-operation errors retain their envelope. Checking all IDs cannot prove completeness while any fail.
- Verification: adapter/service/schema/type and real-DI fake-provider tests prove exclusion of populated reaction snapshots, explicit breakdown privacy, confirmed zero versus failed -1, and rejection of invalid status/count combinations. Live provider limitations are evidence, not converted into passing assertions.

This supersedes section 8's accepted snapshot-based candidate selection. Earlier sections remain historical investigation evidence; their old output shapes and acceptance expectations are not the current contract.
