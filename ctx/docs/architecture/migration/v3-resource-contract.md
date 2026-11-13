# Telegram Resource v3 Contract

- Path: `ctx/docs/architecture/migration/v3-resource-contract.md`
- Changed: `20261113`

This is the accepted target for implementation, not evidence that current source already satisfies it. [Product scope](../../product/overview.md), [architecture](../overview.md), [migration map](v3-baseline.md), and `pde-desk-api/types.d.ts` govern scope and the public boundary.

## Session lifecycle

Resource application startup creates the Session and starts controlled restoration when saved intent and browser facilities permit; Settings visibility does not control initialization. A missing configuration, failed restoration, unauthorized account, unavailable Web Lock or Telegram transport does not block Desk initialization or alter Desk identity, attachments, trust or Policies. Report status through Resource UI without provider objects, credentials or login input. Restore uses the same Session as Operations. Own at most one client per effective storage context; retain the origin Web Lock for its lifetime, detach before destroying the client and fence stale asynchronous results. Do not queue operations while disconnected.

Local API ID/hash and mtcute session stay in the Resource browser storage context. Same-context trusted scripts can read this data; it is not an encrypted credential vault. Phone/code/2FA inputs are transient. Connection teardown, disabling saved reconnect intent, Telegram logout, clearing local Resource data and detaching Office are separate actions: ordinary termination preserves saved intent and session; explicit Close Connection disables automatic restoration and closes the client without Telegram logout; logout requests Telegram revocation and disables restoration; data removal clears local Resource stores independently of Desk state. No client is restored or automatically authorized after explicit Close until the Person reconnects. Honest UI must distinguish failed provider logout from confirmed logout.

## Common Definition rules

The Adapter supplies one Operation per stable code. Each Definition has format `urn:pde:definition:json-schema:1`, title, meaningful description, inputSchema and outputSchema using `$schema: https://json-schema.org/draft/2020-12/schema`. All objects below have `additionalProperties: false`. Each output schema describes only `execution-success` data, not an outcome envelope. Read Operations have `annotations: {readOnlyHint: true, openWorldHint: true}`; send has `{readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: true}`. Hints are descriptive and never authorize or ensure retries. Default Exposition contains only `get_me`; no per-chat Policy restriction is offered.

Use the following schema vocabulary; each named schema is expanded or included via valid local `$defs`/`$ref` in its Definition:

- `chatId`: string, 1–17 characters; canonical signed nonzero decimal integer, no leading zero or plus sign, within JavaScript safe integer range. Validate canonical form and numeric range in code before provider interaction.
- `userId`: positive canonical decimal string within JavaScript safe integer range, max 16 characters.
- `messageId`: positive canonical decimal string, max 10 characters, numeric value at most 2147483647.
- `identity`: object required `userId`, optional `firstName`, `lastName`, `username` strings max 256 code points.
- `chat`: object required `chatId`, `kind`, `title`; `kind` enum `user`, `group`, `supergroup`, `channel`, `gigagroup`, `monoforum`, `community`; title string max 256 code points.
- `message`: object required `messageId`, `chatId`, `date`, `text`; date string max 32 characters and UTC ISO format; text string max 4096 code points. No media payloads, access hashes, raw provider objects or reaction data.

JSON Schema bounds and semantic validation must agree; schema cannot express all canonical numeric and Unicode rules, so validate them explicitly. Invalid input must be rejected before any Telegram interaction. Never return raw provider errors or authorization material.

| Code / description | Input object | Success data object |
| --- | --- | --- |
| `get_me`: current authorized Telegram account identity | No properties | `identity` |
| `search_contacts`: account-wide discovery by Unicode name or username; repeat calls can enumerate contacts | Required `query` string, trimmed length 2–100 Unicode code points; optional integer `limit` 1–20, default 10 | Required `contacts`: array of `identity`, max 20; preserve provider order |
| `get_chat`: retrieve a chat or private peer available to the account | Required `chatId` | `chat` |
| `list_chats`: account-wide discovery including pinned and archived dialogs | Required integer `limit` 1–20; optional `cursor` string length 36 | Required `chats`: array of `chat`, max 20; optional `nextCursor` string length 36 |
| `get_chat_history`: bounded text-only history with no reaction claims | Required `chatId`, integer `limit` 1–10; optional `beforeMessageId` | Required `messages`: array of `message`, max 10, descending IDs; optional `nextBeforeMessageId` |
| `send_message`: send plain text to any chat available to the account; ambiguity must not cause automatic resend | Required `chatId`, `text` string 1–4096 characters | Required `chatId`, `messageId` on confirmed acknowledgment |

Search validates well-formed Unicode and rejects control characters after trimming; matches case-insensitively after NFKC normalization against first/last/full name and username, optionally prefixed `@`. Search exposes no phone, access hash or additional persistent contacts list. Chat cursors are opaque local handles, expire with the Session and are bounded to 64 retained pages; no provider offset or access hash leaves the Resource. A full page may produce a continuation even if the next page is empty. Descriptions explicitly identify account-wide discovery and the absence of chat-level filtering.

## Execution and evidence

Input validation or unavailable Session before interaction returns `not-executed` with Desk origin and `effects: none`, with a safe meaningful reason. Successful reads return `execution-success` with Desk origin and `effects: none`; provider/read projection failures return an explicit `execution-error` with sanitized evidence and do not disturb Desk lifecycle. A read is not a send. Effects are never claimed absent merely because an exception occurred.

Validate send before dispatch and refuse an unavailable client before dispatch. Call `sendText` once per accepted Resource execution, without a queue or second automatic Resource call. A matching Telegram acknowledgment with valid message ID, chat and text yields `execution-success`, Desk origin, `effects: confirmed` and the success data above. An exception, rejection, missing or malformed acknowledgment, teardown or uncertain completion after the call begins yields `unknown-outcome` with `effects: unknown` or `possible`; it must not assert no effect. Explain that the Person may inspect history and decide manually whether to send again. No upstream timeout, lost reply or cancellation proves nonexecution; Gate owns timeout and may stop waiting while Resource continues. Session teardown can stop its client but cannot turn an in-flight ambiguous send into nonexecution.

`ExecutionContext.invocationId` is correlation only. Desk Core owns replay rejection; the old 128-ID Session registry, v1 deadline and cancellation assumptions are not v3 contract requirements. No extra PDE replay subsystem or cross-restart replay is introduced.

## mtcute source evidence

The npm `@mtcute/core@0.32.3` archive's `highlevel/methods/messages/send-text.js` generates one `randomId` per `sendText` call and includes it in `messages.sendMessage`. `network/network-manager.js` can repeat the same message on data-center migration or auth re-export; this is provider transport behavior, not a second Resource `sendText` call. `sendText` can fail during preparation, provider request or later response processing, so a generic rejection cannot prove no send. The source inspection does not prove Telegram's live behavior or exactly-once delivery. Recheck this evidence when changing mtcute versions.
