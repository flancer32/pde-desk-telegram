---
name: pde-desk-telegram
description: Understand and integrate the standalone PDE v3 Telegram Browser Desk and its Resource boundary.
---
# Telegram Browser Desk

This package implements a standalone PDE v3 Browser Desk. Historical versions are available on `v0.x`, `v1` and `v2`; do not integrate their SDK v1/PRT authority model into v3. Controlled tests exercise the application and Resource; real Telegram authentication, message delivery and live deployment remain unverified.

The application uses `@mtcute/web` in the browser and the public `@flancer32/pde-desk-api` Resource Adapter interface. Desk Web/Core own installation and identity, Office attachment, Gate trust, Consumer Access enrollment, Default Exposition, Policies, verification, routing and replay protection. Telegram Resource owns local client/session and credentials, configuration, Definitions, execution and Resource UI. Telegram setup is independent of Office attachment, Gate Trust and Consumer Access; none implicitly grants another.

The read-only Operations are `get_me`, `get_peer`, `find_peers`, `list_dialogs`, `list_messages`, `get_messages` and `search_messages`; only `get_me` is in Default Exposition. Authorization is by Core Operation Policy Code. There is no per-chat, contact or message filter: an authorized read can access any peer available to the connected Telegram account. Discovery is account-wide. Messages are text projections with a `hasNonText` indicator; media and reaction facts are not returned. Search coverage is provider-dependent and not exhaustive. Inspect `web/definition.mjs` for exact arguments and results.

Telegram configuration, status, reconnect, close, logout and data removal are in Resource Settings; Connect links to Settings. Restoration starts with the application without requiring a Settings visit. `npm start` uses the prebuilt browser bundle; use `npm run build:web` to rebuild it in a source checkout.

API ID/hash and session material are local to the effective browser storage context, accessible to scripts trusted there and not protected by a credential vault. Phone, login code and 2FA password are transient setup inputs, never Operations or diagnostics. Disconnect, disabling restoration, Telegram logout, clearing Resource storage and removing a Desk attachment have distinct effects. Installation does not guarantee uninterrupted background execution.

A send must be dispatched once at Resource level; provider acknowledgment is needed for success. An ambiguous result, timeout or lost response does not establish that the message was not sent. Never automatically resend or replay it; a Person may inspect history and decide on any new request. Gate owns the Invocation timeout; its expiry does not cancel Resource execution. See [Resource integration target](references/isolated-desks.md).

No live deployment, actual Telegram authorization or real message send is authorized without separate explicit human permission. Controlled tests do not establish these outcomes. Follow the repository README and current source for verified status; do not treat fixture results as live acceptance.
