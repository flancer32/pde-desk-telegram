# Product Role Model

- Path: `ctx/docs/product/roles.md`
- Changed: `20260817`

## Purpose

Defines product participants and responsibility boundaries. Authorization is a property of a particular Assistant request under Principal-defined authority, not a separate kind of actor.

## DCR / Tool Contour

The product is deployed as a Principal-controlled DCR / Tool Contour bound to one Principal, one Assistant, the corresponding Telegram account, credentials, and authority configuration. It is not a multi-tenant authorization service. A request received through its trusted Assistant-facing interface is from that bound Assistant; it carries no Principal, Assistant, credential, or authority-profile selector.

## Participants

### Principal

The Principal owns the personal Telegram identity and is the source of all delegated authority. The Principal defines which Implemented Capabilities the bound Assistant may use and the constraints that apply. Only the Principal can create, change, or withdraw that authority, outside the Assistant-facing capability interface.

### Assistant

The Assistant reasons, plans, interprets natural language, and decides which Telegram operation it wants to request. It submits a deterministic Capability Request through its bound contour but cannot grant, alter, expand, select, reinterpret, or bypass its authority configuration. It receives neither unrestricted Telegram access nor reusable Telegram credentials merely because an operation is implemented.

### Telegram DCR Tool

The Tool represents the Principal programmatically through the personal Telegram account. It deterministically determines whether a request is supported and valid; after the current execution proof it must also establish sufficient authorization. The temporary first-iteration exception is defined in [`overview.md`](overview.md) and does not alter role authority.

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

Outside the current proof iteration, the Tool can execute only a request that falls within both the Implemented Capability Surface and the Principal-defined Authority Surface. The linked temporary exception does not create a Grant or change who controls future authority.

## Authority Principles

- Authority can constrain the Assistant, operation, resource or target, arguments, conditions, and relevant context.
- Authorization is established from Principal-defined authority, not Assistant or LLM reasoning.
- Upstream authorization may be an additional control but never the sole basis for blind execution by the Tool.
- The Tool returns an explicit outcome when authority, support, validity, Telegram acceptance, or execution does not permit success.

## Trusted Side

The trusted side is the credential-bearing authority / Tool Contour. Telegram credentials, session material, authorization keys, and equivalent secrets are exclusively within it. The Assistant cannot retrieve, inspect, export, select, or use them outside the Tool interface; model-visible context, prompts, ordinary logs, source control, and test fixtures are not alternate owners of that material.

## Role Invariants

- The Principal remains the authority source even when a DCR Runtime participates.
- The Assistant never self-authorizes or obtains broad account access from an implemented operation; it interacts with Telegram only through the controlled Tool interface.
- The Tool performs deterministic execution work, not Assistant intelligence.
- Telegram capability availability does not itself grant permission.
