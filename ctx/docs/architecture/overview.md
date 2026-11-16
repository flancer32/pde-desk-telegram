# Telegram Browser Desk Architecture

- Path: `ctx/docs/architecture/overview.md`
- Changed: `20261113`

The implementation is a standalone PDE v3 Browser Desk composed with Desk Web and the public `pde-desk-api` Resource Adapter contract. Desk Web/Core own installation and persistent Desk identity, Runtime lifecycle, Office attachment and reconnection, Wire, Gate trust, Consumer Access enrollment, Default Exposition, Policies, verification, routing and replay protection. The Telegram Resource owns mtcute client and session lifecycle, local credentials/configuration, authentication and recovery, Operations, Definitions, validation, results, Resource UI and any justified Resource-specific concurrency or uncertain-effect handling.

Telegram authentication, Office attachment, Gate Trust and Consumer Access are independent. Policies authorize Operation Codes; no Telegram-specific parameter restriction is added to shared infrastructure. Authorized history and send Operations can access any chat available to the Telegram account. Default Exposition is `get_me`. Resource credentials stay in the effective browser storage context, not Office, Gate or Consumer; this storage is not a credential vault against trusted scripts.

`@mtcute/web` is the initial client. Historical Node/TDLib branches remain unchanged and are not a fallback or a universal client abstraction. Restoration belongs to Resource application lifecycle, not a Settings visit. Local disconnect, disabling restoration, logout, Resource data removal and Office detachment retain separate meanings. Browser shutdown or suspension can interrupt execution.

Execution results must express observed evidence. A send is dispatched once at Resource level; a lost acknowledgment or ambiguous completion is an unknown outcome, never proof of nonexecution or a reason to resend. Gate owns Invocation timeout. Desk Core owns PDE replay protection. The Resource may retain only safeguards justified by actual client behavior.

[Resource integration](migration/v3-baseline.md) provides the current contract route. Historical documents are outside declarative context. Controlled checks do not establish live Telegram or deployment acceptance.

The accepted read/discovery slice exposes seven read-only Telegram Operations through Resource Adapter Definitions. Its API direction and the later text-effects slice remain documented in [Agent API proposal](../../agent/proposals/telegram-agent-api.md) and its [implementation plan](../../agent/proposals/telegram-agent-plan.md). Only Desk Core Operation Policy authorizes calls.
