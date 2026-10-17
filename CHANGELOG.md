# Changelog

## [Unreleased]

### Added

- Explicit TDLib user-only `telegram.message.reactions` batch operation under a
  separate `telegram.reactions.read` Capability. Read non-paid totals cheaply or
  request complete emoji/custom emoji breakdowns, preserving per-message failures
  as unknown. History/message snapshot behavior is unchanged.

- Optional boolean `disableLinkPreview` on `telegram.message.send` for TDLib and Bot API, exposed in the public PDE/MCP input schema independently of text formatting.

- Optional aggregate emoji, custom emoji, and paid reactions in `telegram.chat.history` and `telegram.message.get`, without reactor identities.

- Optional Telegram text entities and Markdown/HTML parse modes for message sending, including Unicode-safe spoiler ranges.
- Person-protected server-rendered Telegram QR setup at `/desk/telegram/`, with
  protected SSE state updates and a one-time TDLib 2FA continuation.
- Server-side QR encoding with no external QR service.

### Fixed

- Fill history pages across short TDLib batches up to the requested limit or empty exhaustion, and use an exclusive `offset: 0` cursor with duplicate/progress validation.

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
