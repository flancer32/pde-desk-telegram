# Issue #14: Telegram Text Effects

Resolver: `flancer32/pde-desk-telegram`. Issue: https://github.com/flancer32/pde-desk-telegram/issues/14.

## Delivery

Implemented `send_text`, `edit_message`, `forward_messages` and `mark_read` through the existing Session, mtcute Client Port and Resource Adapter. The exact public catalog now contains eleven Operations; `get_me` remains the sole Default Exposition. Definitions are closed JSON Schema 2020-12 objects. Effect annotations set `readOnlyHint: false` and `idempotentHint: false`; only `edit_message` is marked potentially destructive.

Inputs are validated before Resource interaction. Forwarding resolves both peers and inspects every requested source before one provider invocation; missing, uninspectable and non-text messages (including messages with captions and media) reject the batch. The Resource never retries a dispatched effect. A matching send/edit acknowledgment, a complete matching-target forward response, or completion of the awaited read-history method yields confirmed success. Explicit Telegram RPC client rejections in the definitive request-error classes are reported as `execution-error`; uncertain transport/provider failures after dispatch, partial forwarding, and unverifiable acknowledgments yield `unknown-outcome`. An outcome contains no raw error or message text.

## Installed client behavior inspected

The inspection was against the dependency sources present after `npm update`; no literal package version is used as a project requirement.

| Method | Source and behavior relevant to this slice |
| --- | --- |
| `sendText(chatId, text, {replyTo?})` | `node_modules/@mtcute/core/highlevel/methods/messages/send-text.js`: normalizes text and send parameters, resolves the peer/reply, creates one random ID, calls `messages.sendMessage`, and returns a `Message` synthesized from a short acknowledgment or extracted from returned updates. |
| `editMessage({chatId, message, text})` | `node_modules/@mtcute/core/highlevel/methods/messages/edit-message.js`: resolves `chatId`, calls `messages.editMessage`, then returns a `Message` extracted from the update. The Resource checks peer, message ID and requested text. |
| `forwardMessagesById({toChatId, fromChatId, messages})` | `node_modules/@mtcute/core/highlevel/methods/messages/forward-messages.js`: resolves both peers, creates one random ID per source, makes one `messages.forwardMessages` call, then returns new message updates. The returned array can be partial; the Resource accepts only the requested count and target peer. |
| `readHistory(chatId, {maxId})` | `node_modules/@mtcute/core/highlevel/methods/messages/read-history.js`: resolves the peer and awaits `channels.readHistory` or `messages.readHistory`; its public result is `Promise<void>`. Completion confirms the provider method completed, not a separate user-interface observation. |
| Retry middleware | `node_modules/@mtcute/core/network/middlewares/default.js`, `flood-waiter.js`, `internal-errors.js` and `node_modules/@mtcute/core/network/network-manager.js`: default calls use flood-wait and internal-error middleware. Flood-wait handling stores waits, sleeps only within its default 10-second threshold and permits five retries; the internal-error handler defaults to an unbounded retry count with a one-second delay. Both retry the same middleware context. |

The high-level send and forward methods construct their random IDs before entering `client.call`, so internal retries reuse the IDs. Telegram's [send method](https://core.telegram.org/method/messages.sendMessage), [forward method](https://core.telegram.org/method/messages.forwardMessages) and [update guidance](https://core.telegram.org/api/updates) define random IDs as duplicate-send protection and describe server deduplication. This is provider protection for those requests, not proof that a lost acknowledgment was received. Edit retries target the same peer/message/text; read-history retries target the same peer/max ID. The Resource does not claim exactly one provider transport attempt or success from a method invocation alone.

## Evidence and limits

- Only synthetic provider objects are used. No Telegram login, message delivery, read-state change or LIVE deployment was attempted.
- Forward preflight and each effect use the existing attached client; no client instance, policy layer, transport protocol or production dependency was added.
- Source inspection shows forwarding preflight and dispatch are separate Telegram calls; Telegram may change source availability between them and forwarding may be partially acknowledged. Such cases are reported as unknown, with no batch retry.
- `mark_read` exposes only awaited method completion because mtcute returns `void`; no stronger server-side state claim is made.
- Slice 5's focused browser verification remains separate.

## Verification

- `npm update` — completed as requested; one installed package changed, no tracked dependency manifest or lockfile changed.
- Focused Adapter, Session, mtcute port and Desk composition checks — passed (18 tests).
- `npm test` — passed: 20 unit tests, 30 browser tests, 3 composition tests and 1 package test (54 total).
- `npm run typecheck` — passed.
- `npm run build:web` — passed.
- `git diff --check` — passed.
- `adsm-ctx validate .` — passed; context schema 0.8, zero errors and warnings.
- `teqfw-esm-validator web/resource/MtcuteClientPort.mjs` — not clean for this module architecture: it reports the existing exported-class prototype methods/static imports, plus generic TeqFW module-top-block requirements. This package uses native ESM classes and static imports; the validator profile is not a project gate.
- No `check:topology` or `check:esm` npm scripts are declared by this project.

The checks use synthetic clients and do not establish live Telegram behavior, browser authorization or deployment readiness.
