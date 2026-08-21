---
name: pde-desk-telegram
description: Use when integrating, configuring, testing, reviewing, or extending the @flancer32/pde-desk-telegram TeqFW package, including its public Desk facade, trusted local Telegram authorization command, TDLib configuration, operation contracts, or package-owned agent guidance.
---

# Personal Digital Embassy Telegram PDE Desk

Use this skill for the installed package. Treat the consuming host's instructions,
architecture, policy, and installed package sources as authoritative for the
current integration; this skill describes the package boundary, not PDE policy.

The package provides a narrow identity-aware Telegram capability surface through
a public DI-resolved Desk facade. TDLib is the user adapter and Bot API is the
bot adapter; neither raw API is a Desk interface.

## Apply

1. Inspect the installed package's `package.json`, `types.d.ts`, source, and
   tests before relying on a version-sensitive component token, operation
   descriptor, configuration key, CLI command, or dependency range.
2. Resolve only `Pde_Desk_Telegram_Api_Desk$` through a TeqFW DI host
   that has discovered the package's `teqfw.fw.di.namespaces` metadata. Call
   `operations()` before selecting an operation. Shared descriptors expose
   `operationId`, schemas, and `handler(input, invocation)`; the invocation's
   `externalIdentity` is separate from operation input.
3. Keep Telegram credentials, login codes, 2FA values, authorization keys, and
   TDLib database/files state out of operation input, result values, logs,
   prompts, fixtures, and source control. Use separate TDLib state roots for
   Test DC and Production.
4. Use `pde:desk:telegram:authorize` only as trusted local session setup. It
   is not a Desk operation or Assistant-facing capability. Invoke it through
   the package-local TeqFW CLI and let the CLI own process status and shutdown.
5. Preserve the send-outcome boundary: a timeout or Bot API network failure after
   dispatch is `uncertain`, never evidence to resend automatically.

## Read by Task

- For host integration, Desk input/output, configuration, CLI setup, and test
  selection, read [consumer usage](references/usage.md).
- For package changes, publication, skill maintenance, and host-side mounting,
  read [package maintenance](references/maintenance.md).

For PDE-wide authority, authorization, runtime/desk boundaries, and other
shared PDE principles, apply `$pde-runtime-runtime`.

Do not use this skill as discovery metadata for the TeqFW runtime. The npm
package's DI and CLI metadata remain the runtime integration mechanism.
