# Product Overview

- Path: `ctx/docs/product/overview.md`
- Changed: `20260817`

This document defines product meaning, scope, boundaries, and durable invariants. It does not define an API contract, storage model, implementation structure, or deployment topology.

## Product Identity

`alarisa-dcr-tool-telegram` is a DCR Tool that gives the Delegated Capability Runtime (DCR) controlled access to actions performed through a Principal's personal Telegram account.

The product serves a Principal who wants an intelligent agent, such as Alarisa or another authorized agent, to request a narrowly defined Telegram action without receiving Telegram credentials, reusable session secrets, or unrestricted account access. The action is performed as the Principal's personal Telegram identity, not as a Telegram Bot API identity.

The first product capability is conceptually:

```text
telegram.sendMessage(recipient, text, requestId)
```

The related product case is `flancer32/alarisa-ctx#6`.

## Product Mission

The product makes external Telegram actions available as explicitly delegated capabilities while keeping the authority to authenticate and act inside a trusted execution boundary.

The Principal decides which capabilities an agent may use and under what constraints. The agent receives access to granted capabilities, not to the credentials that make those capabilities possible. Alarisa may decide what should be done on behalf of its Principal, but it must not own the credentials required to perform the external action.

The DCR Runtime and the agent are expected to occupy separate trust domains, typically on different servers. This repository provides the Telegram-specific execution capability and must remain independently useful while the common DCR Runtime is not yet available.

## Product Scope

This repository owns Telegram-specific execution concerns:

- authenticating one personal Telegram user account through Telegram's user API / MTProto;
- maintaining the resulting Telegram user session on the trusted side;
- resolving an explicitly configured Telegram peer when a capability needs a recipient;
- executing supported Telegram actions;
- returning machine-readable success or failure results;
- preventing credentials and session secrets from crossing the trusted tool boundary;
- supporting replay-safe execution where duplicate external effects would be harmful.

The tool executes a requested capability; it does not decide why the action should be performed. Natural-language intent interpretation belongs to the intelligent agent or orchestration layer. The tool should receive a normalized request containing an unambiguous target and final message text.

The product does not own the DCR Runtime itself, a general Telegram client, or a future DCR protocol that has not yet been validated.

## Product Areas

- **Delegated authority and trust separation** — the Principal grants capabilities, the agent requests them, and the trusted DCR side retains external-system credentials.
- **Telegram identity and peer access** — a personal Telegram account and explicitly configured recipients are used for permitted actions.
- **Capability execution and outcome** — a requested action produces a structured success or failure result without silently changing its target or content.
- **Safety and replay protection** — recipient ambiguity, secret exposure, and duplicate external effects are product-level risks.
- **Standalone proof and future composition** — the Telegram tool is developed independently now and remains adaptable to a common DCR tool contract later.

Detailed product semantics belong in [`domain.md`](domain.md), [`roles.md`](roles.md), [`use-cases.md`](use-cases.md), and [`glossary.md`](glossary.md).

## Core Lifecycle

1. The Principal configures an external Telegram account and grants selected capabilities.
2. An authorized agent decides that a permitted action is needed and submits a normalized request with the exact target, content, and request identity.
3. The trusted DCR side or standalone tool validates the request and resolves the configured Telegram peer without guessing.
4. The Telegram tool performs the action through the Principal's personal account.
5. The tool returns a structured result; a retry of a confirmed successful request must not silently create another external effect.

In the current standalone phase, the DCR Runtime does not exist. The Telegram integration must therefore stay runtime-agnostic, expose only the smallest local execution or test harness needed for development, and keep any temporary invocation shape provisional. Future adapters should fit a validated common contract rather than allowing temporary scaffolding to define that contract.

## Product Boundaries

### In Scope

The MVP includes:

- authentication of one personal Telegram account;
- secure local handling of its Telegram user session;
- configuration of at least one known recipient;
- sending plain-text messages;
- machine-readable success and failure results;
- replay protection sufficient to avoid an accidental duplicate after confirmed success;
- explicit real-environment verification of Telegram integration.

### Out of Scope

Do not add these capabilities unless the product scope is deliberately expanded:

- reading Telegram chat history or processing incoming messages;
- autonomous replies or natural-language interpretation;
- broad contact discovery;
- group or channel management;
- media, files, voice messages, reactions, editing, or deletion;
- multi-user or multi-Principal operation;
- general Telegram automation;
- implementation of the DCR Runtime itself.

The initial product must remain a narrow executable capability rather than becoming a general Telegram client.

## Initial Capability

The first capability sends a plain-text message from one authenticated personal Telegram account. Its conceptual request and result are:

```json
{
  "recipient": "wife",
  "text": "I will wait for you near the car wash.",
  "requestId": "unique-request-id"
}
```

```json
{
  "ok": true,
  "requestId": "unique-request-id",
  "messageId": "telegram-message-id"
}
```

These examples describe product semantics, not a mandatory transport or public schema. The exact API is not fixed. During standalone development, recipient aliases may be mapped locally to configured Telegram peers; this mechanism must not pre-empt a later decision about which trusted component owns identity mapping.

## Product Invariants

The following rules remain true across architecture, environment, code, and future product changes:

- Telegram credentials and reusable session secrets never enter Alarisa, ChatGPT, LLM prompts, model-visible tool results, logs, source control, or test fixtures.
- A recipient resolves unambiguously before an external message is sent.
- The exact outgoing text is known before execution.
- The tool never silently substitutes another recipient.
- Retrying a confirmed successful request does not silently send a duplicate message.
- The Telegram session belongs to the trusted DCR side, even while the tool is developed standalone.
- The tool executes granted capabilities and does not grant itself additional authority.
- DCR-level policy enforcement does not replace Telegram-specific defensive validation.

## MVP Boundary

The standalone MVP is complete only when:

- a personal Telegram account can be authenticated locally without exposing credentials outside the trusted tool environment;
- a configured known recipient resolves without guessing;
- a plain-text message is sent from that personal account;
- the operation returns a structured success or failure result;
- replaying an already confirmed request does not silently send a duplicate;
- deterministic behavior is covered by automated tests;
- an explicitly invoked real-environment test proves Telegram integration;
- at least one real end-to-end message satisfies the product case in `alarisa-ctx#6`.

Mocked tests alone do not establish that the product is functional: authentication, user sessions, peer resolution, and external side effects require verification against a real Telegram environment. Real integration checks must be opt-in, use an explicitly configured safe peer, keep secrets in ignored local configuration, fail on ambiguity, avoid printing session material, and never run as an accidental side effect of the default test or CI command.

## Future DCR Integration Boundary

The expected composed model is:

```text
Alarisa / authorized agent
        |
        | authorized capability request
        v
DCR Runtime
        |
        | common DCR tool contract
        v
alarisa-dcr-tool-telegram
        |
        | personal Telegram session
        v
Telegram
```

The future runtime may assemble multiple independently developed tools, authenticate callers, apply grants and policies, dispatch allowed requests, and provide common audit controls. The Telegram tool remains independently testable and retains Telegram-specific execution responsibility; the runtime provides orchestration and delegated-authority control.

## Documentation Map

- Read [`domain.md`](domain.md) for the product world, core entities, ownership, and semantic relations.
- Read [`roles.md`](roles.md) for participants, authority, permissions, and responsibility boundaries.
- Read [`use-cases.md`](use-cases.md) for product goals and expected outcomes.
- Read [`glossary.md`](glossary.md) for stable product terminology.
