# Architecture State

- Path: `ctx/docs/architecture/state.md`
- Changed: `20260821`

## Package-Owned State

- **Typed configuration** — Telegram connection settings projected from `PDE_DESK_TELEGRAM`.
- **TDLib client/session state** — trusted local external-system state stored in configured database/files roots.
- **Explicit Resource-connection bindings** — in-memory mapping from opaque `External Identity` to user/bot adapter capability; no discovery, persistence, default, or fallback.
- **Execution outcome** — safe normalized account/message result, failure, or uncertainty.
- **Pending send correlation** — ephemeral chat/temporary-message mapping removed on success, failure, deletion/loss, timeout, or close.
- **Acceptance evidence** — trusted harness identity, verified Saved Messages chat, unique marker, final message identity, and cleanup diagnostic.
- **CLI runtime facts** — immutable application root, invocation directory, arguments, and dotenv facts from `TeqFw_Cli_Config$`.

## Ownership Boundaries

Runtime owns PDE Owner Session, Client/OAuth access, Delegation/policy, and audit truth.
`@flancer32/pde-sdk` owns generic `External Identity` and invocation types.
Telegram Desk owns Telegram Resource-connection resolution, credential/session use, compatibility, and execution.
Telegram owns external account/message state.

## State Authority

TDLib is authoritative for Telegram authorization and message state.
TeqFW CLI is authoritative for computed runtime facts.
Package owns only normalized ephemeral correlation and typed configuration.
There is no package-owned Resource registry, token store, Delegation store, or audit store.

## Change Discipline

Adding database, durable request record, Resource registry, session store beyond TDLib, recipient mapping, or audit store requires architecture decision and human approval.
