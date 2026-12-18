# Telegram Session Setup and Control Verification

- Path: `ctx/docs/verification/product/telegram-session.md`
- Changed: `20261218`

- Primary target: [product scope](../../product/overview.md#informed-telegram-setup-and-session-control)
- Related: [architecture](../../architecture/overview.md#live-session-evidence), [interface](../../architecture/interface-handoff.md#account-setup-and-verification-composition)

For human acceptance in an authorized environment, understand the risk disclosure and obtain application credentials; connect without Office and compare account identity. Observe the automatic live session check and compare the current metadata with the official Telegram app. Terminate that session in Settings → Devices, refresh the check without accepting stale success, then reconnect. Attach Desk to Office and execute `get_me` through an authorized AI Consumer. Record actual observations and any unavailable evidence separately. Real authorization and deployment require separate permission.

Controlled checks use local and Office-owned clients to observe:

- A fresh provider request after restored or newly connected readiness, no request while disconnected, one check per readiness episode, manual refresh and retry, and invalidation of late results. Check current-only projection and privacy, failed checks after success and absent or unconfirmed owners.
- Connected → provider-confirmed disconnect → disconnected → explicit Connect. Verify immediate local shutdown and cleanup independently of provider or Office response, blocked database and cleanup retry, distinct pending and confirmed revocation, preservation of unrelated PDE data, and previously disabled restoration across upgrade. Transport teardown remains a separate internal lifecycle behavior.
- A new Runtime starting while a prior remote owner remains alive after credential/session cleanup must neither restore nor join until explicit Connect. Failure to persist the non-sensitive intent marker must be reported.

Check existing login, Resource lifecycle and PDE authorization contracts. Fixtures do not prove live Telegram acceptance, official-app revocation, deployment behavior or uninterrupted operation. Record observations separately; repeat applicable checks after corrections.
