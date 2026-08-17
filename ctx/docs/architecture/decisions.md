# Architecture Decisions

- Path: `ctx/docs/architecture/decisions.md`
- Changed: `20260817`

## Decision 1: Develop the Telegram Tool Standalone First

- **Decision:** prove the Telegram-specific capability independently before integrating with a common DCR Runtime.
- **Rejected alternative:** invent the future DCR Runtime protocol or make temporary host scaffolding authoritative.
- **Reasoning:** the runtime does not yet exist; the tool must remain independently testable and adaptable.

## Decision 2: Keep Credentials on the Trusted Side

- **Decision:** Telegram credentials and reusable user-session secrets remain outside Alarisa and model-visible context.
- **Rejected alternative:** let the agent invoke Telegram directly with account credentials.
- **Reasoning:** delegated capability access must not become unrestricted account access.

## Decision 3: Use the TeqFW Native ESM Package Baseline

- **Decision:** source is a Node.js ESM package with a canonical `teqfw.fw.di.namespaces` mapping rooted at `src/`.
- **Rejected alternative:** use legacy namespace metadata or a TypeScript runtime/transpilation layer as the initial baseline.
- **Reasoning:** the repository follows the current TeqFW ESM and DI package conventions.

## Decision 4: Use TDLib for the First Personal-Account Integration

- **Decision:** use TDLib's JSON/native interface as the primary Ubuntu-compatible Telegram client mechanism.
- **Rejected alternative:** model the product on the Bot API or implement MTProto directly for the first slice.
- **Reasoning:** TDLib supports personal-account authorization and durable client state while keeping the conceptual capability source the Telegram User API / MTProto API. Direct MTProto remains a future escape hatch only when TDLib cannot expose a required User API capability.
