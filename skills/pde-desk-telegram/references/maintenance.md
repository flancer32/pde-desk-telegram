# Package Maintenance

## Preserve the Boundary

Before adding or changing a Telegram capability, define its inputs, resource scope, external side effects, failure modes, idempotency expectations, and verification in approved product/architecture documentation.
Do not use this package to invent PDE authentication, OAuth, Actor/Client identities, Grants, or global policy.

Keep the public Desk facade DI-resolved through `Pde_Desk_Telegram_Api_Desk$`.
Keep raw TDLib behind the adapter and do not make it a public Desk operation.
The consuming Runtime must place client-facing calls behind central authorization; a direct package facade exists for trusted composition and tests only.

Keep CLI descriptors static in `package.json#teqfw.fw.cli.commands`.
The existing authorization command is trusted local Telegram-session setup, not a PDE Owner or external-access login flow.

## Tests

Add deterministic unit coverage using a fake TDLib boundary for normal changes.
Preserve the separation between unit/plugin tests, real Test DC integration, and explicit Production acceptance.
Tests and fixtures must not expose credentials, authorization data, or reusable session material.

For a message-changing capability, model terminal evidence precisely.
An uncertain external completion must never trigger an automatic duplicate send.

## Skill and Publication

Keep this skill version-matched to its package: update it when public tokens, operation contracts, configuration, CLI behavior, security boundaries, or verification guidance change.
Keep linked skill files inside `skills/pde-desk-telegram/`; do not link to an external host path.

The package `files` allowlist includes `skills`.
Before publishing, inspect the artifact with `npm pack --dry-run` and confirm this directory is present.
Do not add a postinstall hook or auto-mount the skill in a consuming host.

A host may mount the installed skill under its own `.agents/skills` directory when it wants version-aligned guidance.
