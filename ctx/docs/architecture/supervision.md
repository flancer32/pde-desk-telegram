# Architecture Supervision

- Path: `ctx/docs/architecture/supervision.md`
- Changed: `20260820`

## Human-Agent Supervision Principle

Humans own architectural direction, guardrails, and unresolved decisions. Agents may refine documents and implementation within accepted boundaries, but must surface drift instead of silently resolving it. Architecture documentation is the coordination surface between human direction and agent execution support.

## Human Responsibilities

The human approves new architectural owners, persistent state, external integrations, major system boundaries, and public integration contracts. The human also decides unresolved ownership of session storage, recipient mapping, replay state, and audit data.

## Agent Responsibilities

Agents may clarify existing boundaries, implement approved TeqFW components, and add verification that preserves documented invariants. When a new product or architectural concept appears, agents update the upstream documentation before relying on it in code.

## Mandatory Approval Cases

Approval is required for any new authority boundary, state owner, external system, public contract, or capability expansion beyond the intentionally small current implementation milestone. Such expansion may grow Telegram coverage but must preserve the Desk's narrow responsibility.

## Drift Signals

- Credentials or session material appear in agent-visible outputs, logs, fixtures, or source control.
- A desk component starts deciding natural-language intent or self-granting capabilities.
- A desk component selects, substitutes, or silently corrects a Telegram Identity instead of executing the PDE-authorized selection.
- A recipient is guessed, substituted, or resolved after the external send.
- A retry can duplicate a confirmed successful message.
- Code introduces an owner, protocol, database, or integration absent from architecture documentation.

## Pre-Code Check Order

```text
product
  -> architecture
  -> environment
  -> code
```

Check the product overview and invariants first, then the affected architecture boundary, then environment constraints, and only then source-level documents.
