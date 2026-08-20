---
name: alarisa-dcr-tool-telegram
description: Use when integrating, configuring, testing, reviewing, or extending the @flancer32/alarisa-dcr-tool-telegram TeqFW package, including its public Tool facade, trusted local Telegram authorization command, TDLib configuration, operation contracts, or package-owned agent guidance.
---

# Alarisa Telegram DCR Tool

Use this skill for the installed package. Treat the consuming host's instructions,
architecture, policy, and installed package sources as authoritative for the
current integration; this skill describes the package boundary, not DCR policy.

The package provides a narrow identity-aware Telegram capability surface through
a public DI-resolved Tool facade. TDLib is the user adapter and Bot API is the
bot adapter; neither raw API is a Tool interface.

## Apply

1. Inspect the installed package's `package.json`, `types.d.ts`, source, and
   tests before relying on a version-sensitive component token, operation
   descriptor, configuration key, CLI command, or dependency range.
2. Resolve only `Alarisa_Dcr_Tool_Telegram_Api_Tool$` through a TeqFW DI host
   that has discovered the package's `teqfw.fw.di.namespaces` metadata. Call
   `operations()` before selecting an operation. Shared descriptors expose
   `operationId`, schemas, and `handler(input, invocation)`; the invocation's
   `externalIdentity` is separate from operation input.
3. Keep Telegram credentials, login codes, 2FA values, authorization keys, and
   TDLib database/files state out of operation input, result values, logs,
   prompts, fixtures, and source control. Use separate TDLib state roots for
   Test DC and Production.
4. Use `dcr:tool:telegram:authorize` only as trusted local session setup. It
   is not a Tool operation or Assistant-facing capability. Invoke it through
   the package-local TeqFW CLI and let the CLI own process status and shutdown.
5. Preserve the send-outcome boundary: a timeout or Bot API network failure after
   dispatch is `uncertain`, never evidence to resend automatically.

## Read by Task

- For host integration, Tool input/output, configuration, CLI setup, and test
  selection, read [consumer usage](references/usage.md).
- For package changes, publication, skill maintenance, and host-side mounting,
  read [package maintenance](references/maintenance.md).

For DCR-wide authority, authorization, runtime/tool boundaries, and other
shared DCR principles, apply `$alarisa-dcr-runtime`.

Do not use this skill as discovery metadata for the TeqFW runtime. The npm
package's DI and CLI metadata remain the runtime integration mechanism.
