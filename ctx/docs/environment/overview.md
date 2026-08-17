# Environment Overview

- Path: `ctx/docs/environment/overview.md`
- Changed: `20260817`

## Runtime Model

The current project is a Node.js package baseline using native ESM and requiring Node.js `>=20`. It is developed as a standalone Telegram integration component while the common DCR Runtime is not available.

No deployment topology, long-running host process, or production orchestration model is currently defined in this repository.

## External Dependencies

- A personal Telegram account and Telegram user API / MTProto access will be required for the implemented capability.
- A locally usable TDLib native runtime for Ubuntu, reached through its JSON/native interface, is required for the first executable capability.
- A maintained minimal Node.js/native bridge may be selected for TDLib JSON access; it remains an adapter implementation dependency rather than a product contract.
- Local development records or pins the selected bridge, TDLib runtime, and TDLib API-version information sufficiently to reproduce Test DC integration testing.
- A future DCR Runtime may provide trusted orchestration and policy enforcement, but it is not a current dependency.
- npm provides package installation and the declared development checks.
- TeqFW DI metadata is published through `package.json`; no runtime TeqFW dependency has been added yet.

## Configuration and State Separation

Local overrides belong in ignored `.env`. `.env.example` is safe documentation only. Telegram credentials and reusable user-session secrets must never be committed, logged, placed in prompts, or returned in model-visible results.

The first iteration needs safe local configuration categories for Telegram application credentials, the TDLib native runtime location, and TDLib database/files roots. Exact environment-variable names are not yet architectural commitments.

Telegram Test DC integration and Production acceptance must have distinct configuration selections and physically distinct TDLib database/files roots. Each root carries its own authorization/session state; no Test DC state, session, database, or files directory may be shared with or reused as Production state, and vice versa.

Production acceptance has no configured destination. In particular, `TELEGRAM_TEST_CHAT_ID` is not an acceptance setting. Its only permitted target is determined and verified at runtime as the authenticated Principal's Saved Messages chat by trusted harness/setup code.

Neither credentials nor database/files state may be committed. Normal Tool operation inputs do not carry credentials, state roots, network selection, or acceptance-target selection.

## TDLib Authorization and Session Lifecycle

The trusted local setup flow starts TDLib, supplies its application parameters, and reacts to TDLib authorization states. Initial login may require a phone number, Telegram login code, and an optional 2FA password. These values are entered interactively on the trusted local machine; normal Tool operations never accept them as input.

When TDLib reaches `authorizationStateReady`, the TDLib database/files state becomes the persisted personal authorization session for that selected environment. Test DC integration restores only Test DC state; Production acceptance restores only Production state. A missing, closed, logging-out, or non-ready session is an explicit not-ready condition, not a reason to silently re-authenticate or request secrets from an Assistant.

## Environment Constraints

- `npm test` never creates Telegram side effects.
- Real integration tests are explicit and opt-in, use Telegram Test DC, and never use Production Telegram.
- Production Telegram is used only by explicit manual acceptance with an additional side-effect opt-in.
- Production acceptance is constructively limited to the authenticated Principal's verified Saved Messages chat; arbitrary or configured destinations are prohibited.
- Test DC and Production state are independently configured and physically separate.
- Test execution must not print session material, credentials, authorization keys, or reusable state.
- Deployment, secret storage, process supervision, and network policy require separate accepted decisions before implementation.
