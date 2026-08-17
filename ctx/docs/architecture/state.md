# Architecture State

- Path: `ctx/docs/architecture/state.md`
- Changed: `20260817`

## Current State

No persistent state owner or storage implementation exists in the repository. The package baseline has no database dependency and no runtime module that loads or writes state.

## First-Iteration Target State

TDLib owns the local client/session state required to restore the Principal's authorized personal account. The package configures distinct local TDLib database and files directories for Telegram Test DC integration and for Production acceptance and must preserve each environment's directories between its runs. These directories are runtime state, ignored by Git, and never operation input or output. Test DC and Production directories, databases, files, and authorization/session state are never shared or reused across environments.

Application credentials (`api_id` and `api_hash`) are configuration secrets, distinct from TDLib's persisted personal authorization/session state. Ordinary operation inputs are distinct again: `telegram.message.send` receives only `chatId` and plain-text `text`; `telegram.account.getMe` receives no secret configuration.

Telegram remains authoritative for account and message state. A successful send outcome is derived from TDLib's correlated `updateMessageSendSucceeded` confirmation of the resulting message; the message returned by `sendMessage` can be temporary and is not a locally fabricated success record. The first iteration adds no package-owned replay store, audit store, recipient mapping, or database.

For each in-flight `telegram.message.send`, the TDLib adapter keeps only the ephemeral pending correlation necessary to match the target chat and temporary message identity against one terminal send indication. It is removed on `updateMessageSendSucceeded`, `updateMessageSendFailed`, correlated deletion/loss of the pending outgoing message, or timeout; it is not a general workflow, replay, or durable state machine.

## State Categories

- **Sensitive application configuration** — `api_id`, `api_hash`, TDLib runtime location, Test DC or Production selection, and the separate TDLib state-directory locations; local trusted configuration only.
- **Sensitive session state** — TDLib database and files state that restore the personal account authorization, separately persisted for Test DC and Production on the trusted side.
- **Ordinary operation input** — operation name plus `chatId` and text where required; it does not contain either preceding category.
- **Execution outcome** — structured result data for the current request; it contains safe account/message identity or normalized failure information. Its durable retention and audit policy remain deferred.
- **Pending send correlation** — ephemeral adapter state linking one Tool execution to TDLib's temporary message identity until terminal success, terminal failure (including correlated deletion/loss), or uncertainty.
- **Production acceptance evidence** — ephemeral trusted-harness data for the authenticated Principal, programmatically verified Saved Messages chat, unique marker, final message identity, and independent cleanup result. It is neither Tool input nor a product capability store.

## Ownership Boundaries

The Principal owns account authority through the DCR Center. The Telegram Tool owns sensitive session material inside its trusted execution boundary. Telegram owns external account and message state. This repository must not introduce another state owner implicitly.

## State Authority

No code-level authority is currently implemented. Before adding persistence, the architecture must define which component is authoritative, who may change the state, how replay decisions are made, and how secrets are protected.

## Change Discipline

Adding a database, durable request record, session store, recipient store, or audit store requires an architecture decision and human approval before implementation.
