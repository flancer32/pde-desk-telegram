# Telegram Resource Adapter Repository

This repository contains `@flancer32/pde-desk-telegram` for the browser PRT in PDE v2.
`v0.x` preserves the previous Node/TDLib Desk; `main` starts the browser implementation.
Read `ctx/AGENTS.md`, `ctx/docs/filesystem.md`, Product → Architecture → Environment → Code.
Current browser rules override retained documents explicitly labelled historical PDE v1.
Read the migration plan before expanding the Operation surface.

The public execution boundary is `@flancer32/pde-sdk-desk` API v1 and SDK Core policy/schema contracts.
Do not introduce `Pde_Runtime_*`, legacy SDK Registry, MCP/OAuth, Hub/PRT implementation dependencies,
or a Client-facing path around current PRT-local Exposure checks.
The Hub owns Invoker authentication/Permission and transport projection. PRT owns Adapter hosting,
local Exposure and final dispatch. This package owns Telegram session and Resource execution.

Keep Telegram session/keys in browser-local mtcute IndexedDB. Login code/password are temporary local
setup input, never Operations, descriptors, events, logs, URLs or fixtures. Never read `.env` or secrets.
Use native ESM/JSDoc, explicit frozen `__deps__`, package-owned namespace and public SDK contracts.
Do not commit or push unless requested. Select checks using `ctx/docs/code/testing.md`.
