# Architecture State

- Path: `ctx/docs/architecture/state.md`
- Changed: `20260817`

## Current State

No persistent state owner or storage implementation exists in the repository. The package baseline has no database dependency and no runtime module that loads or writes state.

## State Categories

- **Sensitive session state** — the Telegram user session and credentials required to act as the Principal. It must remain on the trusted side; the storage mechanism is an open decision.
- **Recipient configuration** — the trusted mapping needed to resolve a configured recipient. The standalone ownership and representation are not fixed.
- **Request/replay state** — information required to associate a request identity with a confirmed outcome and avoid duplicate effects. The persistence boundary is not fixed.
- **Execution outcome** — structured result data for the current request; its durable retention and audit policy are not fixed.

## Ownership Boundaries

The Principal owns account authority. The trusted DCR side must own sensitive session material. Telegram owns external account and message state. This repository must not introduce another state owner implicitly.

## State Authority

No code-level authority is currently implemented. Before adding persistence, the architecture must define which component is authoritative, who may change the state, how replay decisions are made, and how secrets are protected.

## Change Discipline

Adding a database, durable request record, session store, recipient store, or audit store requires an architecture decision and human approval before implementation.
