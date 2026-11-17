---
name: pde-desk-telegram
description: Understand and integrate the standalone PDE v3 Telegram Browser Desk and its Resource boundary.
---
# Telegram Browser Desk

This package implements a standalone PDE v3 Browser Desk. Historical versions are available on `v0.x`, `v1` and `v2`; do not integrate their SDK v1/PRT authority model into v3. Controlled tests exercise the application and Resource; real Telegram authentication, message delivery and live deployment remain unverified.

The application uses `@mtcute/web` in the browser and the public `@flancer32/pde-desk-api` Resource Adapter interface. Desk Web/Core own installation and identity, Office attachment, Gate trust, Consumer Access enrollment, Default Exposition, Policies, verification, routing and replay protection. Telegram Resource owns local client/session and credentials, configuration, Definitions, execution and Resource UI. Telegram setup is independent of Office attachment, Gate Trust and Consumer Access; none implicitly grants another.

The read Operations are `get_me`, `get_peer`, `find_peers`, `list_dialogs`, `list_messages`, `get_messages` and `search_messages`; state-changing text Operations are `send_text`, `edit_message`, `forward_messages` and `mark_read`. Only `get_me` is in Default Exposition; every other Operation requires a deliberate Desk Core Operation Policy grant. Authorization is by Operation Code. There is no per-chat, contact or message filter: an authorized Operation can access any peer available to the connected Telegram account. Discovery is account-wide. Messages are text projections with a `hasNonText` indicator; media and reaction facts are not returned. Search coverage is provider-dependent and not exhaustive. Forwarding inspects every source and rejects the batch if any message is missing, empty or has non-text content. Inspect `web/app/definition.mjs` for exact arguments and results.

Telegram configuration, status, reconnect, close, logout and data removal are in Resource Settings; Connect links to Settings. Restoration starts with the application without requiring a Settings visit. `npm start` uses the prebuilt browser bundle; use `npm run build:web` to rebuild it in a source checkout.

API ID/hash and session material are local to the effective browser storage context, accessible to scripts trusted there and not protected by a credential vault. Phone, login code and 2FA password are transient setup inputs, never Operations or diagnostics. Disconnect, disabling restoration, Telegram logout, clearing Resource storage and removing a Desk attachment have distinct effects. Installation does not guarantee uninterrupted background execution.

Each effect is dispatched once at Resource level; confirmed success requires a matching provider acknowledgment, except `mark_read`, whose awaited provider completion has no returned message object. An ambiguous result, timeout or lost response does not establish nonexecution. Never automatically resend or replay an effect; a Person may inspect Telegram and decide on a new request. The shared mtcute client uses `maxRetryCount: 2` and `floodSleepThreshold: 0`: internal transport calls can retry within that bound, while positive flood waits surface without sleeping. Send/forward requests retain their provider random IDs, while edit/read repeat the same target and values. Telegram documents random-ID deduplication for sending; this does not make an uncertain acknowledgment confirmed. See the [effect implementation report](../../ctx/assets/reports/issue-14-telegram-text-effects.md) and [Resource integration target](references/isolated-desks.md).

The browser owns the Telegram client and can stop operating when the browser closes or suspends the page. Installation does not provide an always-running background agent.

No live deployment, actual Telegram authorization or real message send is authorized without separate explicit human permission. Controlled tests do not establish these outcomes. Follow the repository README and current source for verified status; do not treat fixture results as live acceptance.
