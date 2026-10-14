# pde-desk-telegram — Target Integration Contract

## Purpose and Applicability

Telegram Resource integration and account setup. Independent-origin browser Desk; Node variant requires its own explicitly supported Resource client/profile. Telegram setup/restore, identity, contact discovery, bounded chat/history reads and text sending are separate from grants. Account-wide discovery requires independent explicit authority and never grants follow-up read/send. Login code/password are transient setup only. Browser restart restores saved desired connection intent when facilities permit; it cannot preserve a live socket through shutdown.

## Owned State and Boundary

Desk-local Telegram session/keys, client/account configuration, Capability, local Hub grant/Exposure and execution ownership. Hub storage/setup of Telegram secrets, mandatory browser PRT, mtcute internals in Hub, login secrets as Operations are excluded. Global allocation: [pde-desk-telegram target allocation](https://github.com/flancer32/pde-skill/blob/main/skills/pde-skill/references/desk/pde-desk-telegram.md). This contract constrains the target implementation and supplies no new exports or operational example.

## Public Collaboration and Lifecycle

Authenticate/configure inside Desk, validate and execute Telegram Operations, coordinate exclusive clients and sanitize diagnostics.

SDK Desk/Core and verified Telegram client public contracts. A consumer uses only these public contracts; it does not import implementation-private classes/context. SDKs are application-independent. Resource clients and secrets stay Desk-side.

Attachment/negotiation, current local Exposure, per-Invoker Hub Permission and call-time enforcement remain separate. A visible Tool or live Connection grants nothing. Browser provenance requires exact origin/source/version/schema and current frame epoch. Node routing requires authenticated host relationship plus exact Desk instance/IPC and local grant. Shutdown/revocation fences unstarted work; deadlines/cancellation report uncertain side effects truthfully. Published Exposure reductions persistently prune Hub Permission; expansion requires explicit regrant.

## Version and Evidence Boundary

The entrypoint's retained API section and earlier reference documents describe version-specific package contracts. Target browser message/host IPC schemas, instance routing and process isolation need independently verified owner implementation before consumer use. No command/example, test result or existing API is inferred from this target description. Compatibility with retained source is not permission to weaken target local authority.
