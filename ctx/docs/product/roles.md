# Product Role Model

- Path: `ctx/docs/product/roles.md`
- Changed: `20260817`

## Purpose

Defines product participants and responsibility boundaries. The DCR Center, not the Telegram Tool, evaluates authorization for Assistant requests under Principal-defined authority.

## DCR / Tool Contour

The product participates in a Principal-controlled DCR contour that binds one Principal, one Assistant, the corresponding Telegram account, credentials, and authority configuration. The DCR Center owns caller context and authorization; a Tool operation request carries no Principal, Assistant, credential, session, or authority-profile selector.

## Participants

### Principal

The Principal owns the personal Telegram identity and is the source of all delegated authority. The Principal configures which Implemented Capabilities an Assistant may use through the DCR Center, outside the Tool operation interface.

### Assistant

The Assistant reasons, plans, interprets natural language, and decides which Telegram operation it wants to request. It submits a deterministic request to the DCR Center but cannot grant, alter, expand, select, reinterpret, or bypass its authority configuration. It receives neither unrestricted Telegram access nor reusable Telegram credentials merely because an operation is implemented.

### Telegram DCR Tool

The Tool represents the Principal programmatically through the personal Telegram account. It authoritatively declares its Implemented Capability Surface, verifies that an operation exists, validates operation input, executes through TDLib, and returns factual outcomes. It never evaluates grants or decides which implemented operations an Assistant is permitted to use.

The Tool is not a raw TDLib proxy. It executes only declared Tool operations with validated operation-specific input. Authorization of the Assistant belongs to the DCR Center; the Tool neither repeats that decision nor reasons about intent, chooses actions, interprets natural language, or silently changes a request.

### Telegram

Telegram supplies the applicable user API / MTProto capability surface and determines the external result of an attempted operation. Telegram is not the source of the Principal's delegated authority.

### DCR Center

The DCR Center knows Tool operation declarations and Principal-defined permissions. It authenticates callers as needed, authorizes or rejects requests, and invokes the Tool only for authorized requests. It does not receive or expose Telegram credentials or reusable TDLib session state.

## Responsibility Model

```text
Principal  → configures authority in DCR Center
Assistant  → selects and requests an operation
DCR Center → authorizes or rejects; invokes Tool
Tool       → declares operations, validates, executes, returns factual outcome
Telegram   → provides technical capability and external result
```

In standalone development, the trusted local test harness invokes the Tool directly because the package has no authorization layer. When integrated, the Tool receives requests through the DCR Center after authorization; it does not re-evaluate that decision.

## Authority Principles

- Authority can constrain the Assistant, operation, resource or target, arguments, conditions, and relevant context in the DCR Center's model.
- Authorization is established by the DCR Center from Principal-defined authority, not Assistant or LLM reasoning.
- The Tool has no authorization subsystem or raw TDLib bypass path; its security responsibilities are operation declaration, input validation, credential isolation, and factual execution reporting.
- The Tool returns an explicit outcome when support, validity, client/session readiness, or Telegram execution does not permit success.

## Trusted Side

The trusted side is the credential-bearing authority / Tool Contour. Telegram credentials, session material, authorization keys, and equivalent secrets are exclusively within it. The Assistant cannot retrieve, inspect, export, select, or use them outside the Tool interface; model-visible context, prompts, ordinary logs, source control, and test fixtures are not alternate owners of that material.

## Role Invariants

- The Principal remains the authority source while the DCR Center evaluates authorization.
- The Assistant never self-authorizes or obtains broad account access from an implemented operation; it interacts with Telegram only through the controlled Tool interface.
- The Tool performs deterministic execution work, not Assistant intelligence.
- Telegram capability availability and Tool implementation do not themselves grant permission; authorization remains external DCR Center work.
