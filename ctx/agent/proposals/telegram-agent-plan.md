# Telegram Agent API: Review and Implementation Plan

- Path: `ctx/agent/proposals/telegram-agent-plan.md`
- Changed: `20261117`

Status: **approved sequence; slices 1–5 implemented and verified** under issues [#10](https://github.com/flancer32/pde-desk-telegram/issues/10), [#11](https://github.com/flancer32/pde-desk-telegram/issues/11), [#12](https://github.com/flancer32/pde-desk-telegram/issues/12), [#14](https://github.com/flancer32/pde-desk-telegram/issues/14) and [#16](https://github.com/flancer32/pde-desk-telegram/issues/16). Resolver: `flancer32/pde-desk-telegram`. See the [design](telegram-agent-api.md), current [product](../../docs/product/overview.md) and [browser verification report](../../assets/reports/issue-16-telegram-browser-verification.md).

## Replacement

The read/discovery and text-effect implementation explicitly replaces the prior MVP Operations and schemas. No compatibility phase, aliases or permission translation is planned. Default Exposition remains only `get_me`; other Operations require the Person's existing Desk Core Operation Policy grants. Slice 5 verifies the current browser Resource composition with synthetic data; it does not establish real Telegram behavior or deployment readiness.

## Small Luna slices

Each slice is independently authorized. Issue #12 authorizes slice 3. Use synthetic data and focused checks of the happy path and essential contracts. Real Telegram authorization, message sending and deployment require separate human authorization.

1. **Teleproto feasibility:** use a disposable non-production browser fixture for the currently resolved package. Check bundling/import, client construction and stubbed transport/session dependencies; map synthetic identity, peer, dialog and history; inspect and exercise effect retries and flood sleep. Fail on incompatible browser/session dependencies or unbounded or unobservable repeat dispatch. No real account or messages, LIVE or permanent production dependency. Record the result and continue with mtcute if unsuitable.
2. **IDs, models and mtcute port:** implement canonical account/peer/message IDs, text projections and a narrow Client Port with mtcute as primary. Check synthetic ID conversion, account identity, provider resolution and non-text indication. Keep provider details private.
3. **Text reading and discovery:** implement `get_me`, `get_peer`, `find_peers`, `list_dialogs`, `list_messages`, `get_messages` and `search_messages`; replace the current catalog as part of implementation. Check identity, exact lookup, one bounded page and direct retrieval/search using a fake provider. Explain account-wide access and actual search coverage in shipped Definitions.
4. **Text effects:** implement `send_text` with reply, `edit_message`, `forward_messages` and `mark_read`. Complete. Focused fake-provider checks cover matching acknowledgments, forwarding preflight, ambiguous outcomes and one Resource dispatch. The [issue #14 report](../../assets/reports/issue-14-telegram-text-effects.md) records inspected mtcute retries and safeguards.
5. **Focused browser verification:** complete. Chromium loads the delivered Resource modules and Desk Web composition validator with synthetic data; one unavailable-session refusal, representative reads and one acknowledged effect are checked. The consumer skill documents the eleven Operations and limits. See the [issue #16 report](../../assets/reports/issue-16-telegram-browser-verification.md); no live Telegram activity or deployment was performed.

The slices follow their dependencies: feasibility informs provider choice; common models precede reads and effects; browser composition checks the result. A slice is not evidence of live Telegram acceptance.

## Review checklist

- [x] Identity names the account; the catalog covers exact and discovery lookup, dialogs, text reading/search and text effects with bounded inputs and provider-neutral outputs.
- [x] Non-text content is indicated honestly; forwarding accepts only inspected text-only sources.
- [x] Desk Core Operation grants, signature, trust and enrollment remain effective; account-wide Telegram access follows the granted Operation and Telegram permissions.
- [x] Effects use one Resource dispatch, matching acknowledgment and honest unknown outcomes; no Resource-level automatic resend.
- [x] Teleproto proof ran in isolation and was inconclusive for duplicate-effect safety; mtcute was selected for implementation.
- [x] Slice 4 does not change Desk grants, policy, protocol, dependencies or deployment.
