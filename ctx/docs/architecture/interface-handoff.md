# Telegram Desk Interface and Help Integration

- Path: `ctx/docs/architecture/interface-handoff.md`
- Changed: `20261209`

The [product contract](../product/overview.md) and [complete user-help copy](../product/user-help.md) govern this target. Keep Resource/session management and the first-party administration routes. Functional pages lead with current state, actions, concise effect warnings, short next steps and contextual help links. Detailed explanations move to help. Keep diagnostics and informed consent accessible; use the approved responsive navigation without introducing a new authority model.

## Allocation and delivery

`/` is a static public presentation and `/account` is the Resource Account page containing Telegram readiness, credentials, QR/phone login, session lifecycle, local data removal and Resource-specific diagnostics and actions. Show one primary connected-state Disconnect Telegram action; its single confirmation authorizes immediate local shutdown and cleanup regardless of provider outcome. Desk Web supplies `/pde/bridge`, `/pde/overview`, `/pde/access`, `/pde/connections`, `/pde/activity` and `/pde/installation` and all common Office relationship, trust, Policy/default exposition where supported, installation/reset and PDE diagnostic UI. Preserve safe owner capabilities and relevant warnings; do not duplicate shared functional logic. Telegram provides bounded metadata and Operation descriptions, including account-wide access and write-effect warnings, without embedding Resource executable UI on PDE routes.

On every human-facing Telegram Desk page, including `/account`, help, legal, contacts and `/pde/*`, make the top-left logo and app name one home link to `/`; on home it may link to itself. Do not change the machine bridge or other hosts. Use one accessible hamburger on desktop and mobile, with Resource-first labels and contextual links to PDE overview, AI access, activity, settings and help. Avoid duplicate PDE or Access entries; put Legal and Contacts in the footer. This is Telegram’s presentation choice, not a common Desk requirement. Adapt templates and styles for the application while retaining common behavior and meaningful destinations.

Serve `/help` as an index and `/help/getting-started`, `/help/connect`, `/help/connect-ai`, `/help/security`, `/help/ai-access` and `/help/troubleshooting` directly and on reload. Keep `/help/connect` as the Telegram setup destination, add `/help/connect-ai` for Office-led attachment, and preserve all existing help routes and inward links. Link the Telegram page to setup help; common pages link to appropriate getting-started, connection, AI access and troubleshooting help, and help links point to the owning routes. Use TeqTmpl package adaptations only for presentation and retain common behavior. Preserve the manifest `id` and PWA identity, use `/` as launch target and expand manifest scope only as needed to cover the Resource entry and standard routes without encompassing unrelated applications. Preserve same-document SPA history for standard route changes within a running PDE document, direct route loading and independent hidden execution bootstrap. Crossing between Resource and PDE routes may load a different document; public and Resource routes do not initialize or require PDE Runtime, and public help remains readable without JavaScript.

In `help-document.html`, the help-topic navigation links to Getting started (`/help/getting-started`), Connect Telegram (`/help/connect`), Connect your AI (`/help/connect-ai`), Trust and security (`/help/security`), Manage AI access (`/help/ai-access`) and Troubleshooting (`/help/troubleshooting`). Replace the combined Connection entry with the two distinct task links. The included `telegram-page-links.html` and the help-document navigation together expose `/help` only once; do not duplicate the Help index link. Account's setup instructions link to `/help/connect`.

## Public introduction composition

The root is a static English product presentation, distinct from Resource setup and PDE administration. It does not start Resource clients, workers, session restoration, PDE Runtime, Core, storage or Office channels. Reuse the existing identity, palette, typography, responsive shell and assets. The composition follows the product contract: hero and existing account versus ordinary bot distinction; useful suggested tasks and three linked examples with existing evidence screenshots; account control and concise scope; invitation and help. The first example is illustrative test-message evidence; notifications and multilingual publishing link to their original observed cases. Do not invent testimonials. Keep screenshots subordinate to concise task and outcome copy.

The hero primary action opens `/help/getting-started`; existing users can open `/account`. The invitation path identifies Alex as offering help and links Contacts or https://t.me/wiredgeese, with the other contact route accessible. Keep experimental, invitation-only, use-at-own-risk and no-guarantees disclosure with `/legal`. Link relevant access and resource-specific limitations to Help before authorization. The common PDE architecture and diagram belong to https://pde.network/, not this landing page. Preserve footer links and ownership.

## Policy presentation and Resource status

On `/account`, show Resource readiness and account controls. On common PDE Access, present the Policy controls and warnings below through the shared editor (brackets indicate controls):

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

The status is the current authoritative Resource Runtime's readiness observation for the execution endpoint in this effective storage context, not a stored session, Desk installation, Office or Gate record. `Telegram is ready.` means that endpoint reports ready; `Telegram is not connected.` offers connect/reconnect when observed not ready; `Telegram status unavailable.` offers refresh when no authoritative observation is available. If another view owns the Resource, use its scoped current observation if available; otherwise say unavailable, not disconnected. A setup success is progress until this same observation confirms readiness. Remove competing `Account connected`/local `session.isReady()` claims when they refer to a different owner. Do not equate Resource readiness with Gate Permission, Office connectivity or Policy. Retain setup, reconnect, disconnect and error/retry controls in their appropriate state; transport teardown is internal.

Presentation calls the Resource owner's actions and observes its state; it owns transient interactive authentication input, not the connection handle or automatic restoration. Closing a presentation releases its local UI resources without requesting disconnect or logout of a running execution Resource.

Connections provides Office relationship and Gate trust inspection and removal; Access provides Consumer Policies and removal; Installation provides identifiers and PDE reset; Activity presents bounded human-readable observations; technical settings provide diagnostics on deliberate inspection, preserving existing diagnostic privacy and retention. Telegram local-data removal stays on `/account`. Opening it does not authorize an action. Show the existing scope-specific warnings and confirmations beside each destructive action; do not hide an error or required next action in a collapsed section.

Telegram supplies its Resource status, help copy and bounded operation metadata; Desk Web owns the common page layout, reusable editor and bounded administration integration; Desk Core owns Policy and enforcement. Use or adapt the public editor/capability boundary and owner-confirmed observations; add a supported boundary in its owner if needed, not a parallel store or direct storage access. Generic Desks are not required to use Telegram's grouping. No Policy semantics, Default Exposition, Gate Permission or session contract changes follow from this presentation.

## Focused acceptance

For editorial changes to the public introduction and Help, use one focused representative visual and semantic check at desktop and narrow widths, covering hero, actions and links, evidence, compact layout, static Help and onboarding order. Reuse required CI without duplicating it locally and use a minimal deployment-specific smoke. Human visual acceptance precedes production or generalization. This evidence does not establish live Telegram or authorized integration acceptance.

## Account setup and verification composition

Before credentials or login, show the concise risk disclosure from the product contract and a link to the credentials section of local help and the official Telegram instructions. The disconnected state shows readiness or unavailable status, credential inputs, existing QR/phone and two-step flows, reconnect where applicable, and help. The connected state shows account identity, automatic verification state and current-only metadata, with manual refresh or retry, and guidance to compare and terminate the session under Telegram Settings → Devices. Provide links to AI access and activity. Preserve the existing shell, authentication and Resource lifecycle.

Use these evidence-bearing messages: `Checking session…`, `Verified` with `Checked at <time>`, `Telegram session could not be verified. Check your connection or Telegram Settings → Devices.`, and, only on explicit provider evidence, `Telegram reports this session is no longer authorized.` Explain that a successful check is evidence at that time only. Never turn a local ready state, saved session, generic failure or timeout into a live verification or revocation claim. Display only available approved metadata with meaningful labels.

Label the action `Disconnect Telegram`. Confirm: `This attempts to end this Desk’s Telegram session and removes saved Telegram credentials and local Telegram data from this browser. Connecting again requires setup and authorization. Office and AI permissions stay unchanged.` One confirmation starts local shutdown and cleanup immediately, without waiting for Telegram or Office or asking again. Show local shutdown, cleanup and Telegram revocation outcomes separately. Do not claim full completion without confirmed revocation and cleanup. While provider outcome is pending or unavailable say `Telegram session termination is not confirmed. Check Settings → Devices in Telegram.` If local cleanup is blocked or failed say `Local Telegram data could not be fully removed. Close other Desk views and retry cleanup.` Provide `Retry cleanup` without another logout. Do not claim a hung owner stopped without evidence.


The account page prioritizes the current state and the next action. When disconnected, present a short visible risk summary before authorization, then numbered, self-contained credential instructions and inputs; keep expanded trust details and links available without overwhelming the form. When connected, lead with identity and automatic verification together, followed by clearly visible Telegram Settings → Devices guidance. Keep setup-only instructions out of the connected primary view. Put disconnect in a distinct Telegram management area and provide a separate, clearly labelled AI access link. Retain the existing visual identity and responsive shell; secondary detail belongs behind progressive disclosure, but errors and essential risk information remain visible.


## Security help navigation

Serve `/help/security` as a public, shareable page titled `Telegram access: risks and control`, readable directly and on reload without JavaScript, Telegram or Office. Use the English content contract in [user help](../product/user-help.md#telegram-access-risks-and-control--helpsecurity). Link it from the Account page in both connected and disconnected states, the help index, and the home trust section. Keep a concise visible warning before authorization: third-party user client, browser-local session, trust in serving code, separate AI authorization, and independent revocation in official Telegram Settings → Devices. Move extended explanation to security help, retaining concise operational instructions on Account and avoiding duplicated long help text. Do not fabricate provider screenshots; use clear text when authentic sanitized images are unavailable.

Focused acceptance checks direct static delivery and these links, the visible warning before login, a concise account hierarchy and preserved login and session controls at representative desktop and narrow widths. Controlled checks and screenshots do not prove live Telegram authorization or revocation.


## Person-facing account composition

Use one page heading, `Telegram account`. Do not repeat the same identity or status. In the disconnected state show a concise state and the following visible text before authorization: `Telegram Desk connects to your account as another Telegram app. Your session is saved in this browser, so trust this browser and the code this site serves. Connecting Telegram does not give AI access. You can end this session in Telegram under Settings → Devices.` Link `Risks and control` to `/help/security`.

Show one `Connect Telegram` section with numbered steps near the API ID and hash fields, extra guidance on demand, and one primary connect action. Label secondary help and diagnostics clearly. Preserve QR, phone and two-step verification. In the connected state show one compact identity, then its automatic verification state, compact refresh or retry and a link to independent revocation guidance. Separate `Telegram connection` actions (disconnect with its effect and confirmation) from `AI access` and activity links. Use spacing and grouping consistently with the existing responsive shell; no implementation jargon or duplicate headings.

For `/help/security`, follow the questions and English copy in user help. Lead with the access granted and control through Telegram, then identification and termination, trust, AI access and remaining risk. Include a simple static diagram: `You → Telegram Settings → Devices → End this session` alongside `You → Telegram Desk → Automatic session check`; the official Telegram path is independent of Desk. Provide the control comparison as an accessible responsive table or equivalent. Keep direct static access and existing links. Use authentic sanitized screenshots only when available; never fabricate provider UI.

Focused acceptance includes desktop and mobile disconnected views and a controlled connected-state rendering labelled as a fixture. Actual connected behavior and provider evidence need human acceptance.

## Connected account control panel

Use the single page heading `Telegram account` and a constrained readable width. Present three groups in this order; align labels and values, wrap long strings without horizontal overflow, and use the existing visual identity and responsive shell.

1. `Connected account`: show one primary card containing three separately labelled values: `Name`, `Username`, `Telegram user ID`. Show the Telegram display name, combining first and last names when present, or an available provider display name. Show a username as `@handle`, or `Not set` when Telegram reports none; when its availability is unknown say `Not available`. Show only a verified numeric Telegram user ID; omit any internal `user:` prefix from a valid typed user identity and say `Not available` if unavailable or invalid. Missing name is `Not available`; never substitute username for name or invent an ID. Do not duplicate identity in headings or banners.

   Put the evidence-based verification state in the card header. Automatically check once per connected episode or page opening after the owner is ready. Show `Checking session…` while pending, `Verified` with the labelled `Checked at` timestamp after success, and a clear unverified state with `Retry verification` on failure. After success provide a small accessible refresh control with the check time. Do not claim verification from readiness or show stale metadata after failure. The visually subordinate session details use a compact two-column label/value layout on desktop and a readable narrow layout: available `Application`, `Device`, `Platform`, `Created`, `Last active`, and useful provided `IP address`. Human-friendly device and platform require reliable derivation; never infer unknown facts. `Last active` is Telegram's value, not check time. Collapsed `Technical details` preserves exact available provider device string, application and system versions and other approved metadata. Preserve provider timestamps and never substitute current time. Say `Match these details in Telegram under Settings → Devices.` and prominently link `How to end this session` to security help.
2. `Manage connection`: make `Disconnect Telegram` discoverable with its effect explanation and confirmation. Do not ask again for local removal after Disconnect; expose cleanup retry if needed.
3. `AI access`: provide separate links to permissions and activity. Help/security and diagnostics remain secondary navigation and do not mix with session metadata.

Do not show a redundant `Telegram is ready` banner in the connected view; retain necessary connection and error guidance when disconnected or restoring.
Normalize identity at the presentation boundary for direct authorization, restored local connection and remote owner: direct user data may have `firstName` and `lastName`; the Resource identity projection may carry a combined `name` and typed `user:<number>` ID; remote joined connection may carry a combined name in `firstName`. Preserve available names and numeric provider identity for each route. Do not change `get_me`, other Operation schemas or internal typed peer identifiers. A missing provider name must not be manufactured from the username or typed identifier.

Focused checks exercise identity with and without username, display-name preservation through direct, restored and remote-owner routes, and existing session verification behavior. Capture representative desktop and mobile disconnected and connected/verified views; identify controlled connected views as fixtures. Human acceptance is required for actual connected behavior and independent revocation.

## Date and time presentation

Present human-facing date and time consistently as `YYYY/MM/DD HH:MM:SS`, including seconds. State the time zone explicitly where it affects interpretation; Account verification time, Telegram session creation and last activity are instants and must show their time zone. Use one consistent zone for comparison in a view, convert the actual instant rather than relabelling it, and do not replace unavailable provider times with the current time. Preserve the distinction between the check time and Telegram's last-activity time.
