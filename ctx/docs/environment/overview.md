# Environment Overview

- Path: `ctx/docs/environment/overview.md`
- Changed: `20260817`

## Runtime Model

The current project is a Node.js package baseline using native ESM and requiring Node.js `>=20`. It is developed as a standalone Telegram integration component while the common DCR Runtime is not available.

No deployment topology, long-running host process, or production orchestration model is currently defined in this repository.

## External Dependencies

- A personal Telegram account and Telegram user API / MTProto access will be required for the implemented capability.
- A future DCR Runtime may provide trusted orchestration and policy enforcement, but it is not a current dependency.
- npm provides package installation and the declared development checks.
- TeqFW DI metadata is published through `package.json`; no runtime TeqFW dependency has been added yet.

## Configuration Boundary

Local overrides belong in ignored `.env`. `.env.example` is safe documentation only. Telegram credentials and reusable user-session secrets must never be committed, logged, placed in prompts, or returned in model-visible results.

The exact configuration namespace and variables are open until the runtime implementation is designed.

## Environment Constraints

- Real Telegram integration tests must be explicit and opt-in; default tests must not send accidental messages.
- Real tests must use an explicitly configured safe peer and must not print session material.
- The environment must preserve the trusted-side boundary for account credentials and session state.
- Deployment, secret storage, process supervision, and network policy require separate accepted decisions before implementation.
