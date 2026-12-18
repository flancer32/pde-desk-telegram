# Developer Orientation

- Path: `ctx/docs/ai-intro.md`
- Template Version: `20260623`
- Changed: `20261218`

This package is a standalone PDE v3 Browser Desk for a Person's Telegram account, used by that Person and authorized AI Consumers. It provides browser-local Telegram access through a Resource integrated with Desk Web; it is not a bot account or a Node Telegram client. Node.js serves the browser application; the Resource uses native ESM and mtcute in the browser.

Read [product scope](product/overview.md), [target architecture](architecture/overview.md), relevant environment/code records and the public package skill. Global allocation follows the canonical [Desk component](https://github.com/flancer32/pde-skill/blob/main/skills/pde-skill/references/components/desk.md) and [package architecture](https://github.com/flancer32/pde-skill/blob/main/skills/pde-skill/references/implementation/package-architecture.md).

Product/architecture overview owns the active local target. Historical designs and operational review artifacts are kept under `ctx/agent/` and are not declarative authority. They do not assign browser Desk authority to a monolithic PRT or make new APIs implemented. Preserve source-specific integration details when consuming existing package versions; design the target from public contracts and canonical owners.

Documentation-only maintenance changes no source, dependency or deployment unless explicitly requested. Package testing guidance establishes its stated scope only; no runtime readiness follows from documentation validation.
