# Architecture State

- Path: `ctx/docs/architecture/state.md`
- Changed: `20260817`

## Current State

No persistent state owner or storage implementation exists in the repository. The package baseline has no database dependency and no runtime module that loads or writes state.

## First-Iteration Target State

TDLib owns the local client/session state required to restore the Principal's authorized personal account. The package configures distinct local TDLib database and files directories and must preserve them between normal development runs. These directories are runtime state, ignored by Git, and never operation input or output.

Application credentials (`api_id` and `api_hash`) are configuration secrets, distinct from TDLib's persisted personal authorization/session state. Ordinary operation inputs are distinct again: `telegram.message.send` receives only `chatId` and plain-text `text`; `telegram.account.getMe` receives no secret configuration.

Telegram remains authoritative for account and message state. A successful send outcome is derived from TDLib's confirmation of the resulting message; it is not a locally fabricated success record. The first iteration adds no package-owned replay store, audit store, recipient mapping, or database.

## State Categories

- **Sensitive application configuration** — `api_id`, `api_hash`, TDLib runtime location, test/production selection, and TDLib state-directory locations; local trusted configuration only.
- **Sensitive session state** — TDLib database and files state that restore the personal account authorization; persisted locally on the trusted side.
- **Ordinary operation input** — operation name plus `chatId` and text where required; it does not contain either preceding category.
- **Execution outcome** — structured result data for the current request; it contains safe account/message identity or normalized failure information. Its durable retention and audit policy remain deferred.

## Ownership Boundaries

The Principal owns account authority. The trusted DCR side must own sensitive session material. Telegram owns external account and message state. This repository must not introduce another state owner implicitly.

## State Authority

No code-level authority is currently implemented. Before adding persistence, the architecture must define which component is authoritative, who may change the state, how replay decisions are made, and how secrets are protected.

## Change Discipline

Adding a database, durable request record, session store, recipient store, or audit store requires an architecture decision and human approval before implementation.
