# Telegram Desk Interface and Help Integration

- Path: `ctx/docs/architecture/interface-handoff.md`
- Changed: `20261203`

The [product contract](../product/overview.md) and [complete user-help copy](../product/user-help.md) govern this target. Keep the existing standard routes and resource/session management. Functional pages lead with current state, actions, concise effect warnings, short next steps and contextual help links. Detailed explanations move to help. Keep diagnostics and informed consent accessible; do not redesign navigation or introduce a new authority model.

## Inventory and disposition

| Current surface | Retain | Move or remove |
| --- | --- | --- |
| Dashboard `/pde/dashboard` | Resource and relationship state, next step, scoped evidence and refresh. | Move extended explanations to getting started and troubleshooting; remove redundant prose. |
| Connect `/pde/connect` | Status, address and copy action, short Office steps, local relationship evidence, refresh and optional technical details, Settings link. | Move extended Gate trust, Consumer access, storage and attachment explanations to connecting help; retain concise independence warning and link. |
| Settings `/pde/settings` | Telegram account and AI access first; initially collapsed Advanced administration contains relationships, Gate trust, diagnostics and rare data/reset controls. Preserve credentials, QR/phone/session lifecycle, inspection/removal, refresh and destructive safeguards. | Move extended setup, Policy and storage explanations to help. Keep concise account-wide and write-effect warnings visible. |
| Monitor `/pde/monitor` | Observed state, scoped evidence, refresh, honest unavailable and observation-window indications. | Move diagnostic interpretation to troubleshooting; do not remove evidence or imply missing data means success. |
| About `/pde/about` | Product identification and useful navigation. | Move procedural or architectural explanations to getting started; remove duplicates. |
| Shared Policy editor | Existing selection, complete current catalog, per-enrollment selection, Allow all, clear, explicit save/review and owner-scoped availability/error feedback. | Keep authorization, storage and stale-update behavior in Desk Web/Core; do not fork a second Policy store or silently change its generic contract. |

## Delivery and acceptance

Serve the four specified local help URLs directly, including on reload, and provide links from Dashboard and About to getting started, Connect and Telegram Settings to connecting help, Access Policies to AI access, and Monitor and error states to troubleshooting. Each help page links to relevant functional pages and related help as shown in the copy. Existing `/pde/*` routes remain unchanged. The application router and TeqCMS/static publication mapping must explicitly accommodate `/help/*`; verify direct navigation and local links without Telegram login or Office attachment. Adapt the shared editor through its supported presentation/capability boundary; any missing link insertion or routing capability is an integration constraint for its owner, not permission to change generic Policy semantics.

## Settings layout and copy

In the populated ready state, render this order (brackets indicate controls):

```text
Telegram account
Telegram is ready.  [Close connection]  [Account settings]  [Help]

AI access
Consumer [selected Consumer ▾]   Office: <name>   Account: <name>
Access applies across chats available to this Telegram account; there is no per-chat restriction.
Write actions can send, edit or forward messages and mark history as read.
Read                              Write
[x] Read account identity         [x] Send text
[x] Read a peer                   [x] Edit a message
[x] Find peers                    [x] Forward text messages
[x] List chats                    [x] Mark history as read
[x] List messages
[x] Get messages
[x] Search messages
[Allow all] [Deny all]  Saved: 11 of 11 allowed.  [Review changes]
[Operation details] [Managing AI access]

▸ Advanced administration
```

The seven read rows map in order to `get_me`, `get_peer`, `find_peers`, `list_dialogs`, `list_messages`, `get_messages`, `search_messages`; the four write rows map in order to `send_text`, `edit_message`, `forward_messages`, `mark_read`. Derive identity and membership from the implemented catalog, never parse descriptions. Provide an accessible checkbox and adjacent label per catalog operation, once only; descriptions, codes and schemas are available on demand. Present readable fallback names for unavailable human labels without treating unverified application labels as identity. At narrow widths groups stack in the same order. No second saved or staged list is displayed.

The selected Consumer and its meaningful Office and Gate Account context identify the scope; use credible available names, identify missing names as unavailable, and keep IDs in inspection. Allow all and Deny all alter only the selected draft. A clean state says `Saved: N of 11 allowed.`; after an edit say `Unsaved changes. Saved access remains in effect.` and retain the saved count. Review changes opens a changed-only summary distinguishing `Allow` and `Deny`, with the account-wide and write warning for expansions and explicit [Save changes] and [Cancel] controls. The review must identify newly allowed effects and preserve informed consent; a no-change save is disabled. Save through the existing owner command with expected saved state. Only owner-confirmed result or authoritative refresh supports `Saved`; unavailable, stale, failed and unconfirmed results remain distinct, retain appropriate draft and expose refresh or deliberate retry without silent overwrite or retry. Existing removal and reset confirmations and warnings remain attached to their controls.

The status is the current authoritative Resource Runtime's readiness observation for the execution endpoint in this effective storage context, not a stored session, Desk installation, Office or Gate record. `Telegram is ready.` means that endpoint reports ready; `Telegram is not connected.` offers connect/reconnect when observed not ready; `Telegram status unavailable.` offers refresh when no authoritative observation is available. If another view owns the Resource, use its scoped current observation if available; otherwise say unavailable, not disconnected. A setup success is progress until this same observation confirms readiness. Remove competing `Account connected`/local `session.isReady()` claims when they refer to a different owner. Do not equate Resource readiness with Gate Permission, Office connectivity or Policy. Retain all existing setup, reconnect, close, logout and error/retry controls in their appropriate state.

Advanced administration starts collapsed and contains Office relationships and removal, Gate trust inspection/approval/removal, technical identifiers and diagnostics, Consumer relationship removal, Telegram local-data removal and PDE reset. Opening it does not authorize an action. Show the existing scope-specific warnings and confirmations beside each destructive action; do not hide an error or required next action in a collapsed section.

Telegram owns this layout, labels, grouping, Resource status and help copy; Desk Web owns the reusable editor and bounded administration integration; Desk Core owns Policy and enforcement. Use or adapt the public editor/capability boundary and owner-confirmed observations; add a supported boundary in its owner if needed, not a parallel store or direct storage access. Generic Desks are not required to use Telegram's grouping. No Policy semantics, Default Exposition, Gate Permission or session contract changes follow from this presentation.

## Focused acceptance and tests-first sequence

First adapt focused tests to this contract, then implement through the owning packages. Use a controlled ready Resource observation and an existing Consumer with all eleven saved operations; no live Telegram writes. Open populated Settings, understand readiness and scope, select the Consumer, change one operation, review the changed-only summary, save through the fixture owner and observe confirmation; open contextual help. Check keyboard operation, associated labels, readable responsive layout and no horizontal overflow at desktop and 390px. Primary controls must be visible and operable without reading help.

Capture full-page screenshots at representative desktop and 390px with the same viewport, fixture, browser settings and collapsed default state before and after the change. Record dimensions, screenshots, commits, fixture and comparison. Initial populated Settings must show exactly 11 editable operation rows, zero duplicate full lists, zero default-visible raw MCP descriptions or technical IDs, one unambiguous Resource status and collapsed Advanced administration. Aim for at least 50% reduction in full-page height at each equal viewport; document and justify any shortfall without sacrificing safety controls, accessibility or legibility. Screenshot evidence establishes only this controlled presentation, not live connectivity or authorization.

Minimal regression checks cover unchanged per-Consumer scope and saved authority while dirty, Allow all/Deny all, explicit expansion review, confirmed save and stale/unavailable/failed or unconfirmed status with refresh/retry, and preservation of destructive safeguards. Preserve existing tests for defaults, future catalog additions, Gate Permission, session and admission behavior; defer secondary branches until the primary path works. Verify English help and its direct local links. No production deployment or live Telegram writes are authorized by this specification.
