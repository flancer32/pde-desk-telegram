# Browser Desk Environment

- Path: `ctx/docs/environment/overview.md`
- Template Version: `20261205`
- Changed: `20261113`

The accepted target is a browser Resource using `@mtcute/web`, with a Node delivery process, not a Node Telegram client. A secure browser context, document ESM delivery, WebAssembly, WebSocket, IndexedDB and Web Locks are required by the existing browser client profile. Deliver the required ESM/WASM assets for the selected Desk iframe, including its document import map where used. PDE worker modules resolve independently of that import map. Qualify actual document and worker CSP, WASM, websocket origins and deployed assets. Node and browser compatibility are established by focused checks against the actual package and environment, not by this target declaration.

Telegram application configuration and mtcute session material remain in the effective browser storage context. Trusted scripts in that context can access them; local storage is not a secure vault. Storage partition, browser profile and origin affect availability of the saved session. Browser shutdown or suspension can stop execution; PWA installation is not a background-execution guarantee.

The planned origin is `https://telegram.the.desk.pde.network/`. Prepare an independent installation, service and configuration on the same server as Echo. The delivery settings, listener and service prerequisites are specified in [deployment](deployment.md); keep them consistent when preparing an independent release. Do not modify the host, DNS, proxy, Echo installation or data or run a deployment workflow without separate authorization. Real Telegram login and send also require separate permission. Neither deployment nor live Telegram acceptance is established by local tests.
