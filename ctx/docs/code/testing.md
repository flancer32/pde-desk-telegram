# Testing Overview

## Scope of This Retained Document

Retained version-specific contract/design for unchanged source. Read [package target architecture](../architecture/overview.md) for the active target; browser PRT, Binding routing and host-owned Exposure here describe the retained profile only. This record does not certify target isolation or new APIs.

## Retained Content

- Path: `ctx/docs/code/testing.md`
- Changed: `20261013`

Owned target: public SDK Desk Adapter conformance, browser-owned session lifetime and bounded Telegram
identity/contact/chat/history outputs and uncertainty-safe sends. Finish this package's checks first; do not recursively run SDK/Hub/PRT suites.

`npm test` runs unit, plugin, browser-profile and package artifact tests. All are deterministic and make
no Telegram requests. Unit tests map to source; plugin tests resolve installed SDK providers and the real
TeqFW namespace/Container. Browser-profile tests inject fake clients/locks to verify setup ownership and
sanitized failures. They do not prove native browser storage, ESM/WASM loading or actual authorization.

For implementation changes run `npm test`, `npm run typecheck`, `npm run check:esm`. Source/topology changes
also require `npm run check:topology`; context changes require `npm run check:context`; finish with
`git diff --check`. For documentation-only changes omit runtime/type checks.

Actual Chromium and assembled Hub acceptance now live in PRT App `telegram-browser.test.mjs` and
`telegram-mcp.test.mjs`, with actual npm ESM/WASM/host integration and a deterministic Telegram provider.
They prove browser/host composition, not live MTProto credentials or Telegram login. Never run automatic live authentication/send tests or load local secret config.
Known package-root ESM validator limitations must be reported as actual failures, not hidden with a
source-only check. Global validator CLIs are verification tools, not production dependencies.

Contact-search tests use deterministic `getContacts` fakes for Unicode matching, result limits,
malformed provider/input data, privacy, unavailable/replaced sessions and aborted/expired Invocations.
Real SDK DI tests validate the descriptor/output contract and independent generic allow/deny policies;
these do not establish a new assembled Hub/MCP or real-account acceptance claim.
