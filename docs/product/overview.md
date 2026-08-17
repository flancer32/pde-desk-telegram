# Product Overview — Alarisa DCR Tool: Telegram

## Purpose

`alarisa-dcr-tool-telegram` is a DCR Tool that gives the Delegated Capability Runtime (DCR) controlled access to actions performed through a Principal's personal Telegram account.

The product exists so that an intelligent agent such as Alarisa, or an external agent such as ChatGPT, can request a narrowly defined Telegram action without receiving Telegram credentials, session secrets, or unrestricted account access.

The first product capability is conceptually:

```text
telegram.sendMessage(recipient, text, requestId)
```

The message must be sent from the Principal's personal Telegram identity, not from a Telegram Bot API identity.

Related product case: `flancer32/alarisa-ctx#6`.

## Strategic Context

Alarisa is an intelligent agent. It may decide what should be done on behalf of its Principal, but it must not own the credentials that make external actions possible.

The Delegated Capability Runtime is a separate trusted execution environment. Strategically, Alarisa and the DCR are expected to run in different trust domains, typically on different servers.

```text
Principal
    |
    | configures grants and external accounts
    v
DCR Runtime
    |
    +-- DCR Tool: Telegram
    +-- DCR Tool: Email
    +-- DCR Tool: Calendar
    +-- DCR Tool: GitHub
    +-- ...
    ^
    | controlled capability requests
    |
Alarisa / ChatGPT / other authorized agent
```

The Principal decides which capabilities an agent may use and under what constraints. The agent receives access to capabilities, not to credentials.

The DCR Runtime is expected eventually to:

- load and configure a selected set of DCR Tools;
- authenticate callers;
- expose a common invocation protocol;
- apply capability grants and policies;
- dispatch allowed requests to tools;
- provide common audit and operational controls;
- isolate credentials from the agent side.

Each DCR Tool is developed as an independent integration component for one external system. A tool may expose one or more capabilities.

## Product Boundary

This repository owns Telegram-specific execution concerns.

It is responsible for behavior that requires knowledge of Telegram, including:

- authenticating a personal Telegram user account through Telegram's user API / MTProto;
- maintaining the Telegram user session on the trusted side;
- resolving an explicitly configured Telegram peer when needed;
- executing supported Telegram actions;
- returning structured execution results;
- preventing Telegram credentials or session secrets from crossing the tool boundary;
- supporting replay-safe execution for requests where duplicate external effects would be harmful.

It is not responsible for deciding why an action should be performed.

The tool must not interpret natural-language intent such as:

> Tell my wife that I will wait for her near the car wash.

That interpretation belongs to the intelligent agent or orchestration layer. The Telegram tool should receive an already normalized request containing an unambiguous target and final message text.

## Current Development Phase: Standalone Tool

The DCR Runtime does not exist yet. Therefore this product must be developed and proven independently inside this repository.

The current implementation must not depend on a future DCR host, Alarisa backend code, or an invented DCR protocol that has not yet been validated.

Development should follow these rules:

1. Keep the Telegram integration core runtime-agnostic.
2. Provide a small local executable or test harness sufficient to configure and exercise the tool.
3. Treat any current invocation API as provisional unless it represents an intrinsic product concept.
4. Do not introduce abstractions solely to predict how the future DCR Runtime may work.
5. Preserve boundaries that will make a future DCR adapter straightforward: explicit input, explicit output, isolated configuration, and no hidden dependency on Alarisa.

When the DCR Runtime is created, this tool should be adapted to its common tool contract rather than forcing the runtime contract to match temporary standalone scaffolding.

## Initial Capability

The first capability is sending a plain-text message from one authenticated personal Telegram account.

Conceptual request:

```json
{
  "recipient": "wife",
  "text": "I will wait for you near the car wash.",
  "requestId": "unique-request-id"
}
```

Conceptual successful result:

```json
{
  "ok": true,
  "requestId": "unique-request-id",
  "messageId": "telegram-message-id"
}
```

The exact public API is not fixed yet. These examples describe required semantics, not a mandatory transport or schema.

For the standalone MVP, recipient aliases may be mapped locally to configured Telegram peers. This is a practical development mechanism and does not decide whether recipient identity mapping will ultimately belong to the tool, the DCR Runtime, or another trusted component.

## Safety Invariants

The following are product invariants, not optional implementation details:

- Telegram credentials and session secrets never enter Alarisa, ChatGPT, LLM prompts, model-visible tool results, logs, source control, or test fixtures.
- A recipient must resolve unambiguously before an external message is sent.
- The exact outgoing text must be known before execution.
- The tool must not silently substitute another recipient.
- A retried request must not silently create a duplicate message after a confirmed successful send.
- The Telegram session belongs to the trusted DCR side, even while the tool is temporarily developed standalone.
- The tool executes a requested capability; it does not grant itself additional authority.

Future DCR-level policy enforcement does not remove the need for defensive validation inside the Telegram tool where Telegram-specific safety is involved.

## Real-Environment Verification

The product cannot be considered functional merely because mocked Telegram tests pass. Its essential behavior depends on Telegram authentication, user sessions, peer resolution, and real external side effects.

Development therefore requires tests against a real Telegram environment.

The test strategy should distinguish two levels:

### Local automated tests

Use normal unit and component tests for deterministic logic such as request validation, configuration handling, identity mapping, result normalization, and idempotency state.

These tests should run without Telegram credentials wherever possible.

### Real integration tests

Provide explicitly invoked integration tests that use a real Telegram personal account and real Telegram API access.

Integration tests must:

- be opt-in and never send messages as an accidental side effect of the default test command or CI run;
- obtain credentials and session state only from local environment configuration or ignored secret storage;
- use an explicitly configured safe test peer;
- fail rather than guess when the target is missing or ambiguous;
- perform an actual send through Telegram;
- validate the structured result returned by the integration layer;
- avoid printing session material or other secrets;
- make externally visible test messages clearly identifiable when appropriate.

A final MVP acceptance check must include at least one real end-to-end message to a known Telegram contact from the Principal's personal account.

Mocks are useful for development speed, but they do not satisfy the product acceptance criterion.

## Initial Scope

The MVP includes:

- authentication of one personal Telegram account;
- secure local handling of the resulting Telegram user session;
- configuration of at least one known recipient;
- sending plain-text messages;
- machine-readable success and failure results;
- replay protection sufficient to avoid accidental duplicate sends after confirmed success;
- real-environment integration tests.

## Explicit Non-Goals for the MVP

Do not add unless the product scope is deliberately expanded:

- reading Telegram chat history;
- processing incoming messages;
- autonomous replies;
- broad contact discovery;
- group or channel management;
- media, files, voice messages, reactions, editing, or deletion;
- multi-user or multi-Principal operation;
- natural-language interpretation;
- general Telegram automation;
- implementation of the DCR Runtime itself.

The initial product should remain a narrow executable capability rather than becoming a general Telegram client.

## Future DCR Integration

Once the DCR Runtime exists, the expected deployment model is:

```text
Alarisa / ChatGPT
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

At that stage the runtime should be able to assemble multiple independently developed tools into one configured execution environment. A Principal can choose which tools are installed, configure access to external systems on the trusted DCR side, and grant selected capabilities to Alarisa or another authorized agent.

The Telegram tool should remain independently testable even after runtime integration. The runtime provides orchestration and delegated-authority control; the tool provides Telegram-specific execution.

## MVP Completion State

The standalone MVP is complete when all of the following are true:

- a personal Telegram account can be authenticated locally without exposing credentials outside the trusted tool environment;
- a configured known recipient can be resolved without guessing;
- a plain-text message can be sent from that personal account;
- the operation returns a structured success or failure result;
- replaying an already confirmed request does not silently send a duplicate message;
- automated tests cover deterministic behavior;
- an explicitly invoked real-environment test proves Telegram integration;
- one real end-to-end send satisfies the product case in `alarisa-ctx#6`.

The next architectural step after this state is not to expand Telegram functionality. It is to use the proven tool as one input into defining and implementing the common DCR Runtime and its tool contract.
