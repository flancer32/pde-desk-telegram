# Product Scope

- Path: `ctx/docs/product/overview.md`
- Changed: `20261014`

Telegram Resource integration and account setup. Telegram setup/restore, identity, contact discovery, bounded chat/history reads and text sending are separate from grants. Account-wide discovery requires independent explicit authority and never grants follow-up read/send. Login code/password are transient setup only. Browser restart restores saved desired connection intent when facilities permit; it cannot preserve a live socket through shutdown.

This package enables the Person-controlled workflow within its scope. Registration, attachment, technical support and execution availability do not grant Resource access. Hub storage/setup of Telegram secrets, mandatory browser PRT, mtcute internals in Hub, login secrets as Operations are excluded.

Global meaning belongs to [pde-desk-telegram target allocation](https://github.com/flancer32/pde-skill/blob/main/skills/pde-skill/references/desk/pde-desk-telegram.md); package-private target design is [architecture overview](../architecture/overview.md). Public integration uses package `skills/` when available. Retained implementation contracts are identified separately and do not certify the architectural target.
