# Architecture Overview

- Path: `ctx/docs/architecture/overview.md`
- Changed: `20261013`

Target call path: Invoker → Hub Permission/MCP → Hub–PRT protocol → current PRT-local Exposure →
Telegram Adapter → mtcute browser client → Telegram. Only generic representations cross Hub/PRT;
Telegram session material stays on the browser side.

Current package blocks: immutable SDK Desk descriptor/Adapter; an in-memory session boundary with
bounded identity/contact/chat/history projection, private pagination offsets, uncertainty-safe sending and availability events; POC-derived local authentication/lock orchestration;
Node static mounting; a declarative browser initializer. Node mounting never instantiates a Telegram client.

The browser host selects both Adapter and local setup owner in one DI Container, delivers the mtcute
ESM/WASM dependency graph and retains the connection handle. PRT-local policy remains mandatory.
These host controls are staged in the [migration plan](migration/overview.md), which owns transition status.
Historical architecture documents, including the Russian integration skin, describe `v0.x` only.
