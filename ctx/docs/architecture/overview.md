# Package Target Architecture

- Path: `ctx/docs/architecture/overview.md`
- Changed: `20261014`

## Responsibility and Owned State

Telegram Resource integration and account setup.

Owned state: Desk-local Telegram session/keys, client/account configuration, Capability, local Hub grant/Exposure and execution ownership. Telegram setup/restore, identity, contact discovery, bounded chat/history reads and text sending are separate from grants. Account-wide discovery requires independent explicit authority and never grants follow-up read/send. Login code/password are transient setup only. Browser restart restores saved desired connection intent when facilities permit; it cannot preserve a live socket through shutdown.

## Collaboration and Dependencies

SDK Desk/Core and verified Telegram client public contracts. Consumers use distributed public contracts without dependency-private ctx. Global boundary and applicability belong to [pde-desk-telegram target allocation](https://github.com/flancer32/pde-skill/blob/main/skills/pde-skill/references/desk/pde-desk-telegram.md).

## Execution and Lifecycle

Authenticate/configure inside Desk, validate and execute Telegram Operations, coordinate exclusive clients and sanitize diagnostics.

Independent-origin browser Desk; Node variant requires its own explicitly supported Resource client/profile. Before readiness, restore current local state and verify compatible facilities/authenticated relationship. Shutdown/revocation stops admission, fences stale generations and reports truthful in-flight outcomes. A reconnect restores current authenticated communication, not new authority or automatic side-effect replay.

## Security and Authority

Hub storage/setup of Telegram secrets, mandatory browser PRT, mtcute internals in Hub, login secrets as Operations are excluded. Desk-side grants/Exposure remain authoritative; Hub Permission only narrows published state. Browser Desks execute at separate origins and validate actual sender/source/session, while autonomous independent Desk processes require OS-enforced secret/facility isolation and explicit instance IPC. A privileged execution host is an explicit trusted party. The Hub is trusted for Invoker identity inside approved Exposure; no end-to-end Invoker signature is implied.

## Design Verification and Implementation Boundary

Verify owned state/contract changes, current refusal after revocation, concurrent ownership/epoch fencing, safe publication correlation and truthful unavailable/unknown outcomes in the relevant profile. Documentation-only checks do not establish those runtime guarantees. [Code checks](../code/overview.md) and existing public APIs remain records for unchanged source; retained design documents are version-specific, not additional active authority owners.
