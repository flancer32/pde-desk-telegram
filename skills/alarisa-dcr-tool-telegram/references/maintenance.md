# Package Maintenance

## Preserve the Contract

Before adding or changing a Telegram capability, define its Telegram inputs,
external side effects, failure modes, idempotency expectations, and verification
in the consuming project's approved product and architecture documentation.
Apply `$alarisa-dcr-runtime` for shared DCR authority, authorization, and
runtime/tool-boundary decisions. Do not use a Telegram package change to invent
a DCR protocol or authorization policy.

Keep the public Tool facade DI-resolved through
`Alarisa_Dcr_Tool_Telegram_Api_Tool$`. Keep source modules as native ESM
factories with explicit `__deps__` declarations. Keep raw TDLib behind the
adapter; do not make it a public Tool operation.

Keep CLI descriptors static in `package.json#teqfw.fw.cli.commands`. A CLI
lifecycle participant is declared through `teqfw.fw.cli.plugin`, exposes only
`onStartup()` and `onShutdown()`, uses ordinary DI dependencies, and leaves
Container setup, signals, shutdown orchestration, and process status to the
TeqFW CLI host.

Do not turn a public Tool operation into a CLI command without explicit product
and architecture approval. The existing authorization command is trusted local
setup only.

## Tests

Add deterministic unit coverage using a fake TDLib boundary for normal changes.
Preserve the separation between unit/plugin tests, real Test DC integration,
and explicit Production acceptance. Tests and fixtures must not expose
credentials, authorization data, or reusable session material.

For a message-changing capability, model terminal evidence precisely. In
particular, an uncertain external completion must never trigger an automatic
duplicate send.

## Skill and Publication

Keep this skill version-matched to its package: update it whenever public
tokens, operation contracts, configuration, CLI behavior, security boundaries,
or verification guidance change. Keep all linked skill files inside
`skills/alarisa-dcr-tool-telegram/`; do not link to the package repository,
host context, or external path.

The package `files` allowlist includes `skills`. Before publishing, inspect the
actual artifact with `npm pack --dry-run` and confirm this directory is present.
Do not add a postinstall hook or auto-mount the skill in a consuming host.

A host that wants version-aligned guidance may mount the installed skill:

```sh
mkdir -p .agents/skills
ln -s ../../node_modules/@flancer32/alarisa-dcr-tool-telegram/skills/alarisa-dcr-tool-telegram \
  .agents/skills/alarisa-dcr-tool-telegram
```

The host owns that link and may instead use its own global skill-discovery
mechanism.
