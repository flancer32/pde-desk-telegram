# Telegram Agent API: Review and Implementation Plan

- Path: `ctx/agent/proposals/telegram-agent-plan.md`
- Changed: `20261116`

Status: **approved sequence** under issue [#9](https://github.com/flancer32/pde-desk-telegram/issues/9); read/discovery slice 3 is authorized and tracked by issue [#12](https://github.com/flancer32/pde-desk-telegram/issues/12). Text effects remain a separate future slice. Resolver: `flancer32/pde-desk-telegram`. See the [design](telegram-agent-api.md) and current [product](../../docs/product/overview.md).

## Replacement

The authorized read/discovery implementation explicitly replaces the prior MVP Operations and schemas. No compatibility phase, aliases or permission translation is planned. Default Exposition remains `get_me`; other Operations require the Person's existing Desk Core Operation Policy grants. Text effects remain unimplemented until separately authorized.

## Small Luna slices

Each slice is independently authorized. Issue #12 authorizes slice 3. Use synthetic data and focused checks of the happy path and essential contracts. Real Telegram authorization, message sending and deployment require separate human authorization.

1. **Teleproto feasibility:** use a disposable non-production browser fixture for the currently resolved package. Check bundling/import, client construction and stubbed transport/session dependencies; map synthetic identity, peer, dialog and history; inspect and exercise effect retries and flood sleep. Fail on incompatible browser/session dependencies or unbounded or unobservable repeat dispatch. No real account or messages, LIVE or permanent production dependency. Record the result and continue with mtcute if unsuitable.
2. **IDs, models and mtcute port:** implement canonical account/peer/message IDs, text projections and a narrow Client Port with mtcute as primary. Check synthetic ID conversion, account identity, provider resolution and non-text indication. Keep provider details private.
3. **Text reading and discovery:** implement `get_me`, `get_peer`, `find_peers`, `list_dialogs`, `list_messages`, `get_messages` and `search_messages`; replace the current catalog as part of implementation. Check identity, exact lookup, one bounded page and direct retrieval/search using a fake provider. Explain account-wide access and actual search coverage in shipped Definitions.
4. **Text effects:** implement `send_text` with reply, `edit_message`, `forward_messages` and `mark_read`. Check acknowledged and ambiguous effects with a fake provider, one Resource dispatch and no blind resend; verify non-text sources are rejected before forwarding. Inspect current mtcute retry behavior before shipping effects.
5. **Focused browser verification:** exercise the implemented port and Operation composition with synthetic data in the supported browser environment, including session availability and a representative read/effect. Update consumer documentation for shipped behavior; report any remaining provider feasibility limits.

The slices follow their dependencies: feasibility informs provider choice; common models precede reads and effects; browser composition checks the result. A slice is not evidence of live Telegram acceptance.

## Review checklist

- [ ] Identity names the account; the catalog covers exact and discovery lookup, dialogs, text reading/search and useful text effects with bounded inputs and provider-neutral outputs.
- [ ] Non-text content is indicated honestly; forwarding accepts only inspected text-only sources.
- [ ] Desk Core Operation grants, signature, trust and enrollment remain effective; account-wide Telegram access follows the granted Operation and Telegram permissions.
- [ ] Effects use one Resource dispatch, matching acknowledgment and honest unknown outcomes; no automatic resend.
- [ ] Teleproto proof is first, isolated from production and falls back to mtcute on failure.
- [ ] Review has not itself changed code, grants, dependencies or deployment.
