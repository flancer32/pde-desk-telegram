# Implementation Context

- Path: `ctx/docs/code/overview.md`
- Changed: `20261113`

The browser application implements the [v3 Resource contract](../architecture/migration/v3-resource-contract.md). Consult source and verification reports for exact behavior and evidence limits. [Resource integration](../architecture/migration/v3-baseline.md) defines the current shared and Resource boundaries.

Use the public `pde-desk-api` Operation interface and current Desk Web application composition. Resource code validates input, projects bounded results, owns local session lifecycle and returns evidence-bearing execution results. Shared Desk infrastructure owns identity, attachments, Policies, routing and replay protection. Do not carry v1 deadline/cancellation or `chatId` membership assumptions into v3. No Node/TDLib fallback is part of the browser target.

Resource Settings hosts Telegram setup and lifecycle controls; restoration starts with the application independently of route visits. `npm start` uses the prebuilt browser bundle; `npm run build:web` rebuilds it from source and `prepack` rebuilds the package artifact.

`src/Telegram/Models.mjs` defines canonical `user:`, `group:` and `channel:` peer IDs plus plain identity, peer, dialog and text-message projections. `src/Telegram/MtcuteClientPort.mjs` provides the internal mtcute boundary for connected identity, exact peer resolution, contact discovery, bounded dialog/history pages, direct message reads and peer/global search. `Session.getMtcutePort()` only provides the port while the existing browser session is attached. `web/definition.mjs` and the Resource Adapter expose seven read-only Operations; opaque pagination handles stay in the attached Session.

Keep setup credentials, provider objects and raw failures out of Definitions, results and diagnostics. Preserve separate disconnect, restoration intent, logout, Resource storage removal and Desk detachment semantics. For a dispatched send, an ambiguous acknowledgment must remain an unknown outcome; do not introduce automatic resend, durable queue or replay. Consult [testing](testing.md) for focused evidence and its limits.
