# Changelog

## [Unreleased]

### Added

- Owner-only server-rendered Telegram QR setup at `/desk/telegram/`, with
  protected SSE state updates and a one-time TDLib 2FA continuation.
- Server-side QR encoding with no external QR service.

### Removed

- The interactive CLI phone/code/email/registration authorization flow.

### Security

- Telegram QR links/tokens, 2FA passwords, API credentials, Owner-session data,
  login codes, and private TDLib paths/state remain trusted-server secrets.
  QR lifetime is not guaranteed before acceptance measurement.

## [0.1.0] - YYYY-MM-DD - notes

### Added

- ...
