# Contributing

This experimental package is a Telegram Desk for Personal Digital Embassy.
Before a substantial change, describe the capability, resource scope, side effects, failure modes, idempotency expectations, and security boundary in an issue.

Do not use a Desk change to invent PDE Owner authentication, external Actor/Client authentication, OAuth, Grants, or global authorization.
Those are consuming Runtime architecture concerns.
The Desk must never expose Owner/external-system credentials, login codes, sessions, or other secrets to an AI assistant, external Client, model-visible context, or source control.

New capabilities should be explicit, bounded, testable, and compatible with central Runtime authorization.
