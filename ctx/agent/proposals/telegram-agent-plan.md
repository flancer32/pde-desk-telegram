# Telegram Agent API: Review and Implementation Plan

- Path: `ctx/agent/proposals/telegram-agent-plan.md`
- Changed: `20261116`

Status: **proposal**, 2026-11-16; no implementation is authorized by issue #7. This is a review artifact, not a replacement for the current [product](../../docs/product/overview.md) or [Resource contract](../../docs/architecture/migration/v3-resource-contract.md). Resolver: `flancer32/pde-desk-telegram`; any Core coordination needs separate ownership and authorization. [Design](telegram-agent-api.md).

## Migration map

| Current code | Proposed destination | Compatibility and permission consequence |
| --- | --- | --- |
| `get_me` | `get_me` | Same code does not automatically make a changed result schema compatible. Retain current schema until reviewed; keep sole Default Exposition. |
| `search_contacts` | `find_peers` | Broader peer discovery, different query/paging and results. New code and explicit grant; existing contact grant is not transferred. |
| `get_chat` | `find_peers` / `list_dialogs` | Direct lookup is not equivalent; confirm actual use before removal. No automatic grant transfer. |
| `list_chats` | `list_dialogs` | New code and schemas, explicit grant; existing cursor cannot be reused. |
| `get_chat_history` | `list_messages`, `get_messages`, `search_messages` | Different semantics and expanded search; grant each new code deliberately. |
| `send_message` | `send_text` | New code, reply/thread inputs and result; explicitly grant it and local write policy. Existing send grant cannot silently expand. |

Existing installations, codes, Definitions and Policies are unchanged by this design. After approval, a separately reviewed release must decide coexistence or removal, update Consumer instructions, and communicate breaking changes. No permission migration or automatic exposure follows a code rename. Default Exposition stays `get_me`; no automatic widening for enrolled Consumers.

## Small separately executable Luna slices

Do not assign or start these until the Person reviews the design and phase plan. Each slice changes context first only when the corresponding decision is accepted; it includes focused happy-path tests, typecheck and relevant repository checks, plus user documentation for the behavior actually shipped. Do not deploy or use real Telegram without separate permission.

1. **Model and mtcute port**: implement canonical typed IDs, provider-neutral models and a narrow adapter around existing behavior; verify conversion and a synthetic projection. No new Operation or permission. Identify current result compatibility before replacing a schema.
2. **Read/discovery**: implement approved `find_peers`, `list_dialogs`, `list_messages`, `get_messages`, `search_messages` with bounded page work, scoped result filtering and new Definitions. Test one page and a denied result per applicable path; document availability, cursors and non-exhaustive global search. Depend on policy slice before exposing scoped read Operations.
3. **Local scope and settings**: bind policy to verified Consumer tuple and Telegram account, default deny, independent read/write lists, deny precedence, Person-controlled settings and pre-projection filtering. Test grant and denial for discovery and direct access; document local storage and account change. Core Operation authorization remains necessary.
4. **Text effects**: implement approved `send_text`, `edit_message`, `forward_messages`, `mark_read` with source/target checks, autonomous/deny mode, explicit provider acknowledgment and unknown outcome without resend. Test one acknowledged effect and one ambiguous response with fake provider; document restrictions and uncertainty. Depends on local scopes and retry audit.
5. **Confirmation coordination**: first design and obtain approval for a Core-supported recheck after delayed confirmation; identify owner and contract in a separate issue. Only after that integration exists, implement local confirmation, recheck both policies and resolved peer, test policy change during waiting and refusal, and document timeout semantics. Until then `confirm` refuses before dispatch.
6. **Portability proof**: after mtcute slices, perform the bounded teleproto fixture and browser bundle experiment specified in the design; report findings and dependency/transport tradeoffs. No second production driver or real account.
7. **Extensions**: separately scope delete, media and reactions when justified; determine effect permissions, payload limits and focused tests before implementation. Update usage docs only when shipped.

The order of slices 2 and 3 may be reversed; neither exposes new scoped reads before both are complete. Every new Definition and grant is individually reviewed. No speculative compatibility framework or broad end-to-end campaign is required.

## Person decisions, recommended defaults

| Decision | Recommendation |
| --- | --- |
| Approve proposed catalog, ID grammar, bounds, and retirement of direct `get_chat`? | Approve as a starting design, subject to preserving the current API until a reviewed release; revisit lookup if a concrete use requires it. |
| Initial local read/write scopes and newly enrolled Consumers? | Deny by default; allow explicit peers or deliberate `all`, with deny precedence. `get_me` requires an explicit local identity setting. |
| Default action mode? | Deny; allow autonomous only by explicit Person choice. Offer confirm only after Core coordination is proven. |
| Migration and existing grants? | No automatic grant translation; retain existing behavior until a reviewed breaking release and communicate new codes. |
| Thread/media and cross-dialog search? | Text and bounded search first; clearly expose unsupported features, defer byte transfer/reactions until separately designed. |
| teleproto eligibility? | Run the isolated proof after mtcute; do not add it to production based on its documentation alone. |

## Review checklist

- [ ] Catalog addresses unread/recent dialogs, peer location, history/thread, content search, reply/send/edit/forward and read state; effects and optional extensions are explicit.
- [ ] Each MVP Operation has input, result, limits, policy and shared outcome semantics; names meet PDE constraints; `get_chat` decision is explicit.
- [ ] Models include stable typed IDs, direction, sender, time, edits, reply/thread, unread/last message and honest media metadata. Paging and provider mapping are bounded and documented.
- [ ] Policy is indexed by verified Consumer tuple and Telegram account; independent read/write deny precedence applies to all discovery results and resolved targets.
- [ ] Confirmation is blocked pending an actual Core recheck mechanism, with no assumed cancellation or retry; policy changes cannot authorize stale work.
- [ ] Migration covers all six current Operations and prevents silent grant/default exposure expansion.
- [ ] Version-specific SDK evidence and open browser/retry questions are identified; teleproto proof is bounded and non-live.
- [ ] Plan covers context, implementation, deterministic tests and user documentation per slice; no code/deployment/live Telegram in this issue.
- [ ] Person reviews the decisions before implementation tasks are assigned.
