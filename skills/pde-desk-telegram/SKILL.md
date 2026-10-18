---
name: pde-desk-telegram
description: Use when integrating, configuring, testing, reviewing, or extending the @flancer32/pde-desk-telegram TeqFW package, including its public Desk facade, trusted local Telegram setup, operation contracts, or package-owned guidance.
---

# Personal Digital Embassy Telegram Desk

Use this skill for this package only.
The consuming PDE SDK, Runtime documentation, installed package source, metadata, and tests decide current integration.
This skill describes a Telegram Desk boundary; it does not define Person/Client authentication, OAuth, Delegation storage, audit, or Runtime enforcement.

## Package Boundary

The package exposes a Telegram Desk, not an MCP tool or authorization service.
In deployed PDE integration, Runtime validates Client access, establishes trusted Client context, selects one authority layer, then enforces this Desk's authorization decision before calling an Operation handler.
The public DI facade is usable by trusted hosts and tests; direct local invocation is not Runtime-enforced external protocol access.

Telegram account selection is private Desk configuration. It is not Client identity, an OAuth token, Delegation, or secret credential and never appears in an SDK Operation request.

## Apply

1. Inspect installed `package.json`, `types.d.ts`, source, and tests before relying on a version-sensitive component token, descriptor, configuration key, CLI command, or dependency range.
2. Resolve only `Pde_Desk_Telegram_Api_Desk$` through a TeqFW DI host that discovered package namespace metadata. Register `desk.contribution()` atomically. It publishes Operations, Capabilities, and `authorize`; handlers receive `input` only.
3. Keep Telegram credentials, login codes, 2FA values, authorization keys, TDLib database/files state, and production identifiers out of operation input, results, logs, prompts, fixtures, and source control.
4. Use the package-owned `/desk/telegram/` page and editor only through the selected Runtime's published resource-aware Desk web boundary. In `@flancer32/pde-runtime`, `/desk/**` and `/api/v1/desk/**` are protected before Desk handlers run; a handler orders itself after `Pde_Runtime_Web_Handler_DeskGuard` and consumes only the opaque `context.data.ownerSessionKey` for Principal setup APIs. Do not resolve or implement a human guard. This is Telegram setup, not Person login, OAuth Client authorization, or a delegated Capability.
5. Register the bounded `telegram.messages.send` web component through `Pde_Runtime_Web_DelegationEditorRegistry$` during lifecycle startup after registering the SDK Desk contribution. The component receives only Runtime's opaque configuration session, lists safe chat labels, and submits selected IDs to the narrow Runtime completion service. Do not put editor metadata in the SDK descriptor or accept Client/Capability values from the browser.
6. Preserve the send-outcome boundary: a timeout or Bot API network failure after dispatch is `uncertain`, never evidence to resend automatically.

## Explicit Reaction Refinement

`telegram.message.reactions` accepts bounded selected IDs under a separately
granted `telegram.reactions.read` Capability. Default totals-only mode is for
cheap candidate comparisons; detail mode returns emoji/custom emoji aggregates.
History and individual message reads never return reactions. Obtain reactions
separately for every message in a ranking period. Failed items retain status/error
and have `totalCount: -1`; successful counts are non-negative and zero is confirmed.
Exclude unknowns from arithmetic and disclose incomplete coverage. Preserve paid
exclusion and include the whole fifth-message tie group. See consumer usage for
the exact shapes and [migration notes](references/reactions-migration.md) when
upgrading from snapshot reactions or failures without a total.

## Read by Task

- For host integration, operation data, configuration, CLI setup, and test selection, read [consumer usage](references/usage.md).
- For package changes, publication, skill maintenance, and host-side mounting, read [package maintenance](references/maintenance.md).
- For PDE-wide authority/access decisions, read consuming Runtime product and architecture documentation before changing this package.

Do not use this skill as TeqFW runtime discovery metadata; package `teqfw.fw.di.namespaces` metadata remains the integration mechanism.
