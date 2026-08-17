# Alarisa DCR Tool — Telegram

Telegram integration tool for the Alarisa Delegated Capability Runtime (DCR).

The tool lets Alarisa request narrowly scoped actions through a Principal's personal Telegram account without exposing Telegram credentials or session secrets to Alarisa or the LLM context.

## Status

Experimental, private MVP. The initial goal is one end-to-end capability:

```text
telegram.sendMessage(recipient, text, requestId)
```

Related product case: [alarisa-ctx#6](https://github.com/flancer32/alarisa-ctx/issues/6).

The agent-oriented product definition is maintained in [`ctx/docs/product/overview.md`](ctx/docs/product/overview.md).

## Security model

```text
Alarisa Server
    |
    | capability request
    v
DCR Server
    |
    +-- policy / grants
    +-- recipient mapping
    +-- idempotency / audit
    |
    v
alarisa-dcr-tool-telegram
    |
    | Telegram user session / MTProto
    v
Telegram
```

- Telegram credentials and user-session secrets stay on the DCR side.
- Alarisa can request only capabilities explicitly granted by the Principal.
- The tool executes permitted actions; it does not decide why an action should be performed.
- Recipient resolution must be unambiguous before sending.
- Repeated requests must not silently duplicate an already successful send.

## Initial scope

The MVP is intentionally narrow:

- authenticate one personal Telegram account;
- map configured recipient aliases to Telegram peers;
- send plain-text messages;
- return machine-readable success or failure;
- keep an execution/audit boundary suitable for DCR policy enforcement.

Not included initially: reading chat history, incoming-message processing, autonomous replies, groups/channels management, media, reactions, editing, deletion, broad contact discovery, or multi-user operation.

## Role in Alarisa

This repository is a DCR Tool: an installable component that provides one or more delegated capabilities for a specific external system. A DCR deployment may run many such tools under a common protocol and user-controlled configuration.

## License

Apache-2.0.
