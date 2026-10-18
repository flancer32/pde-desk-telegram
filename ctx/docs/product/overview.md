# Product Scope

- Path: `ctx/docs/product/overview.md`
- Changed: `20261018`

Telegram Resource integration and account setup. Telegram setup/restore, identity, contact discovery, bounded chat/history reads and text sending are separate from grants. Account-wide discovery requires independent explicit authority and never grants follow-up read/send. Login code/password are transient setup only. Browser restart restores saved desired connection intent when facilities permit; it cannot preserve a live socket through shutdown.

This package enables the Person-controlled workflow within its scope. Registration, attachment, technical support and execution availability do not grant Resource access. Hub storage/setup of Telegram secrets, mandatory browser PRT, mtcute internals in Hub, login secrets as Operations are excluded.

Global meaning belongs to [pde-desk-telegram target allocation](https://github.com/flancer32/pde-skill/blob/main/skills/pde-skill/references/desk/pde-desk-telegram.md); package-private target design is [architecture overview](../architecture/overview.md). Public integration uses package `skills/` when available. Retained implementation contracts are identified separately and do not certify the architectural target.

## Message and Reaction Facts

History and individual message content reads must not expose reaction aggregates or reaction-presence flags. Reactions require a separately declared and authorized read operation. This prevents consumers from mistaking incomplete provider snapshots for complete evidence of reaction presence or absence.
For a full-period ranking, the consumer must request reaction facts for every message in that period, preserve unknown failures, and include all messages tied with the fifth message's reaction count. Failed reads are not zeros and incomplete coverage must remain explicit.
The current browser implementation exposes content-only `get_chat_history`; it does not yet declare a reaction-read operation or an individual message-get operation. This policy does not claim either operation is available.
