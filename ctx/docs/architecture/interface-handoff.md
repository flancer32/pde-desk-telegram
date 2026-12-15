# Telegram Desk Interface and Help Integration

- Path: `ctx/docs/architecture/interface-handoff.md`
- Changed: `20261209`

The [product contract](../product/overview.md) and [complete user-help copy](../product/user-help.md) govern this target. Keep Resource/session management and the first-party administration routes. Functional pages lead with current state, actions, concise effect warnings, short next steps and contextual help links. Detailed explanations move to help. Keep diagnostics and informed consent accessible; use the approved responsive navigation without introducing a new authority model.

## Allocation and delivery

`/` presents the public product shell and Resource Account page containing Telegram readiness, credentials, QR/phone login, session lifecycle, local data removal and Resource-specific diagnostics and actions. Keep close connection, logout and local data removal in secondary account management with distinct effects and confirmations. Desk Web supplies `/pde/bridge`, `/pde/overview`, `/pde/access`, `/pde/connections`, `/pde/activity` and `/pde/installation` and all common Office relationship, trust, Policy/default exposition where supported, installation/reset and PDE diagnostic UI. Preserve existing controls, safe owner capabilities and warnings; do not duplicate shared functional logic. Telegram provides bounded metadata and Operation descriptions, including account-wide access and write-effect warnings, without embedding Resource executable UI on PDE routes.

Use one accessible hamburger on desktop and mobile, with Resource-first labels and contextual links to PDE overview, AI access, activity, settings and help. Avoid duplicate PDE or Access entries; put Legal and Contacts in the footer. This is Telegram’s presentation choice, not a common Desk requirement. Adapt templates and styles for the application while retaining common behavior and meaningful destinations.

Serve `/help` as an index and `/help/getting-started`, `/help/connect`, `/help/ai-access` and `/help/troubleshooting` directly and on reload. Link the Telegram page to setup help; common pages link to appropriate getting-started, connection, AI access and troubleshooting help, and help links point to the owning routes. Use TeqTmpl package adaptations only for presentation and retain common behavior. Preserve the manifest `id` and PWA identity, use `/` as launch target and expand manifest scope only as needed to cover the Resource entry and standard routes without encompassing unrelated applications. Preserve same-document SPA history for standard route changes within a running PDE document, direct route loading and independent hidden execution bootstrap. Crossing between Resource and PDE routes may load a different document; public and Resource routes do not initialize or require PDE Runtime, and public help remains readable without JavaScript.

## Policy presentation and Resource status

On `/`, show Resource readiness and account controls. On common PDE Access, present the Policy controls and warnings below through the shared editor (brackets indicate controls):

```text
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

Presentation calls the Resource owner's actions and observes its state; it owns transient interactive authentication input, not the connection handle or automatic restoration. Closing a presentation releases its local UI resources without requesting disconnect or logout of a running execution Resource.

Connections provides Office relationship and Gate trust inspection and removal; Access provides Consumer Policies and removal; Installation provides identifiers and PDE reset; Activity presents bounded human-readable observations; technical settings provide diagnostics on deliberate inspection, preserving existing diagnostic privacy and retention. Telegram local-data removal stays on `/`. Opening it does not authorize an action. Show the existing scope-specific warnings and confirmations beside each destructive action; do not hide an error or required next action in a collapsed section.

Telegram supplies its Resource status, help copy and bounded operation metadata; Desk Web owns the common page layout, reusable editor and bounded administration integration; Desk Core owns Policy and enforcement. Use or adapt the public editor/capability boundary and owner-confirmed observations; add a supported boundary in its owner if needed, not a parallel store or direct storage access. Generic Desks are not required to use Telegram's grouping. No Policy semantics, Default Exposition, Gate Permission or session contract changes follow from this presentation.

## Focused acceptance and sequence

Integrate after Desk Web and Echo. With a controlled ready Resource observation and saved Consumer Policy, open `/`, navigate the shared administration routes and reload direct links; verify a shared observation or Policy operation through the existing owner fixture, and confirm the Resource setup controls and session/data actions remain on `/`. Verify local help links and manifest launch preserve the installation. Keep existing session, trust, Policy and destructive-action safeguards; use no live Telegram writes. This is a bounded integration path, not evidence of live provider acceptance.
