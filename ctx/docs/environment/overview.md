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
- Local development records or pins the selected bridge, TDLib runtime, and TDLib API-version information sufficiently to reproduce real integration tests.
- A future DCR Runtime may provide trusted orchestration and policy enforcement, but it is not a current dependency.
- npm provides package installation and the declared development checks.
- TeqFW DI metadata is published through `package.json`; no runtime TeqFW dependency has been added yet.

## Configuration Boundary

Local overrides belong in ignored `.env`. `.env.example` is safe documentation only. Telegram credentials and reusable user-session secrets must never be committed, logged, placed in prompts, or returned in model-visible results.

Use safe, documented names in `.env.example` and actual values only in ignored local configuration. The first iteration needs these categories:

- Telegram application credentials: `TELEGRAM_API_ID` and `TELEGRAM_API_HASH`.
- TDLib native runtime location when it is not discoverable by the host loader, for example `TELEGRAM_TDLIB_LIBRARY_PATH`.
- Persistent TDLib database and files locations, for example `TELEGRAM_TDLIB_DATABASE_DIRECTORY` and `TELEGRAM_TDLIB_FILES_DIRECTORY`.
- A separate test/production network choice such as `TELEGRAM_USE_TEST_DC`; its TDLib state directories must not be shared between environments.
- The designated real acceptance target `TELEGRAM_TEST_CHAT_ID`.

Neither credentials nor database/files state may be committed. The test-chat identifier is ordinary local test configuration but must still name a controlled chat, not be inferred from a human name.

## TDLib Authorization and Session Lifecycle

The trusted local setup flow starts TDLib, supplies its application parameters, and reacts to TDLib authorization states. Initial login may require a phone number, Telegram login code, and an optional 2FA password. These values are entered interactively on the trusted local machine; normal tool operations never accept them as input.

When TDLib reaches `authorizationStateReady`, the TDLib database/files state becomes the persisted personal authorization session. Later development, integration tests, and acceptance runs restore that state instead of logging in again. A missing, closed, logging-out, or non-ready session is an explicit not-ready condition, not a reason to silently re-authenticate or request secrets from an Assistant.

## Environment Constraints

- Real Telegram integration tests must be explicit and opt-in; default tests must not send accidental messages.
- Real tests must use an explicitly configured safe peer and must not print session material.
- The environment must preserve the trusted-side boundary for account credentials and session state.
- Use a designated test chat whose Principal account can send and whose returned messages expose the Principal as sender; never use an arbitrary chat selected at test time.
- Deployment, secret storage, process supervision, and network policy require separate accepted decisions before implementation.
