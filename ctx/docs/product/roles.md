# Product Role Model

- Path: `ctx/docs/product/roles.md`
- Changed: `20260817`

## Purpose

Defines product participants and responsibility boundaries. Authorization is a property of a particular Assistant request under Principal-defined authority, not a separate kind of actor.

## Participants

### Principal

The Principal owns the personal Telegram identity and is the source of all delegated authority. The Principal defines which Implemented Capabilities an Assistant may use and the constraints that apply. Only the Principal can create, change, or withdraw that authority.

### Assistant

The Assistant reasons, plans, interprets natural language, and decides which Telegram operation it wants to request. It submits a deterministic Capability Request but cannot grant, alter, or expand its own authority. It receives neither unrestricted Telegram access nor reusable Telegram credentials merely because an operation is implemented.

### Telegram DCR Tool

The Tool represents the Principal programmatically through the personal Telegram account. It deterministically determines whether a request is supported, sufficiently authorized, and valid; it then executes the specified Telegram operation or rejects the request with a machine-readable outcome.

The Tool does not reason about intent, choose actions, interpret natural language, silently change a request, or act as a blind executor because an upstream component forwarded a request.

### Telegram

Telegram supplies the applicable user API / MTProto capability surface and determines the external result of an attempted operation. Telegram is not the source of the Principal's delegated authority.

### Future DCR Runtime

A future DCR Runtime may authenticate callers, route requests, orchestrate tools, and apply common authorization or policy controls. It neither changes the Principal's authority nor removes the Tool's execution-safety boundary.

## Responsibility Model

```text
Principal  → defines authority
Assistant  → selects and requests an operation
Tool       → validates, enforces authority, executes or rejects
Telegram   → provides technical capability and external result
```

The Tool can execute only a request that falls within both the Implemented Capability Surface and the Principal-defined Authority Surface.

## Authority Principles

- Authority can constrain the Assistant, operation, resource or target, arguments, conditions, and relevant context.
- Authorization is established from Principal-defined authority, not Assistant or LLM reasoning.
- Upstream authorization may be an additional control but never the sole basis for blind execution by the Tool.
- The Tool returns an explicit outcome when authority, support, validity, Telegram acceptance, or execution does not permit success.

## Trusted Side

The trusted side is the boundary permitted to hold Telegram credentials and reusable user-session secrets. The Assistant, model-visible context, prompts, ordinary logs, source control, and test fixtures are not alternate owners of that material.

## Role Invariants

- The Principal remains the authority source even when a DCR Runtime participates.
- The Assistant never self-authorizes or obtains broad account access from an implemented operation.
- The Tool performs deterministic execution work, not Assistant intelligence.
- Telegram capability availability does not itself grant permission.
