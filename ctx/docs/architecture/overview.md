# Package Target Architecture

- Path: `ctx/docs/architecture/overview.md`
- Changed: `20261018`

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

## Reaction Data Separation Decision (2026-10-18)

- Decision: message content projections exclude reactions, including populated provider aggregates. Reaction facts belong only to a separate declared/authorized operation. No hidden reaction reads, presence flags or implicit grant expansion are introduced.
- Reason/evidence: a trusted Node/TDLib v1 scan checked 193 messages in one 24-hour window. Separate lists found reactions on 39 messages, while the first history snapshot exposed reaction metadata on only one. This is evidence of the TDLib snapshot limitation, not a demonstrated mtcute defect. The precise initial cache/update cause is unproven.
- Current browser implementation: `get_chat_history` already projects only message IDs, chat IDs, UTC dates and text. The schema forbids extra properties and Session does not inspect provider reaction fields. The browser currently declares no reaction-read or individual message-get operation; neither TDLib credentials nor the v1 facade are imported.
- Unknown semantics: v1's explicit reaction operation now uses `status: failed`, `totalCount: -1` and a safe error for per-message failures, while success is non-negative. Any future browser reaction operation must independently declare/authorize its contract and preserve explicit unknowns. There is no sentinel in the browser history DTO, and current whole-operation failures retain their fixed-code rejection contract.
- Limits: checking every ID is necessary but does not guarantee exhaustive coverage; 154 v1 list calls returned `MSG_ID_INVALID`, not confirmed zeros. Paid support and freshness must be explicit in any reaction provider contract. Counts across calls are not an atomic snapshot. Ranking stays consumer-owned and must keep the full fifth-message tie group.
- Change issue/scope: this main change documents and tests the existing content-only contract; browser history inputs, fields, authority, read side effects and idempotency semantics are preserved. No new operation, store or background work is added. Fake-provider tests verify populated and unreadable reaction metadata cannot enter public history; real SDK DI tests verify schema exclusion. This does not establish live browser reaction acceptance.
