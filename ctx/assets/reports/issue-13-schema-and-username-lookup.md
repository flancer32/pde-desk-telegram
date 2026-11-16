# Issue #13: Operation Schemas and Exact Username Lookup

- Resolver: `flancer32/pde-desk-telegram`
- Status: implementation complete; commit, push and issue closure are recorded in GitHub.

## Delivered

Aligned the seven published input schemas with the Adapter contract. `list_messages.peerId` and `search_messages.query` are required; `search_messages.peerId` is advertised as optional. Other required and optional fields, closed input objects, page defaults and limits, and canonical peer/message ID bounds were audited against Adapter validation and the accepted API contract. Optional paging fields and `unreadOnly` remain optional.

Exact `@username` lookup now treats mtcute's typed `MtPeerNotFoundError` as no exact match. Matches already found among contacts are preserved. Other provider failures still become sanitized execution errors. The accepted API proposal now records this verified lookup behavior.

No Operation, dependency, policy, storage, authentication, deployment or provider behavior was added or changed beyond the named lookup failure handling.

## Verification

- `node --test test/unit/Adapter.test.mjs` — passed, covering all seven schemas, Adapter-required fields, peer-limited search, exact username found/missing, contact preservation and unrelated provider failure.
- `npm test` — passed: 15 unit, 30 browser, 3 composition and 1 package test.
- `npm run typecheck` — passed.
- `npm run build:web` — passed.
- `git diff --check` — passed.

No live Telegram account, login, message action or deployment was used. No dependency update was needed.
