# Telegram Desk Interface and Help Integration

- Path: `ctx/docs/architecture/interface-handoff.md`
- Changed: `20261203`

The [product contract](../product/overview.md) and [complete user-help copy](../product/user-help.md) govern this target. Keep the existing standard routes and resource/session management. Functional pages lead with current state, actions, concise effect warnings, short next steps and contextual help links. Detailed explanations move to help. Keep diagnostics and informed consent accessible; do not redesign navigation or introduce a new authority model.

## Inventory and disposition

| Current surface | Retain | Move or remove |
| --- | --- | --- |
| Dashboard `/pde/dashboard` | Resource and relationship state, next step, scoped evidence and refresh. | Move extended explanations to getting started and troubleshooting; remove redundant prose. |
| Connect `/pde/connect` | Status, address and copy action, short Office steps, local relationship evidence, refresh and optional technical details, Settings link. | Move extended Gate trust, Consumer access, storage and attachment explanations to connecting help; retain concise independence warning and link. |
| Settings `/pde/settings` | Telegram credentials, QR/phone/session lifecycle and Resource data controls; relationships and inspection/removal; Gate trust; shared Policy editor, operation effects and review; PDE reset and its consequence; scoped diagnostics and refresh. | Move extended setup, Policy and storage explanations to help. Keep warnings for account-wide access and all four effects beside Policy review, and warnings beside destructive controls. |
| Monitor `/pde/monitor` | Observed state, scoped evidence, refresh, honest unavailable and observation-window indications. | Move diagnostic interpretation to troubleshooting; do not remove evidence or imply missing data means success. |
| About `/pde/about` | Product identification and useful navigation. | Move procedural or architectural explanations to getting started; remove duplicates. |
| Shared Policy editor | Existing selection, complete current catalog, per-enrollment selection, Allow all, clear, explicit save/review and owner-scoped availability/error feedback. | Keep authorization, storage and stale-update behavior in Desk Web/Core; do not fork a second Policy store or silently change its generic contract. |

## Delivery and acceptance

Serve the four specified local help URLs directly, including on reload, and provide links from Dashboard and About to getting started, Connect and Telegram Settings to connecting help, Access Policies to AI access, and Monitor and error states to troubleshooting. Each help page links to relevant functional pages and related help as shown in the copy. Existing `/pde/*` routes remain unchanged. The application router and TeqCMS/static publication mapping must explicitly accommodate `/help/*`; verify direct navigation and local links without Telegram login or Office attachment. Adapt the shared editor through its supported presentation/capability boundary; any missing link insertion or routing capability is an integration constraint for its owner, not permission to change generic Policy semantics.

First update focused deterministic tests, then implementation: new enrollment receives exactly the eleven current codes; existing and empty selections survive; future catalog additions do not expand saved selections; new invocation admission enforces saved changes, and already admitted work preserves existing semantics. Exercise deliberate Allow all and clear, independent Gate Permission and session readiness, and optional Discovery refresh. Verify functional warnings, help links and direct unauthenticated help access using a focused browser fixture. Avoid live Telegram authorization or message delivery. Confirm copied help renders in English, local links resolve, and narrow-screen and keyboard use remain practical.
