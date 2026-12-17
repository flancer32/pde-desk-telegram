# Telegram Session Setup and Control Verification

- Primary target: [product scope](../../product/overview.md#informed-telegram-setup-and-session-control)
- Related: [architecture](../../architecture/overview.md#live-session-evidence), [interface](../../architecture/interface-handoff.md#account-setup-and-verification-composition)

For human acceptance in an authorized environment, understand the risk disclosure and obtain application credentials; connect without Office and compare account identity. Observe the automatic live session check and compare the current metadata with the official Telegram app. Terminate that session in Settings → Devices, refresh the check without accepting stale success, then reconnect. Attach Desk to Office and execute `get_me` through an authorized AI Consumer. Record actual observations and any unavailable evidence separately. Real authorization and deployment require separate permission.

Focused controlled checks cover a fresh provider request, current-only projection and privacy, local and Office-owned session paths, failed check after success, stale result invalidation and truthful disconnection with absent or unconfirmed owner. Check existing login and Resource lifecycle and PDE authorization contracts. Fixtures do not prove live Telegram acceptance, official-app revocation, deployment behavior or uninterrupted operation.

Focused controlled checks cover automatic verification after restored and newly connected states, no request when disconnected, one check per readiness episode despite repeated notifications, manual refresh and retry, and invalidation of late results.

Focused controlled checks cover connected → provider-confirmed disconnect → disconnected → explicit Connect, unconfirmed disconnect without false success or data loss, and preservation of previously disabled restoration across upgrade. Transport teardown remains a separate internal lifecycle behavior.

Controlled disconnect checks cover local and Office-owned clients, confirmed revocation followed by teardown and removal of all Telegram-specific stores, unconfirmed revocation and explicit local-only recovery, confirmed revocation with failed cleanup and cleanup retry, and preservation of unrelated PDE data. A test fixture does not establish live Telegram revocation.
