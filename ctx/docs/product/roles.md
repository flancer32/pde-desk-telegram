# Product Role Model

- Path: `ctx/docs/product/roles.md`
- Changed: `20260817`

## Purpose

Defines participants and authority boundaries for the Telegram DCR Tool. These are product roles, not authentication classes or source-level services.

## Core Roles

### Principal

The Principal owns the personal Telegram account and decides which capabilities an agent may use and under which constraints. The Principal remains the source of authority for the account and grants; the tool cannot expand those grants.

### Authorized Agent

The authorized agent, such as Alarisa or another approved agent, decides what should be done on behalf of the Principal and submits a normalized request. It receives capability access, not Telegram credentials or unrestricted account access. It does not reinterpret the request inside the Telegram tool.

### DCR Runtime

The DCR Runtime is the future trusted orchestrator that will authenticate callers, apply grants and policies, dispatch allowed requests, and coordinate multiple tools. It is an expected adjacent role, not a current implementation in this repository.

### Telegram DCR Tool

The tool performs Telegram-specific validation and execution for a granted capability. It must keep credentials and session material on the trusted side, reject ambiguous targets, return structured outcomes, and avoid duplicate confirmed effects. It does not decide why the action is needed.

### Telegram

Telegram is the external system that owns the personal account, peers, and resulting messages. It is a participant in the product world, but not an authority within the DCR grant model.

## Authority Principles

- Only the Principal grants or withdraws capability authority.
- The future DCR Runtime may enforce grants, but cannot replace the Principal's authority.
- An agent may request a granted action but may not obtain credentials or self-authorize new actions.
- The tool may reject unsafe or ambiguous requests but may not silently broaden or reinterpret them.
- External side effects require an explicit target and final content.

## Ownership Boundaries

Account credentials and reusable user-session secrets belong only to the trusted execution side. Agent-visible context, prompts, logs, source control, and test fixtures must not become alternate owners of that material.

## Role Invariants

- No role except the Principal can create additional authority.
- The agent and Telegram tool remain distinct: intent selection belongs to the agent, Telegram execution belongs to the tool.
- A successful external effect remains attributable to its capability request and request identity.
