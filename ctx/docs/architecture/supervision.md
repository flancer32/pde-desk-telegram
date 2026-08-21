# Architecture Supervision

- Path: `ctx/docs/architecture/supervision.md`
- Changed: `20260821`

## Human-Agent Supervision Principle

Humans own architecture direction, authority boundaries, and unresolved security decisions.
Agents may refine documents/implementation inside accepted boundaries but must surface drift rather than silently alter the access model.

## Mandatory Approval Cases

Approval is required for new authority boundary, persistent state, external integration, public contract, Capability expansion, or any attempt to move Owner Session, OAuth, Client access, Delegation/policy, or audit into this Desk.

## Drift Signals

- Desk is described as Runtime, OAuth server, authorization service, AI assistant, or MCP tool.
- Documentation introduces Actor, external-human-user, or Principal model.
- Direct facade, CLI, MCP projection, or adapter is treated as Runtime authorization bypass.
- `External Identity` becomes Client identity, a token, Delegation, credential, or implicit default.
- Credentials/session material appears in AI-visible outputs, logs, fixtures, or source control.
- Desk selects/substitutes Resource connection/recipient or retries an uncertain send automatically.
- Code introduces state/integration absent from product/architecture docs.

## Pre-Code Check Order

```text
product
  → architecture
  → environment
  → code
```

Read product overview/invariants first, then affected architecture boundary, environment constraints, and source-level documents.
