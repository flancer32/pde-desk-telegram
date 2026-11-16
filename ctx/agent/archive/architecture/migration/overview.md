# Browser Telegram Migration Plan

## Retained Plan Scope

This plan records the unchanged version-specific migration design. It is historical evidence, not the active isolated-Desk architecture or a required target execution sequence. Read [package target architecture](../../../../docs/architecture/overview.md) and the canonical independent Desk contracts for active responsibility.


- Path: `ctx/agent/archive/architecture/migration/overview.md`
- Changed: `20261018`

## Decision and evidence

The requested outcome is a Telegram Resource Adapter embedded in the browser Personal Runtime of PDE v2.
The user selected `v0.x` for the previous version and a new browser implementation in `main`.
Local branch `v0.x` points to `73ab307b157a911b3e8fca541c9195ae39096390`, the clean original `main`/`origin/main`.
No commit or remote push is implied by this migration work. npm version `0.2.0-dev.0` marks a development
slice, not PDE ecosystem version or SDK API version.

The POC was cloned separately into sibling `pde-poc-desk-tg-web` at
[e49e9c1d754820ebaafb7c5c19737c12239e1b21](https://github.com/flancer32/pde-poc-desk-tg-web/tree/e49e9c1d754820ebaafb7c5c19737c12239e1b21).
Its README records human-confirmed real authorization, getMe and reload session reuse. Its automatic
checks cover callback flow with fakes and initial browser loading, not real authenticated acceptance.
The new package has not inherited that acceptance evidence merely by copying its helpers.

Analysis began with `pde-sdk` public README, product domain/trust documentation and consumer contracts.
That package owns common PDE meaning and retains the monolithic Desk/Capability/Permission/Registry
programming model. The second application's executable Adapter boundary is now SDK Core/Desk; mixing
these APIs would recreate the previous Runtime dependency. `pde-desk-echo` demonstrates both retained
legacy code and the accepted new Adapter path; use its `src/Adapter.mjs`, `web/init.mjs` and CLI mounting
pattern, not its legacy Desk facade/lifecycle.

## Package map

This map reflects package metadata, public documentation and the affected composition sources; it is
not a full audit of every implementation or proof that all packages satisfy their stated contracts.

| Packages | Observed role | Telegram migration use |
| --- | --- | --- |
| `pde-sdk` | Common PDE product vocabulary; shared legacy Desk Registry/authorizer contracts | Product orientation; no legacy runtime dependency in the new Adapter |
| `pde-runtime` | Previous Node Runtime, Owner setup and Desk invocation | Retained only with previous Telegram Desk on `v0.x` |
| `pde-sdk-core`, `pde-sdk-desk` | Current bounded schemas, Operation policy, descriptor/change/invocation contracts | Direct public contract dependencies |
| `pde-sdk-prt` | Public Hub–PRT protocol contract | Host/transport responsibility; not an Adapter dependency |
| `pde-prt-core` | Adapter registry, local Exposure and dispatch | Hosts the Adapter without exposing internal APIs to it |
| `pde-prt-hub` | PRT-side Hub relationship/Connection implementation | Carries accepted Invocation/result; no Telegram-specific transport |
| `pde-prt-app` | Browser/Node composition, Desk discovery, enablement/Exposure controls, Echo smoke | Consuming browser host requiring the integration stages below |
| `pde-hub-app` | Concrete server composition and human surfaces | Existing generic Binding/Invoker/Permission/MCP flow |
| `pde-hub-person`, `pde-hub-auth`, `pde-hub-access`, `pde-hub-invite` | Human identity, authentication, access and enrollment owners | No Telegram changes required for first integration |
| `pde-hub-prt`, `pde-hub-oauth`, `pde-hub-permissions`, `pde-hub-mcp` | Pairing/protocol, Invoker OAuth, Permissions and MCP projection | Generic Telegram Exposure/Invocation through existing contracts |
| `pde-hub-core` | Small foundational package | No new Telegram domain role inferred |
| `pde-desk-echo` | Implemented new SDK Adapter, browser initializer, static mount and assembled smoke reference | Executable integration pattern and bounded validation model |
| `pde-desk-telegram` | Previously TDLib/Bot API and Runtime-protected QR setup; new browser foundation in `main` | Owning package for this migration |
| `pde-desk-files`, `pde-desk-porkbun`, `pde-desk-tmpl`, `pde-desk-world-map` | Other Desk packages at differing migration stages; some still consume legacy SDK | Do not use as proof of new SDK conformance |
| `pde-skill` | Canonical cross-package responsibility/verification guidance | Target responsibility map; no implementation dependency |
| `pde-poc-desk-tg-web` | Standalone browser mtcute authorization/getMe experiment | Reuse protocol/session learning and callback tests; no PDE integration exists |

Key source evidence: SDK Desk consumer skill and `types.d.ts`; Echo Adapter and browser initializer;
PRT App `web/composition.mjs`, `src/Desk/Discovery.mjs`, CLI mounts and `web/worker.mjs`; old Telegram
`src/Adapter/Tdlib.mjs`, `src/Service/Desk.mjs`, web handlers and tests available on `v0.x`;
POC `web/app.js`, `web/authorization.js`, import map and configuration handler.
Exact installed SDK revisions belong in the new lockfile and verification record.

## Ownership and call path

```text
Invoker → Hub OAuth / current Permission / MCP
        → existing Hub–PRT protocol over the current Binding
        → current PRT-local Adapter enablement / Exposure / input policy
        → telegram Adapter.invoke(operationCode, input, context)
        → browser-owned mtcute client → Telegram
```

The Hub receives descriptors, selected Exposure and permitted results. It never receives the Telegram
session, phone/code/password or private configuration. PRT checks current local policy even if Hub
Permission or a cached Tool list says a call is allowed. SDK IDs in Invocation context correlate work;
they do not themselves authenticate or authorize it. The Adapter does not recreate the legacy opaque
Desk Permission/authorizer gate. SDK Desk v1 restrictions describe supported scalar membership fields;
PRT/Hub owners enforce their current Operation policy. API version one and PDE iteration two differ.

Browser origin/profile is the session ownership boundary. The serving origin/scripts are trusted with
that material. Node can serve pinned static assets but must not become a Telegram session proxy.
Application API ID/hash must reach mtcute; do not claim API hash delivered to JavaScript remains a
server secret. The POC `/runtime-config` endpoint is a development convenience, not production authority.

## Initial migration foundation — 2026-10-11

The initial `main` migration replaced the prior source/dependency/test surface with:

- SDK Desk Adapter Code `telegram`, one Operation `get_me`, direct bounded JSON identity;
- browser session seam, generation checks against stale in-flight completion, and availability events;
- POC-derived phone/code/2FA callback flow, lazy mtcute construction and whole-client-lifetime Web Lock;
- declarative initializer and allowlisted Node static mount, without Node Telegram execution;
- SDK Core/Desk dependencies and pinned `@mtcute/web@0.32.3`;
- deterministic tests and current context/consumer skill, with prior context labelled historical.

`Session.attach()` is a trusted local setup seam, not an Invoker Operation. Initially all Resource calls
are unavailable. The descriptor remains stable after authorization failure, detachment or transport loss.
Only `userId`, optional names and username are projected. Unknown/raw provider fields never escape.
An upstream read failure conservatively detaches; the local setup owner must close its connection handle
before retrying. There is no automatic reauthorization/retry. close is local teardown, not Telegram logout.
The helper now cancels unfinished authorization with an AbortSignal, and the setup form owns
page-lifecycle cleanup, explicit close, retries and Telegram logout. It excludes duplicate pending setup flows.

The package mounts its local setup entry and pinned npm dependency sources. PRT App now installs the
versioned artifact, supplies the import map and mounts setup using its existing Container. Telegram starts
disabled and session authorization itself creates no Exposure or Invoker grant.

## Reuse and replacement

| Previous component / POC component | Target handling |
| --- | --- |
| TDLib native bridge, prebuilt library, filesystem profiles | Leave on `v0.x`; replace with browser mtcute/IndexedDB. No session/key conversion |
| Bot API token/config/router | Leave on `v0.x`; personal-account browser MVP only. Add bots separately if required |
| Legacy Desk descriptors, dotted IDs and `{status,result,error}` envelopes | Explicit new Codes/schema/direct JSON; no claimed wire or policy compatibility |
| Legacy Capability permissions / Registry lifecycle | Replace with SDK Desk descriptor/change contract and host-owned Operation policy |
| Runtime Owner guard, server QR/SSE, delegation editor | Leave on `v0.x`; replace with local PRT human setup and generic Exposure controls |
| POC `authorization.js` and callback tests | Adapt into package browser setup; preserve retries and error redaction |
| POC `app.js` origin lock, lazy lifetime and IndexedDB name | Extract into reusable setup ownership; do not retain page-global never-ending orchestration |
| POC Node server and `/runtime-config` | Do not copy into production package; browser host owns configuration/delivery |
| POC HTML/CSS/import map | Reuse browser requirements/import graph as evidence; integrate into PRT UI/assets rather than ship a second application |
| Existing chat/message validation and uncertain-send tests | Port semantics to mtcute-specific evidence when each Operation is added; old TDLib tests do not prove mtcute behavior |

## Staged implementation and acceptance

| Stage / owner | Change and invariant | Required evidence / completion | Rollback and transition risk |
| --- | --- | --- | --- |
| 0 — Telegram package (started here) | Preserve old branch; new SDK Adapter/getMe/session seam. No session export or authority migration | Deterministic contract/DI/session/lock/artifact checks; explicit limits on fake browser evidence | Switch clean worktree to `v0.x`; browser state is independent of TDLib state |
| 1 — Telegram package | Complete local setup component: phone/code/2FA, session restoration, explicit cancel/close/retry, revocation/logout, safe transient-input clearing | Real browser local ESM/WASM load; generated fake config for automatic UI flow; lock contention between two tabs; reload restore; native IndexedDB ownership; no credentials to server/Hub. Separate human real-account login acceptance | Disable Adapter; preserve browser profile. Do not clear whole PRT storage. Logout/revocation is not reversible by code rollback |
| 2 — `pde-prt-app` + Telegram package | Install candidate; mount dependency graph; setup UI resolves the same Session singleton as runtime Adapter; persisted enablement/Exposure; update service-worker assets | Real browser DI + same session identity; initially disabled; getMe unavailable before login; no calls without selected Exposure; close/revoke changes Availability without Capability publication/removal | Disable/uninstall candidate and remove its Exposure deliberately. Exposure narrowing may prune Hub Permission; re-enabling must not silently restore it |
| 3 — PRT App integration with generic Hub | Publish Telegram identity Operation; explicit human Hub Permission; authenticated MCP call reaches browser-local session | Pair actual Hub/browser PRT, authorize Invoker, grant `get_me`, call and compare normalized identity. Refuse local disable/revocation, foreign Binding, denied Permission, offline browser and expired invocation. Confirm Hub never receives Telegram secrets | Remove Telegram Exposure/grants. Do not reset Binding or Hub state for ordinary failures. No new Hub Telegram-specific module |
| 4 — Telegram package + PRT controls | Add bounded `list_chats`, `get_chat`, `get_chat_history` and optional contacts/search one at a time | Explicit schemas, stable string IDs, bounded limits/pagination, supported direct membership restrictions (e.g. `chatId`), no malformed output success, policy filtering before private data leaves PRT | Remove new Exposure; keep read-only identity. List/discovery Operations require explicit policy design because input membership alone does not filter their output |
| 5 — Telegram package + assembled acceptance | Add `send_message` only after mtcute send/correlation and uncertainty contract is specified | One explicit human-approved Saved Messages/test-chat send; target/text validation; deadline/abort before dispatch; uncertain post-dispatch outcome; no automatic resend; inspect hidden client/library retry behavior | Disable sends. Already sent messages are external effects; code rollback cannot undo them. Retain manual reconciliation, not replay |
| 6 — package/release owners | Close migration gaps, publish version-matched consumer skill and artifact | No legacy runtime imports/deps/assets; clean host smoke; explicit supported browser/lifecycle profile; changelog and exact SDK/library evidence | Previous branch remains maintainable; no automatic authority/session conversion between versions |

Stages 1–3 establish the first usable v2 Telegram desk end to end. Stages 4–5 add the useful chat/messaging
surface without making their absence block the identity integration. Each stage finishes owning-package
checks first, then only its affected host/public boundary; do not rerun every ecosystem suite.

## Decisions and constraints for follow-up

- Start with one personal Telegram account per installed Adapter; `telegram` is the package-local Code,
  matching current host conventions, not a claim of a global registry. Multi-account selection stays
  inside the Adapter and needs explicit local Resource/input-policy design before expansion.
- Retain POC mtcute database name initially. Same-origin POC state may therefore be reused; verify the
  displayed account before exposing it. Never silently merge databases or reuse a Test DC profile in Production.
- Current PRT App keeps its DI/execution in the page. Integrate there first. A dedicated worker could
  improve responsiveness but changes UI/client ownership and RPC/cancellation; do not add it until needed.
- Background/suspended/closed browser execution is not guaranteed. Hub-visible Capability is independent
  of online execution availability. There is no offline send queue or unattended browser execution promise.
- Local import map must include the full mtcute ESM dependency graph and reachable WASM URLs. Inspect
  existing PRT App vendor mounts and service-worker cache; current worker has an Echo-specific source list.
  Never cache application configuration or session/login data. Pin asset/dependency revisions together.
- Explicit local close, Telegram logout/revocation and deleting local storage are distinct actions.
  Telegram-only deletion must preserve PRT Core identity and Hub credentials. Old TDLib storage remains
  untouched; restoring `v0.x` does not import a browser session.
- Any identity/read output returned to an authorized Invoker is permitted Data, not a secret credential.
  Still minimize fields and never pass mtcute's full objects, error bodies or authorization state to Hub logs.
- Current SDK policy supports only declared direct scalar membership. Broader resource-specific filtering
  must be implemented/verified locally; do not invent a generic permission-subset model or rely on a list
  Operation's `limit` restriction to authorize individual chats.
- Future sends must investigate mtcute's internal reconnect/retry semantics. A host deadline does not
  prove Telegram did not perform an already-dispatched effect; no uncertain outcome becomes false success.

## Verification record interpretation

Automated package checks establish the deterministic contract/lifetime slice only. Real Telegram login,
MTProto transport, IndexedDB persistence, browser deployment and authenticated Hub-to-Telegram execution
need their own staged observations. Record commands, package/dependency revisions and actual results;
report validator baseline limitations separately. Do not read local credentials to make these checks pass.

## Foundation verification — 2026-10-11

Working tree based on `73ab307b157a911b3e8fca541c9195ae39096390` (uncommitted browser migration).
Lockfile: SDK Core `94c56842ab5a12c1b93cace3cbc7c65cf953ab98`, SDK Desk
`426ee4d2f26230f34576334c373a294498bcbf72`, mtcute web `0.32.3`, TeqFW DI `2.11.0`.

- `npm test`: 18 deterministic tests passed (7 unit, 1 real DI/SDK, 9 browser-profile, 1 artifact).
- `npm run typecheck`: passed.
- `npm run check:context`: passed, zero errors/warnings.
- `npm run check:topology`: passed, zero violations.
- `npm run check:esm`: package-root check passed, zero violations after correcting the new type map.
- `git diff --check`: passed.
- Existing PRT App `loadDeskComposition()` accepted the actual Telegram initializer in an isolated Node
  smoke with explicit origin/loader. This proves declaration compatibility, not mounted browser execution.

Tests/ESM validation required permission to spawn child Node processes outside the restricted sandbox.
Initial failing SDK reference-equality/test-type assertions and new type-map errors were fixed; no runtime
failure was suppressed. No live Telegram login, send, browser persistence or assembled Hub call was performed.

## Implementation progress — lifecycle and browser integration

Stages 1–3 implementation is present; live Telegram acceptance is still pending.

- Setup supports phone/code/2FA/restoration, AbortSignal cancellation during a pending challenge,
  duplicate-flow exclusion, close, explicit Telegram logout and pagehide input/client cleanup.
- PRT App consumes `vendor/flancer32-pde-desk-telegram-0.2.0-dev.0.tgz` with lockfile integrity,
  rather than relying on an unpublished remote branch or sibling source checkout. This reviewed snapshot
  must be rebuilt whenever published Telegram package files change. A later canonical published package
  can replace it; no remote package/repository was published implicitly.
- Optional local setup is declared by the Desk initializer, confined to its mount and loaded with the
  same browser Container as the runtime Adapter. PRT remains Telegram-protocol agnostic.
- Local import-map delivery and a scoped public ESM/WASM cache are implemented. Full PRT reset deletes
  Telegram-owned IndexedDB before Core identity, while Telegram logout leaves PRT/Hub storage intact.
- Telegram package deterministic checks: 22 tests passed, including cancellation of a stalled logout. New ESM dependency metadata passes root validation.
- PRT local profile: 66 tests passed, including vendored integrity and Telegram cache admission; type/context/topology/ESM checks passed before final documentation update.
- `telegram-browser.test.mjs`: actual Chromium mobile UI, real npm ESM/WASM loading, cancellation, native
  storage restoration with a deterministic Telegram client, password clearing and selective logout passed.
- `telegram-mcp.test.mjs`: actual local HTTPS Hub, browser PRT, human pairing/login, OAuth, Permission,
  qualified/merged MCP identity, denied Invoker, Exposure pruning/non-restoration/regrant, PWA/full-profile
  restart and closed local session refusal passed. The Telegram provider is deterministic; no live
  account or real Telegram authorization keys were used.

At this checkpoint stages 4–5 and live-account/controlled-send acceptance remained required.
The subsequent implementation/verification record below supersedes that implementation status.


Basic real CLI composition and existing Chromium multi-window reset passed after Telegram integration.
The reset check covers owned-store deletion ordering and preserves unrelated data; live Telegram revocation
is intentionally a separate confirmed action. The browser ESM/WASM check instantiated actual mtcute WASM
and executed its SHA-256 primitive; this does not establish MTProto transport.

## Chat/send implementation and artifact verification — 2026-10-11

At this checkpoint required stages 4–5 code was implemented; contacts/search were not part of that slice.
The 2026-10-13 contact-search record below supersedes that contact implementation status.

- `list_chats` uses a finite 1..20 provider limit/chunk size and opaque, bounded session-local pagination.
  It deliberately exposes account-wide discovery including archived/pinned chats and has no chat filter.
- `get_chat` uses `getPeer` for private users as well as group/channel peers. `get_chat_history` takes
  1..10 messages and a canonical beforeMessageId, returning descending message IDs, UTC dates and text.
  All addressed reads/send declare direct scalar chatId membership; malformed IDs/results are refused.
- `send_message` sends plain text once, with previews disabled. Confirmed requires matching target/text
  and a valid message ID. Post-dispatch errors, missing/malformed acknowledgment, detach, abort or local
  deadline return uncertain. Adapter rechecks cancellation before returning a confirmation.
- mtcute 0.32.3 source inspection established one randomId per sendText invocation, request reuse for
  network-manager migration and serialized RPC reuse when session-connection re-enqueues pending work.
  The Adapter never starts a second sendText for uncertainty. Capacity/replay refusal applies to 128
  accepted invocation IDs per attached session, without durable restart idempotency.
- A 250ms reserve precedes the host deadline; suspension/network interruption may still prevent a reply.
  Generic host timeout/lost result must therefore be treated as uncertain, never as proof of no effect.
- Version-matched README/consumer skill and the local PRT artifact are updated. Current tarball
  `flancer32-pde-desk-telegram-0.2.0-dev.0.tgz` SHA-1 is `c7b0b14474dd2d0a3d9139d4ed420a2da51577b2`;
  package-lock records exact SHA-512 integrity. No remote publication, commit or push was performed.

Telegram deterministic profile: 29 tests passed; type/context/topology/package-root ESM checks and
`git diff --check` passed. The send suite covers lost/mismatched/throwing acknowledgment, cancellation,
teardown, deadline and repeated invocation ID; a final Adapter test covers cancellation after the
Session acknowledgment but before Adapter completion.

PRT deterministic local profile: 67 tests passed; type/context/topology/package-root ESM checks passed.
An installed-namespace boundary test proves current local Exposure rejects other chat IDs before
read/send dispatch, and removal refuses further effects. Chromium UI/actual ESM/WASM tests passed.
The assembled actual HTTPS Hub/Chromium PRT/OAuth/MCP test passed on the exact final artifact, including
human chatId controls, projected schema membership, chat/history/discovery output, confirmed/uncertain
send and exactly one provider invocation per accepted send. The Telegram provider in those automatic
checks remains deterministic. Earlier Echo/basic CLI/reset regression checks remain applicable because
this follow-up changed Desk operations, fixtures and documentation, not host lifecycle/reset logic.

The owner explicitly approved one live Saved Messages send of `PDE v2 Telegram integration check`.
A separate temporary loopback PRT/HTTPS Hub harness now awaits owner browser login and PDE pairing.
It uses no Telegram mock, reads no private configuration, and never asks for Telegram credentials over
chat/stdin. Only the PDE pairing code crosses that control channel. The harness grants only the needed
Operations, restricts addressed calls to the live account's own userId, checks identity again before
sending, and writes a no-retry marker before the sole send invocation. It prints no keys/raw history.
Live acceptance has **not yet passed**; completion requires actual login/restoration, live reads,
confirmed/reconciled single send and owner verification in Saved Messages. Stage 6 documentation and
local distribution are prepared; the full migration goal stays open until this acceptance is resolved.

## Live verification handoff

The owner chose to perform real-account verification manually after the temporary automatic harness
ended on an unavailable Telegram session. No live send was dispatched. A replacement harness is alive
on the same loopback ports and waits indefinitely for stdin before pairing; no pairing code is fed
after this handoff, so the automatic stages do not start. An explicit no-send guard also prevents its
sole send path from dispatching. Server lifetime is not tied to a user-login timeout at this wait.
Real login/restoration, live reads and the controlled send remain unverified and belong to the owner's
manual acceptance. Do not resume automatic live pairing or sending without a new explicit request.

## Live identity verification and release handoff (2026-10-11)

The owner completed real Telegram login, PRT pairing/activation and Adapter enablement. A separate
read-only OAuth Invoker with only `telegram.get_me` Permission successfully obtained the real account
identity through HTTPS Hub → MCP → connected PRT → browser Telegram. Personal output was withheld.
No real Telegram send was attempted; live history, restoration and send acceptance remain manual
follow-up checks. The owner requested shutdown, commit/push and production deployment of both hosts.
The temporary loopback Hub/PRT stand was stopped; its synthetic database is not production state.

## Contact search Operation — 2026-10-13

Stage 4 adds `search_contacts` over the attached browser-local mtcute account's actual contact list.
Inputs: trimmed 2–100-code-point query, optional integer limit 1–20 (default 10). Output: at most 20
contacts in provider order, positive canonical decimal userId and optional bounded names/username.
Match NFKC-normalized case-insensitive first/last/full name and username with optional leading @.
No global search, phone lookup, mutation, polling, synchronization or additional contact persistence.

This is account-wide discovery: independent current Exposure and Permission are required, with no
contact membership restriction. Limits cannot prevent repeated enumeration; discovered IDs never
create chat/history/send grants. Host authority/transport and local login/storage ownership stay intact.
Reads have no write effects and may be invoked again deliberately; no automatic retries are added.
Invalid input, malformed provider data and failures use existing fixed error classifications.
Revision checks block detached/replaced-account output; Adapter rejects aborted/expired completions.
No SDK extension is required: trimmed lengths/canonical IDs supplement the existing schema profile
as local domain validation. Deterministic Session/SDK tests cover this slice; actual authorized
Telegram and assembled Hub/MCP contact acceptance remain explicit manual work.

Verification on Node 22.12.0 with pinned mtcute web 0.32.3 and unchanged installed SDK revisions:
`npm test` passed 42 deterministic tests; `npm run typecheck`, `npm run check:context` (zero errors/warnings),
`npm run check:topology` and `npm run check:esm` (valid, zero violations), and `git diff --check` passed.
Artifact/ESM checks required execution outside the sandbox because local child spawning returned EPERM.
No live Telegram requests or new assembled Hub/MCP contact acceptance were performed.

## Message and Reaction Contract Separation (2026-10-18)

The current browser `get_chat_history` remains content-only and must not acquire reaction snapshots as part of migration. The retained Node/TDLib v1 branch now removes reactions from both message-read outputs and gives failed explicit reaction items `totalCount: -1` alongside failure status/error. These operation names, schemas and the TDLib session are not browser APIs. Consumers moving between profiles must use the actual published descriptor; main currently declares no separate reaction operation.
See the active [decision](../../../../docs/architecture/overview.md) and the self-contained [consumer notes](../../../../../skills/pde-desk-telegram/references/reactions-migration.md). This main update preserves the existing history shape and adds regression coverage; it is not a new provider, permission grant or deployment.
