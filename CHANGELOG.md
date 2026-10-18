# Changelog

## Unreleased — contact search, browser pagination and reaction separation

- Explicitly document and regression-test the existing content-only history contract: provider reaction metadata never enters history, and schemas reject added reaction fields.
- Record the reaction-read separation policy and [profile-specific migration notes](skills/pde-desk-telegram/references/reactions-migration.md). The Node/TDLib v1 contract removes snapshot reactions and uses -1 for failed per-message reaction totals; browser main adds no reaction operation or sentinel to its existing history output.

- Add independently grantable `search_contacts` using browser-local mtcute contacts, Unicode name/username
  matching, bounded sanitized results and stale-account/Invocation refusal. Document enumeration risks.
- Convert Telegram dialog dates from seconds to mtcute offset milliseconds for `list_chats` continuation.
- Verify multi-page discovery with the pinned mtcute iterator and synthetic RPC responses.
- Add optional local page-counter diagnostics without Telegram data or cursor values.

## 0.2.0-dev.2

- Preserve browser-local reconnect intent across reload and shutdown; restore on setup-owner startup.
- Keep the Telegram client on transient identity-read failure; detach only for invalid authorization.
- Add fixed, secret-free connection lifecycle diagnostics and retain mobile setup presentation.

Browser migration follow-up: bounded `list_chats`, `get_chat`, `get_chat_history` and `send_message`;
chatId membership declarations, private session cursors, confirmed/uncertain results and replay refusal.
Live Telegram acceptance remains a separate human check.

## 0.2.0-dev.0 — PDE v2 browser migration foundation

- Preserve the previous package in branch `v0.x` at `73ab307b157a911b3e8fca541c9195ae39096390`.
- Start a browser-local SDK Desk API v1 Adapter with `telegram.get_me` and safe identity projection.
- Adapt the mtcute POC authorization callbacks and origin lock lifetime; no POC config server is published.
- Replace TDLib/legacy SDK runtime dependencies with public SDK Core/Desk and pinned mtcute web.
- Add deterministic SDK/DI, session, browser-profile and artifact verification and the staged migration plan.

## Historical PDE v1 changelog

# Changelog

## 0.2.0-dev.2

- Preserve browser-local reconnect intent across reload and shutdown; restore on setup-owner startup.
- Keep the Telegram client on transient identity-read failure; detach only for invalid authorization.
- Add fixed, secret-free connection lifecycle diagnostics and retain mobile setup presentation.

Browser migration follow-up: bounded `list_chats`, `get_chat`, `get_chat_history` and `send_message`;
chatId membership declarations, private session cursors, confirmed/uncertain results and replay refusal.
Live Telegram acceptance remains a separate human check.

## [Unreleased]

### Added

- Optional Telegram text entities and Markdown/HTML parse modes for message sending, including Unicode-safe spoiler ranges.
- Person-protected server-rendered Telegram QR setup at `/desk/telegram/`, with
  protected SSE state updates and a one-time TDLib 2FA continuation.
- Server-side QR encoding with no external QR service.

### Fixed

- Use the Runtime control-session endpoint and Person-facing terminology in Telegram QR setup.

### Removed

- The interactive CLI phone/code/email/registration authorization flow.

### Security

- Telegram QR links/tokens, 2FA passwords, API credentials, Person-session data,
  login codes, and private TDLib paths/state remain trusted-server secrets.
  QR lifetime is not guaranteed before acceptance measurement.

## [0.1.0] - YYYY-MM-DD - notes

### Added

- ...
