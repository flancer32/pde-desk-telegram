# Issue #11: Canonical Telegram models and mtcute Client Port

## Implementation

- `src/Telegram/Models.mjs` converts mtcute's marked numeric user, basic-group and channel IDs to canonical peer IDs, and projects identity, peers, dialogs and messages to plain bounded objects.
- `src/Telegram/MtcuteClientPort.mjs` provides connected identity, exact peer resolution, one bounded dialog page and one bounded history page. Provider objects remain private to the port.
- `src/Session.mjs` exposes the port only for the attached browser client and invalidates it when the session detaches.
- `test/unit/MtcuteClientPort.test.mjs` exercises the focused synthetic paths.

## Provider evidence and limits

The installed `@mtcute` declarations and implementation expose marked peer IDs through `Chat.id`, `User.id`, and the peer utilities. Marked IDs keep user IDs positive, basic group IDs negative, and channel IDs negative with the channel marker. The port passes the numeric marked ID to `getUser` for users or `getChat` for groups/channels; the inspected implementations resolve through `resolvePeer`/`resolveUser`, which can use the client's private peer storage. An ID absent or inaccessible there fails at the provider boundary. Provider failures are replaced with a sanitized port error; access hashes and SDK error objects are never returned.

`Message.text` provides the text/caption; absent text projects as null, while an empty string remains empty. `Message.media` indicates recognized non-text content, and raw media presence covers provider media constructors the high-level parser does not recognize. Only the resulting boolean is projected. `Message.sender` and `Message.replyToMessage` provide the projected relationships, and `Message.date` provides the timestamp. Unsupported peer kinds or IDs outside the safe numeric mapping fail fast. This slice does not verify real-account resolution, server-side dialogs/history, or live Telegram acceptance.

## Verification

- `node --test test/unit/MtcuteClientPort.test.mjs` — 5 tests passed.
- `npm run typecheck` — passed.
- Public Operation catalog, Definitions, dependency manifests, and live deployment were not changed.

The commit and issue completion links are recorded in the issue thread after the changes are committed.
