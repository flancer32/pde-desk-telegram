# Package Maintenance

## Preserve the Boundary

Before adding/changing Telegram Capability, define inputs, Person-configured Permission shape, external side effects, failure modes, idempotency expectations, and verification in approved documentation.
Do not use this package to invent PDE Person authentication/Session, trusted Client identity, OAuth, Delegation storage, or Runtime enforcement.
Runtime owns those boundaries; this Desk owns Capability/Permission semantics and decides whether a concrete input is allowed.

Keep Telegram connection selection private to this Desk.
Do not promote it to Client identity, a token, Delegation, credential profile, or SDK contract.
Do not add an authentication/authorization bypass for MCP, CLI, tests, or direct host invocation.

## TeqFW and Contract Discipline

Verify package metadata and installed sources before changing TeqFW DI tokens, CLI IDs, lifecycle behavior, dependencies, or cfg semantics.
Use `teqfw.fw.di.namespaces` metadata for discovery and `Pde_Desk_Telegram_Api_Desk$` for public Desk access.
Keep shared generic PDE types in `@flancer32/pde-sdk`; do not import Runtime internals or duplicate its contracts.

## Security and Tests

Keep Telegram API credentials, TDLib state, login codes, 2FA values, authorization keys, and test tokens out of requests, outputs, logs, prompts, fixtures, and Git.
Preserve deterministic send outcomes: after uncertain dispatch, do not retry automatically.
Run relevant deterministic checks before real Telegram integration/acceptance; report a skipped real test as unexecuted.

Keep this skill version-matched to its package: update it when public tokens, operation contracts, configuration, CLI behavior, security boundaries, or verification guidance change.

The current contact-reading Capability is `telegram.contacts.read`. It is
TDLib-user-only, has no input, returns the canonical
`{operation, status, result?, error?}` outcome, and its successful result
contains stable user IDs and public profile fields. Chat-reading Capabilities
are also TDLib-user-only. Keep the chat DTO to `{chatId, type, title}` and
history to normalized message fields/cursor; do not expose phone numbers, raw
TDLib objects, or private session data.
