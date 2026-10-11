# PDE v2 Telegram Product Boundary

- Path: `ctx/docs/product/next-iteration.md`
- Changed: `20261011`

The user selected a new browser-local Telegram Desk in `main`, based on the working browser POC.
`v0.x` retains the previous Node/TDLib Desk. Repository/npm identity and `Pde_Desk_Telegram_` namespace stay stable.
The target is useful bounded Telegram work through the browser Personal Runtime, with Telegram session
material remaining on the Person's device. It is not a standalone Telegram web client or Hub integration.

Hub owns Invoker authentication/Permission and MCP. PRT owns local hosting, Exposure and final invocation
checks. The Telegram Adapter owns its account session, Telegram-specific validation and execution.
The current slice is one personal account, identity, bounded chat/history reads and plain-text sending
with explicit uncertainty. Account-wide chat discovery requires a separate deliberate grant; installation and a successful Telegram login grant no external Invoker access.

Public SDK Desk API version one is implemented, despite PDE ecosystem iteration being version two.
The legacy `@flancer32/pde-sdk` Desk authorizer/Registry is not the new Adapter contract. Refer to public
SDK Core/Desk consumer contracts and the canonical `pde-skill` responsibility map for Hub/PRT composition.
Old documents labelled historical provide migration evidence, not current browser requirements.
