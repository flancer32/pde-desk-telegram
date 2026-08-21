# Architecture Decisions

- Path: `ctx/docs/architecture/decisions.md`
- Changed: `20260820`

## Decision 1: Preserve Standalone History While Integrating Through Shared Contracts

- **Decision:** preserve the independently testable Telegram slice while treating `@flancer32/pde-sdk` as the canonical PDE↔Desk boundary.
- **Rejected alternative:** invent a Telegram-local PDE protocol or depend on `@flancer32/pde-runtime` implementation or transport.
- **Reasoning:** the Desk initially evolved standalone before the shared runtime and contract package existed. `@flancer32/pde-runtime` now exists; interoperability belongs to the shared contract package.

## Decision 2: Keep Credentials in the Telegram Desk Trusted Boundary

- **Decision:** Telegram credentials and reusable user-session secrets remain inside the Telegram Desk trusted boundary, outside Personal Digital Embassy and model-visible context.
- **Rejected alternative:** let the agent invoke Telegram directly with account credentials.
- **Reasoning:** delegated capability access must not become unrestricted account access.

## Decision 3: Use the TeqFW Native ESM Package Baseline

- **Decision:** source is a Node.js ESM package with a canonical `teqfw.fw.di.namespaces` mapping rooted at `src/`.
- **Rejected alternative:** use legacy namespace metadata or a TypeScript runtime/transpilation layer as the initial baseline.
- **Reasoning:** the repository follows the current TeqFW ESM and DI package conventions.

## Decision 4: Use TDLib for the First User-Account Integration

- **Decision:** use TDLib's JSON/native interface for the first Ubuntu-compatible Telegram user-account integration.
- **Rejected alternative:** implement MTProto directly for that first user-account slice.
- **Reasoning:** TDLib supports user-account authorization and durable client state. Bot API is the separate mechanism for the current narrow bot slice. Direct MTProto remains a future escape hatch when TDLib cannot expose a required user-identity capability.

## Decision 5: Keep Authorization in PDE Runtime

- **Decision:** PDE Runtime evaluates the PDE Owner's policy and authorizes or rejects requests before Desk invocation. For this Desk, the PDE Owner is the represented Principal. The Telegram Desk does not implement grants, authorizers, policy storage, or permission evaluation; it determines Telegram capability compatibility after authorization.
- **Rejected alternative:** embed Principal authorization logic or an allow-all authorization abstraction in the Telegram Desk.
- **Reasoning:** authorization is common PDE policy, while the Desk's stable responsibilities are Telegram operation semantics, credential isolation, Telegram Identity-to-adapter resolution, compatibility, execution, and factual outcomes. Standalone development uses a trusted local harness with no package authorization layer.

## Decision 6: Separate Deterministic, Test DC, and Production Testing

- **Decision:** use fake-boundary deterministic unit tests for ordinary `npm test`; real TDLib and Telegram Test DC for opt-in integration tests; and a separate, rare Production acceptance smoke test restricted to the authenticated Principal's verified Saved Messages chat.
- **Rejected alternative:** use Production Telegram for ordinary integration, permit an acceptance chat configured by the harness, or make Test DC optional.
- **Reasoning:** the levels prove different properties. Unit tests provide deterministic behavior without external effects. Test DC validates the real TDLib and Telegram protocol stack without touching Production. Production acceptance proves the narrowly scoped personal-account smoke path while preventing arbitrary external recipients. Test DC and Production session/database/files state must remain separate, and the acceptance boundary must not constrain the product capability surface.

## Decision 7: Use TeqFW CLI for Trusted Local Authorization

- **Decision:** publish `pde:desk:telegram:authorize` in the `pde:desk:telegram` namespace as a metadata-declared finite TeqFW CLI command and use the CLI lifecycle plugin contract for adapter cleanup. Use `:` between namespace parts because TeqFW CLI command ids are opaque strings and its established command convention is colon-separated.
- **Rejected alternative:** keep a package-owned executable that manually constructs a Container and loads configuration, or expose Desk operations as local CLI commands.
- **Reasoning:** the standard host loads configuration once, resolves only the selected command, owns signals and exit status, and performs deterministic lifecycle shutdown. Interactive authorization remains a narrow trusted setup action; exposing Desk operations through CLI would create a second execution route that bypasses the PDE authorization boundary.

## Decision 8: Route Shared Operations Through Explicit Identity Bindings

- **Decision:** expose the two Telegram operation IDs through shared `Operation Descriptor` handlers. The handler receives `External Identity` in `Desk Invocation`; a Desk-internal ephemeral binding resolves it to either the TDLib user adapter or Bot API bot adapter.
- **Rejected alternative:** add `telegram.bot.*` operation IDs, put identity or token in operation input, or silently use a default adapter.
- **Reasoning:** identity is an execution/authority dimension distinct from operation semantics. Explicit routing preserves the shared PDE contract, makes incompatibility observable, and keeps credentials and identity configuration inside the Desk boundary without introducing a registry or persistence subsystem.

## Decision 9: Use Built-in Fetch for the Narrow Bot API Slice

- **Decision:** implement only Bot API `getMe` and `sendMessage` with Node.js built-in `fetch`; a send network failure after dispatch is `uncertain` and is never retried.
- **Rejected alternative:** add a bot framework or retry ambiguous requests.
- **Reasoning:** the vertical slice needs two simple JSON methods, and avoiding a framework limits dependency and duplicate-side-effect risk.
