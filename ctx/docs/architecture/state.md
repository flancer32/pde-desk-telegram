# Architecture State

- Path: `ctx/docs/architecture/state.md`
- Changed: `20260820`

## Current State

The current package has one Telegram Tool trusted configuration/session boundary implemented through TDLib for one Telegram user identity. It owns no audit database, replay store, Telegram Identity registry, recipient map, or message record. Telegram remains authoritative for account and message state.

TDLib application credentials (`api_id`, `api_hash`) are normalized from `ALARISA_DCR_TOOL_TELEGRAM` and supplied only to the adapter. TDLib database/files directories persist personal authorization state and are configured separately for Test DC and Production. They are ignored runtime state, never operation input/output, and never shared across environments.

## State Categories

- **Sensitive application configuration** — API credentials, optional TDJSON path, Test DC/Production selection, separate database/files roots, and optional `TEST_BOT_TOKEN` for future live Bot API tests. The token remains a trusted test credential and is not an External Identity or operation input.
- **Sensitive session state** — TDLib database and files state that restores the personal account, held only in the Telegram Tool trusted boundary.
- **Ordinary operation input** — the current legacy slice uses operation name plus explicit `chatId` and text where required. The target shared request selects a non-secret External Identity specialized as a Telegram Identity.
- **Execution outcome** — safe account/message identity, normalized failure, or explicit uncertainty.
- **Pending send correlation** — ephemeral chat/temporary-message mapping removed on success, failure, deletion/loss, timeout, or close.
- **Acceptance evidence** — trusted harness identity, verified Saved Messages chat, unique marker, final message identity, and cleanup diagnostic.
- **CLI runtime facts** — immutable application root, invocation directory, normalized command arguments, and selected dotenv facts exposed by `TeqFw_Cli_Config$`; these are process facts, not user configuration and cannot be overridden through cfg.

## Ownership Boundaries

The Principal, who is the DCR Owner for this Tool, controls Telegram identities and defines authority through DCR Runtime. `@flancer32/alarisa-dcr-contract` owns generic External Identity and invocation types. The Telegram Tool trusted boundary owns Telegram Identity resolution, credential/session use, compatibility, and execution. Telegram owns external account/message state.

## State Authority

TDLib is authoritative for authorization and Telegram message state. TeqFW CLI is authoritative for its computed runtime facts. The package owns only normalized ephemeral correlation and typed configuration. There is no package-owned replay or audit store.

## Change Discipline

Adding a database, durable request record, identity registry, session store, recipient mapping, or audit store requires an architecture decision and human approval before implementation.
