---
name: pde-desk-telegram
description: Use when integrating, configuring, testing, reviewing, or extending the @flancer32/pde-desk-telegram TeqFW package, including its public Desk facade, trusted local Telegram setup, operation contracts, or package-owned guidance.
---

# Personal Digital Embassy Telegram Desk

Use this skill for this package only.
The consuming PDE Runtime's product/architecture documentation, installed package source, package metadata, and tests decide the current integration.
This skill describes a Telegram Desk boundary; it does not define PDE Owner authentication, external Actor/Client authentication, OAuth, grants, or policy.

## Package Boundary

The package exposes a Telegram Desk, not an MCP tool or authorization service.
In a deployed PDE integration, Runtime must authenticate external identities and make the central Owner-controlled Grant/Policy decision before it calls a Desk operation.
The current public DI facade is usable by trusted hosts and tests, so do not mistake direct local invocation for a policy-enforced external protocol path.

`externalIdentity` is the current non-secret Owner resource-connection selector.
It is not an Actor, Client, Grant, OAuth identity, or secret credential.

## Apply

1. Inspect the installed `package.json`, `types.d.ts`, source, and tests before relying on a version-sensitive component token, descriptor, configuration key, CLI command, or dependency range.
2. Resolve only `Pde_Desk_Telegram_Api_Desk$` through a TeqFW DI host that discovered the package namespace metadata. Call `operations()` before selecting an operation. Descriptors expose `operationId`, schemas, and `handler(input, invocation)`.
3. Keep Telegram credentials, login codes, 2FA values, authorization keys, TDLib database/files state, and production identifiers out of operation input, results, logs, prompts, fixtures, and source control.
4. Use `pde:desk:telegram:authorize` only as trusted local Telegram-session setup. It is not a Desk operation, an Owner-login mechanism, or an external Actor/Client authentication flow.
5. Preserve the send-outcome boundary: a timeout or Bot API network failure after dispatch is `uncertain`, never evidence to resend automatically.

## Read by Task

- For host integration, operation data, configuration, CLI setup, and test selection, read [consumer usage](references/usage.md).
- For package changes, publication, skill maintenance, and host-side mounting, read [package maintenance](references/maintenance.md).
- For PDE-wide authority and access decisions, read the consuming Runtime's product and architecture documentation before changing this package.

Do not use this skill as TeqFW runtime discovery metadata; the package's `teqfw.fw.di.namespaces` metadata remains the integration mechanism.
