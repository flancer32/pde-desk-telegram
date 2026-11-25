# Telegram Browser Desk Architecture

- Path: `ctx/docs/architecture/overview.md`
- Changed: `20261125`

Apply the canonical [owner-controlled threat governance](https://github.com/flancer32/pde-skill/blob/main/skills/pde-skill/references/threat-governance.md).

The implementation is a standalone PDE v3 Browser Desk composed with Desk Web and the public `pde-desk-api` Resource Adapter contract. Desk Web/Core own installation and persistent Desk identity, Runtime lifecycle, Office attachment and reconnection, Wire, Gate trust, Consumer enrollment, Default Exposition, Policies, verification and routing. The Telegram Resource owns mtcute client and session lifecycle, local credentials/configuration, authentication and recovery, Operations, Definitions, validation, results, Resource UI and any justified Resource-specific concurrency or uncertain-effect handling.

Telegram authentication, Office attachment, Gate Trust and Consumer authority are independent. Desk Core synchronizes Policy exposure and Consumer deletion cleanup under Wire v4; Gate Permission removal preserves the existing Desk Policy. Policies authorize Operation Codes; no Telegram-specific parameter restriction is added to shared infrastructure. Authorized history and send Operations can access any chat available to the Telegram account. Default Exposition is `get_me`. Resource credentials stay in the effective browser storage context, not Office, Gate or Consumer; this storage is not a credential vault against trusted scripts.

`@mtcute/web` is the initial client. Historical Node/TDLib branches remain unchanged and are not a fallback or a universal client abstraction. Restoration belongs to Resource application lifecycle, not a Settings visit. Local disconnect, disabling restoration, logout, Resource data removal and Office detachment retain separate meanings. Browser shutdown or suspension can interrupt execution.

Execution results must express observed evidence. A send is dispatched once at Resource level; a lost acknowledgment or ambiguous completion is an unknown outcome, never proof of nonexecution or a reason to resend. Gate owns Invocation timeout. Desk Core owns local authorization and execution coordination. The Resource may retain only safeguards justified by actual client behavior.

[Resource integration](migration/v3-baseline.md) provides the current contract route. Historical documents are outside declarative context. Controlled checks do not establish live Telegram or deployment acceptance.

The Resource Adapter exposes seven read Operations and four text-effect Operations through closed JSON Schema Definitions. It validates and resolves before dispatch, inspects every forwarding source as text-only, and invokes each effect once at Resource level. It reports confirmed success only from a matching provider acknowledgment; a lost or incomplete acknowledgment remains `unknown-outcome`. Desk Core Operation Policy is the Desk-local Operation authorization boundary; Gate independently enforces Consumer Gate Permissions, and `get_me` remains the only Default Exposition. Current method and retry behavior is recorded in the [text-effects report](../../assets/reports/issue-14-telegram-text-effects.md). The accepted API contract and implementation sequence remain in the [Agent API proposal](../../agent/proposals/telegram-agent-api.md) and its [implementation plan](../../agent/proposals/telegram-agent-plan.md).
