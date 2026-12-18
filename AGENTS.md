# Telegram Browser Desk Repository

- Path: `AGENTS.md`
- Template Version: `20261114`
- Changed: `20261218`

The active target is the PDE v3 Browser Desk. Read `ctx/AGENTS.md`, `ctx/docs/filesystem.md`, then Product → Architecture → Environment → Code. Read `ctx/docs/architecture/migration/v3-baseline.md` before migration work. Older SDK v1, PRT, Hub and Exposure documents describe historical source only and do not govern v3 authority.

Desk Web/Core own installation, identity, Office attachment, trust, Consumer Access Policies, Wire and invocation verification. Telegram Resource owns its client, browser-local configuration and session, Operations and UI. Use `@flancer32/pde-desk-api` and current Desk Web composition; do not introduce chat-level Consumer authorization or a second PDE transport/replay subsystem. A new attachment initially defaults to the complete current Telegram Operation catalog. New Consumer Policies initialize from that attachment’s current Default Exposition, including any saved Person choice. Existing Policies, including empty Policies, remain unchanged; future catalog additions do not automatically expand saved Consumer Policies.

Keep Telegram keys and application configuration in the effective browser storage context. Login codes and passwords are transient; do not read `.env`, expose credentials in diagnostics or commit secrets. Real Telegram authorization, real message sending and live deployment require separate human authorization. Do not modify historical branches or a live server.

Use native ESM/JSDoc and project conventions. Choose focused deterministic checks; do not claim live acceptance from fixtures. Documentation and code must distinguish the implemented v2 baseline from the accepted v3 target.

## Context and Development Policy

Accepted context declares the current target, including approved requirements not yet implemented; code and tests converge toward it. Obsolete narratives, plans, and reports do not establish project authority. Use the `adsm-ctx` skill for context lifecycle work.

Default to Rapid Evolution by Default, Reliability by Requirement: deliver the essential happy path for fast feedback, fail visibly on unexpected conditions, and avoid speculative defenses and compatibility unless justified by accepted requirements, demonstrated problems, or meaningful identified risks. Preserve security, integrity, and explicit invariants. This default includes fresh integration of trusted, actively developed first-party dependencies; follow the project dependency policy and applicable deployment requirements.

Choose the smallest useful check for the changed responsibility and accepted requirements. Distinguish project testing from bounded product verification and report the limits of evidence.

Preserve separate Git histories if `ctx/` or another affected repository has its own boundary. Do not remove, replace, relocate or unmount a separately mounted context. Human instructions control the scope and approval of changes to accepted meaning.
