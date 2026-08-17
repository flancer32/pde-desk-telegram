# Product Glossary

- Path: `ctx/docs/product/glossary.md`
- Changed: `20260817`

## Core Terms

- **Alarisa** — the intelligent agent that may decide what should be done for a Principal but must not own external-service credentials.
- **Authorized agent** — Alarisa or another agent permitted to request capabilities under the Principal's grants.
- **Capability** — a bounded external action made available for delegated use.
- **Capability request** — a normalized request for one capability with its target, final content, and request identity.
- **DCR** — Delegated Capability Runtime, the trusted execution environment expected to enforce common grants and orchestrate tools.
- **DCR Tool** — an independently developed integration component that executes capabilities for one external system.
- **Principal** — the person who owns the personal Telegram identity and decides which capabilities an agent may use.
- **Recipient / Telegram peer** — the explicitly configured Telegram target of an action.
- **Replay protection** — the product property that prevents a retry from silently duplicating a confirmed successful external effect.
- **Trusted side** — the execution boundary where credentials and reusable user-session secrets are allowed to remain.
- **Telegram user session** — sensitive state that permits actions as the Principal's personal Telegram identity.

## Naming Principles

Use `Principal`, `authorized agent`, `DCR Runtime`, `DCR Tool`, `Telegram user session`, and `recipient` consistently. Do not use “bot” for the personal Telegram identity used by this product. Do not call the tool a general Telegram client.

## Terminology Invariants

- “Capability access” does not mean “credential access”.
- “Recipient” is not resolved by natural-language guessing.
- “Trusted side” excludes Alarisa, model-visible context, prompts, logs, source control, and test fixtures from credential ownership.
