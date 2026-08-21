# Security Policy

Security issues involving credentials, session material, authentication or authorization bypass, unintended external actions, or duplicate side effects should not be disclosed in a public issue.

Until a dedicated disclosure channel is published, contact the repository owner privately through GitHub.

The core package invariant is that Telegram credentials and reusable Telegram session secrets remain in the trusted Desk/host boundary.
They must never be exposed to external Actors, Clients, AI assistants, model-visible context, or public operation contracts.
The Desk must also not provide a bypass around the consuming PDE Runtime's central authorization boundary.
