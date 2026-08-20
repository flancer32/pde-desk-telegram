# Architecture State

- Path: `ctx/docs/architecture/state.md`
- Changed: `20260820`

## Current State

The current package has one trusted configuration/session boundary implemented through TDLib for one user identity. It owns no audit database, replay store, identity registry, recipient map, or message record. Telegram remains authoritative for account and message state.

TDLib application credentials (`api_id`, `api_hash`) are normalized from `ALARISA_DCR_TOOL_TELEGRAM` and supplied only to the adapter. TDLib database/files directories persist personal authorization state and are configured separately for Test DC and Production. They are ignored runtime state, never operation input/output, and never shared across environments.

## State Categories

- **Sensitive application configuration** — API credentials, optional TDJSON path, Test DC/Production selection, and separate database/files roots.
- **Sensitive session state** — TDLib database and files state that restores the personal account, held only on the trusted side.
- **Ordinary operation input** — the current slice uses operation name plus explicit `chatId` and text where required. The target request model additionally selects a non-secret Telegram Identity.
- **Execution outcome** — safe account/message identity, normalized failure, or explicit uncertainty.
- **Pending send correlation** — ephemeral chat/temporary-message mapping removed on success, failure, deletion/loss, timeout, or close.
- **Acceptance evidence** — trusted harness identity, verified Saved Messages chat, unique marker, final message identity, and cleanup diagnostic.
- **CLI runtime facts** — immutable application root, invocation directory, normalized command arguments, and selected dotenv facts exposed by `TeqFw_Cli_Config$`; these are process facts, not user configuration and cannot be overridden through cfg.

## Ownership Boundaries

The Principal controls identities and defines authority through the future DCR Center. The Telegram Tool owns trusted credential/session use and operation execution. Telegram owns external account/message state. The acceptance harness may determine the safe self-chat for the current TDLib user slice but does not add it to the public capability surface.

## State Authority

TDLib is authoritative for authorization and Telegram message state. TeqFW CLI is authoritative for its computed runtime facts. The package owns only normalized ephemeral correlation and typed configuration. There is no package-owned replay or audit store.

## Change Discipline

Adding a database, durable request record, identity registry, session store, recipient mapping, or audit store requires an architecture decision and human approval before implementation.
