# Contributing

This experimental package is a Telegram Desk for Personal Digital Embassy.
Before a substantial change, describe the Capability, Resource scope, side effects, failure modes, idempotency expectations, and security boundary in an issue.

Do not use a Desk change to invent PDE Person authentication/Session, trusted Client identity, OAuth, Delegation, or global authorization.
Those belong to the consuming Runtime.
The Desk must never expose Owner/external-system credentials, login codes, sessions, or other secrets to a Client, AI-visible context, or source control.

New Capabilities should be explicit, bounded, testable, and compatible with central Runtime authorization.

Telegram QR links/tokens and 2FA passwords are authentication secrets. Do not
place them, API credentials, login codes, TDLib paths, Owner-session data, or
reusable TDLib state in browser assets, URLs, logs, audit records, JSON, SSE,
fixtures, or documentation examples. QR lifetime is an acceptance measurement,
not a documentation guarantee.
