# Telegram Agent API: Review and Implementation Plan

- Path: `ctx/agent/proposals/telegram-agent-plan.md`
- Changed: `20261116`

Status: **proposal**, 2026-11-16; no implementation is authorized by issues [#7](https://github.com/flancer32/pde-desk-telegram/issues/7) and [#8](https://github.com/flancer32/pde-desk-telegram/issues/8). This is an unapproved review artifact, not a replacement for the current [product](../../docs/product/overview.md) or [Resource contract](../../docs/architecture/migration/v3-resource-contract.md). Resolver: `flancer32/pde-desk-telegram`; any Core coordination needs separate ownership and authorization. [Design](telegram-agent-api.md).

## Migration map

| Current code | Proposed destination | Compatibility and permission consequence |
| --- | --- | --- |
| `get_me` | `get_me` | Keep the existing identity response and already-authorized behavior during the interim; remain the sole Default Exposition. New local policy storage alone must not revoke existing access. No automatic grant translation or scope expansion. |
| `search_contacts` | `find_peers` | Broader peer discovery, different query/paging and results. New code and deliberate grant; existing contact grant is not transferred. |
| `get_chat` | `get_peer` | Exact canonical ID lookup, not equivalent to discovery. New code and deliberate grant; retain current operation and grant until a reviewed migration. `find_peers`/`list_dialogs` do not replace exact lookup. |
| `list_chats` | `list_dialogs` | New code and schemas, deliberate grant; existing cursor cannot be reused. |
| `get_chat_history` | `list_messages`, `get_messages`, `search_messages` | Different semantics and expanded search; grant each new code deliberately. |
| `send_message` | `send_text` | New code, reply/thread inputs and result; deliberately grant it and local write scope. Existing send grant cannot silently expand. |

Existing installations, codes, Definitions and Policies are unchanged by this design. After approval, a separately reviewed release must decide coexistence or removal, update Consumer instructions, and communicate breaking changes. No permission migration or automatic exposure follows a code rename. Default Exposition stays `get_me`; no automatic widening for enrolled Consumers.

## Small separately executable Luna slices

Do not assign or start these until the Person reviews the design and explicitly approves implementation work. Keep each slice focused, with happy-path and essential contract checks plus user documentation for behavior actually shipped. No deployment or real Telegram interaction is included without separate permission.

1. **Teleproto browser feasibility proof**: first implementation task after design review. Bundle/import the currently resolved teleproto package in a disposable browser fixture; exercise browser transport and relevant session dependencies with fake/stub inputs; inspect effectful method retry and flood-sleep behavior. Pass only when bundling/import and client construction work, synthetic identity/peer/dialog/history mapping works, and an effectful call cannot silently dispatch a second attempt. Fail on unsupported runtime/session dependencies or unbounded/unobservable retry behavior. No real login, message, LIVE deployment or production dependency. If unsuitable, document the limit, keep mtcute as primary, preserve the provider-neutral Client Port and continue without another speculative SDK.
2. **Domain models, canonical IDs and mtcute Client Port**: implement approved domain shapes and exact `get_peer` resolution in the provider-neutral port, with mtcute as the primary driver. Verify canonical ID mapping and a synthetic projection. No new Operation or permission until later slices.
3. **Telegram-local scopes and Person Settings**: bind policy to verified Consumer identity and Telegram account; default-deny new scoped Operations; keep legacy `get_me` response, grant and behavior. Implement independent read/write scopes, explicit wildcard and deny precedence, and Person-side peer selection independent of Consumer discovery. Desk Core Operation authorization remains necessary. Test one grant and one denial through discovery/direct lookup before projection.
4. **Read and discovery Operations**: implement approved `get_peer`, `find_peers`, `list_dialogs`, `list_messages`, `get_messages` and `search_messages`, with bounded page work and peer-level filtering for every nested projection. A conversation grant does not grant member private dialogs. Test one accessible result and one filtered/denied result; document exact-ID versus fuzzy discovery and non-exhaustive search.
5. **Text effects**: implement approved `send_text`, `edit_message`, `forward_messages` and `mark_read` with source/target checks, autonomous/deny mode, one dispatch, explicit acknowledgment and unknown outcome without resend. Test one acknowledged effect and one ambiguous response with a fake provider; document restrictions and uncertainty.
6. **Confirmation coordination**: create a separate Core follow-up design for a supported fresh Desk Operation Policy check after delayed Person confirmation. It must stay inside Desk and must not call Gate for online revalidation. Only after that mechanism is accepted and available may Resource `confirm` be implemented with a fresh Core Policy check plus current local scope/target checks. Until then, `confirm` refuses before dispatch. This issue changes no generic PDE code and does not solve the Core mechanism inside Telegram Resource.
7. **Extensions**: separately scope deletion, media and reactions when justified; determine effect permissions, payload limits and focused checks before implementation. Update usage docs only when behavior ships.

Every new Definition and grant is individually reviewed. No speculative compatibility framework or broad end-to-end campaign is required.

## Person decisions, recommended defaults

| Decision | Recommendation |
| --- | --- |
| Approve the proposed catalog, exact canonical `get_peer` lookup, ID grammar and eventual replacement of `get_chat`? | Review as a starting design; keep the current API until an explicitly reviewed migration. |
| Existing `get_me` response and grants during rollout? | Preserve the current identity schema, Default Exposition and already-authorized behavior. Do not require new local policy configuration for existing `get_me` access. |
| Initial local read/write scopes for new scoped Operations? | Deny by default; allow explicit peers or deliberate `all`, with deny precedence and separate read/write scopes. |
| Person-side peer selection? | Discover available peers from local Settings independently of Consumer grants; never bootstrap allowlists through Consumer discovery. |
| Default action mode? | Deny; allow autonomous only by explicit Person choice. Offer confirm only after the Core mechanism is accepted and available. |
| Migration and existing grants? | No automatic grant translation; preserve current behavior until a reviewed release and communicate new codes. |
| Thread/media and cross-dialog search? | Text and bounded search first; clearly expose unsupported features, defer byte transfer/reactions until separately designed. |
| Teleproto eligibility? | Run the bounded browser proof first after review; do not add it to production based on package declarations or documentation alone. |

## Review checklist

- [ ] Catalog has eleven distinct Operation codes and includes exact `get_peer({peerId})`, separate from fuzzy/name/username discovery; codes meet PDE naming limits.
- [ ] `get_peer` uses canonical exact IDs, resolves only peers available to the account, applies read scope, and does not reveal denied peer existence.
- [ ] Group/channel conversation access does not authorize members' private dialogs; participant metadata, search, forwards, reply targets and nested Dialog/Message/Peer projections obey each referenced peer's scope.
- [ ] Person Settings can discover/select available peers independently of Consumer access and can configure default-deny allowlists without circular discovery.
- [ ] Local policy binds verified `{gateId, accountId, consumerAccessId}` and Telegram account identity; missing policy/account mismatch denies scoped Operations; wildcard, deny precedence, and distinct read/write scopes are explicit.
- [ ] Desk Core Operation Policy remains necessary; Resource scopes are additional and no generic PDE policy DSL is proposed.
- [ ] Legacy `get_me` response, Default Exposition and already-authorized behavior remain unchanged; no silent grant migration or new local-policy requirement revokes it.
- [ ] Delayed `confirm` stays fail-closed until a separate accepted Core mechanism can recheck current Operation Policy after Person confirmation; no Resource-only simulation or Gate call is proposed.
- [ ] Teleproto browser proof is the first implementation slice, has explicit pass/fail checks and a no-live scope, and falls back to mtcute without blocking it.
- [ ] Revised slices cover models/IDs/Client Port, local policy and Settings, filtered reads, one-attempt effects, separate confirmation coordination and later extensions.
- [ ] Proposal remains unapproved; no implementation, dependency, Operation permission or deployment change is implied by this refinement.
