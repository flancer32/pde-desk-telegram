---
name: pde-desk-telegram
description: Use when integrating, configuring, testing, reviewing, or extending the @flancer32/pde-desk-telegram TeqFW package, including its public Desk facade, trusted local Telegram setup, operation contracts, or package-owned guidance.
---

# Personal Digital Embassy Telegram Desk

Use this skill for this package only.
The consuming PDE Runtime's documentation, installed package source, metadata, and tests decide current integration.
This skill describes a Telegram Desk boundary; it does not define PDE Owner authentication/Session, trusted Client identity, OAuth, Delegation, or central authorization.

## Package Boundary

The package exposes a Telegram Desk, not an MCP tool or authorization service.
In deployed PDE integration, Runtime validates access token, establishes trusted Client context, and evaluates current Owner-controlled Delegation before calling a Desk operation.
The public DI facade is usable by trusted hosts and tests; direct local invocation is not Runtime-enforced external protocol access.

`resourceConnection` is the current non-secret Owner Resource Connection selector.
It is not Client identity, an OAuth token, Delegation, or secret credential.

## Apply

1. Inspect installed `package.json`, `types.d.ts`, source, and tests before relying on a version-sensitive component token, descriptor, configuration key, CLI command, or dependency range.
2. Resolve only `Pde_Desk_Telegram_Api_Desk$` through a TeqFW DI host that discovered package namespace metadata. Call `operations()` before selecting an operation. Descriptors expose `operationId`, schemas, and `handler(input, invocation)`.
3. Keep Telegram credentials, login codes, 2FA values, authorization keys, TDLib database/files state, and production identifiers out of operation input, results, logs, prompts, fixtures, and source control.
4. Use the package-owned `/desk/telegram/` page only through a Runtime-hosted Owner Session. It is Telegram setup, not Owner login, OAuth Client authorization, or a delegated Capability.
5. Preserve the send-outcome boundary: a timeout or Bot API network failure after dispatch is `uncertain`, never evidence to resend automatically.

## Read by Task

- For host integration, operation data, configuration, CLI setup, and test selection, read [consumer usage](references/usage.md).
- For package changes, publication, skill maintenance, and host-side mounting, read [package maintenance](references/maintenance.md).
- For PDE-wide authority/access decisions, read consuming Runtime product and architecture documentation before changing this package.

Do not use this skill as TeqFW runtime discovery metadata; package `teqfw.fw.di.namespaces` metadata remains the integration mechanism.
