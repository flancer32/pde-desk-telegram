# Implementation Context

- Path: `ctx/docs/code/overview.md`
- Changed: `20261117`

The browser application implements the [v3 Resource contract](../architecture/migration/v3-resource-contract.md). Consult source and verification reports for exact behavior and evidence limits. [Resource integration](../architecture/migration/v3-baseline.md) defines the current shared and Resource boundaries.

Use the public `pde-desk-api` Operation interface and current Desk Web application composition. Resource code validates input, projects bounded results, owns local session lifecycle and returns evidence-bearing execution results. Shared Desk infrastructure owns identity, attachments, Policies, routing and replay protection. Do not carry v1 deadline/cancellation or `chatId` membership assumptions into v3. No Node/TDLib fallback is part of the browser target.

Resource Settings hosts Telegram setup and lifecycle controls; restoration starts with the application independently of route visits. Keep Node.js startup, DI/configuration and server delivery in `src/`; keep browser application and Resource modules under `web/`. `npm start` uses the prebuilt browser bundle; `npm run build:web` rebuilds it from source and `prepack` rebuilds the package artifact.

## Browser resources and delivery

Each Teq plugin supplying browser resources owns a `web/` directory. Conventional public files such as `index.html`, `robots.txt`, a manifest or favicon may be placed at its root; put application content in subdirectories organized by resource type, feature or route. This Desk uses `web/app/` for application composition and UI, `web/resource/` for Telegram Resource code, `web/assets/` for styles and media, and `web/vendor/` for bundled browser dependencies. A multi-file Web Component keeps its code, client template and styles together under an appropriate component directory. Server-side TeqCMS/TeqTmpl templates and package adaptations belong under `tmpl/`; `tmpl/web/` is public CMS content and must not contain private data.

The delivery target uses TeqCMS and the TeqFW Web static handler to map filesystem roots to URL prefixes. Compose distinct sources for the application's `web/` and required dependency files under `node_modules/`; expose only intended public resources. Configure static prefixes in the CMS publication policy where needed so they bypass template lookup. Keep application routes and template rendering distinct from static source mapping. Preserve the relative URL relationships used by browser imports, CSS, media, Web Components and dependency loaders; an import map can connect bare module specifiers to published URLs. The mtcute WASM loader and binaries are mapped directly from the installed package under one URL prefix.

Prefer directory-based static sources over application-maintained URL-to-file inventories and preloading static files into memory. Server composition owns source registration, runtime configuration and template setup. Retain generated or dynamic responses outside static sources only when the host contract requires them.

`web/resource/Models.mjs` defines canonical `user:`, `group:` and `channel:` peer IDs plus plain identity, peer, dialog and text-message projections. `web/resource/MtcuteClientPort.mjs` provides the internal mtcute boundary for connected identity, exact peer resolution, contact discovery, bounded dialog/history pages, direct message reads and peer/global search, plus text send, edit, inspected forwarding and read-state effects. `web/resource/Session.mjs` only provides the port while the existing browser session is attached. `web/app/definition.mjs` and `web/resource/Adapter.mjs` expose eleven Operations; opaque pagination handles stay in the attached Session. Resource effects validate and preflight before dispatch, never retry at Resource level, and preserve uncertain results as `unknown-outcome`.

Keep setup credentials, provider objects and raw failures out of Definitions, results and diagnostics. Preserve separate disconnect, restoration intent, logout, Resource storage removal and Desk detachment semantics. For a dispatched send, an ambiguous acknowledgment must remain an unknown outcome; do not introduce automatic resend, durable queue or replay. Consult [testing](testing.md) for focused evidence and its limits.
