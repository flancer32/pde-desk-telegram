# Package Maintenance

## Preserve the Boundary

Before adding/changing Telegram Capability, define inputs, Resource scope, external side effects, failure modes, idempotency expectations, and verification in approved documentation.
Do not use this package to invent PDE Owner authentication/Session, trusted Client identity, OAuth, Delegation, or global authorization.
Runtime owns those boundaries; this Desk executes only the Resource-specific behavior after Runtime authorization.

Keep `resourceConnection` as an opaque Owner Resource Connection selector.
Do not promote it to Client identity, a token, Delegation, or credential profile.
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

The current contact-reading Capability is `telegram.contact.list` over `telegram:contacts`. It is TDLib user-only, has no input, returns the canonical `{operation, status, result?, error?}` outcome, and its successful result contains stable user IDs and public profile fields. Chat-reading Capabilities are also TDLib user-only: list/search declare `telegram:chat:*`; get/history declare exact chat Resources. Runtime may match a get/history/send Resource against exact `telegram:chat:<chatId>` or `telegram:chat:*`; longer terminal-star runs are Runtime-wide Resource-mask policy, never Desk logic. Keep the chat DTO to `{chatId, type, title}` and history to normalized message fields/cursor; do not expose phone numbers, raw TDLib objects, or private session data.
