# Architecture Behavior

- Path: `ctx/docs/architecture/behavior.md`
- Changed: `20261018`

## Implemented Desk Flow

The transitional local harness may use legacy two-argument facade.
Canonical package path is shared descriptor handler flow:

1. TeqFW host resolves `Pde_Desk_Telegram_Api_Desk$` through namespace metadata/DI.
2. `operations()` returns descriptors for account, contact, chat list/get/search/history, and send operations.
3. In deployed integration, Runtime supplies already authorized operation input plus `Desk Invocation.resourceConnection` and its safe authorization result separately. Send, chat get, and chat history may be authorized against exact `telegram:chat:<chatId>` or one-segment `telegram:chat:*`; longer terminal-star masks are also Runtime-wide policy. The concrete `chatId` is still explicit input, and the Desk never interprets masks.
4. Desk rejects undeclared operation/invalid input, resolves exact Resource Connection binding, and checks selected adapter compatibility.
5. `telegram.account.getMe` calls TDLib or Bot API and returns normalized account identity.
6. TDLib chat reads load/consume known chat updates, call chat/history commands as needed, and return stable chat/message DTOs; Bot API connections report technical incompatibility.
7. `telegram.message.send` calls selected adapter. TDLib result is pending evidence; Bot API response is terminal evidence.
8. Correlated TDLib success returns final message identity and `success` outcome.
9. TDLib failure/deletion returns `failed` outcome.
10. Timeout/missing terminal evidence returns `uncertain`, removes correlation, and never resends.
11. Lifecycle plugin closes native TDLib resources during TeqFW host shutdown.

## Owner Web Telegram Setup

1. Runtime authenticates the Owner and protects `/desk/telegram/` and its private API.
2. The Desk lifecycle registers its package-owned static source and protected handler.
3. The Owner starts a QR-only TDLib flow; the server renders the current QR image and publishes safe SSE state/revision updates.
4. A protected one-time POST may forward a bounded 2FA password only in `WaitPassword`.
5. Success, failure, replacement, expiry, cancellation, session expiry, and shutdown clear private flow material.

This is setup-only.
It does not create PDE Owner Session, authenticate an external Client, perform OAuth, or authorize a Desk operation.

## Bounded Message Delegation Editor

1. Dashboard creates an opaque configuration session for one connected Client and opens the Desk-declared component in its modal dialog.
2. The component requests known Telegram chats through the protected Desk API.
3. The Person selects one or more chats and confirms inside the component.
4. The handler sends only selected stable chat IDs with the opaque session to Runtime's narrow completion service; Runtime validates, normalizes, stores, replaces, and audits the Delegation.

## Authorized Invocation Boundary

1. Client requests Telegram Capability over Owner Resource through Runtime.
2. Runtime validates access token, establishes trusted Client context, and evaluates active Owner Delegation.
3. On allow, Desk receives authorized `resourceConnection` and a safe authorization result through `@flancer32/pde-sdk`.
4. Desk resolves Telegram Resource Connection → credential/session → adapter, checks technical compatibility, and executes.
5. Technical incompatibility remains Desk execution failure, not Runtime authorization denial.

## Failure and Recovery

- Invalid `chatId`, empty text, unknown operation, and extra fields fail deterministically.
- Missing credentials, unready session, unavailable native TDLib, and adapter errors return safe outcomes.
- Malformed adapter success cannot become public success.
- Timeout remains uncertain and does not trigger retry.

## Separate Message and Reaction Reads

History and individual message reads return content and reply metadata without reactions. They neither publish provider reaction snapshots nor issue hidden reaction-list requests.
Reaction reads use the explicit `telegram.message.reactions` operation and separately granted `telegram.reactions.read` Capability. Inputs select bounded message IDs in one chat, never credentials or authority.
Each message independently returns a successful non-negative non-paid count or `status: failed`, `totalCount: -1` and a safe error. Detail reads validate complete list pagination before publishing type aggregates. A failure never includes a partial breakdown.
Transient grouping/duplicate state is local to the invocation; no durable cache or synchronization process is added.
The consumer selects the period, requests reactions for every message in it, excludes unknowns and declares any incomplete coverage. It owns ranking and includes all messages tied at the fifth-message cutoff.
