# Environment Overview

## Scope of This Retained Document

Retained version-specific contract/design for unchanged source. Read [package target architecture](../architecture/overview.md) for the active target; browser PRT, Binding routing and host-owned Exposure here describe the retained profile only. This record does not certify target isolation or new APIs.

## Retained Content

- Path: `ctx/docs/environment/overview.md`
- Changed: `20261012`

Node >=22 hosts static package delivery and deterministic checks. Resource execution runs in a secure
browser context (HTTPS or localhost), with native ESM/import maps, Web Crypto, IndexedDB, WebAssembly,
WebSocket and Web Locks. No TDLib/native binary is required. Missing required APIs refuses setup.

mtcute is pinned to the POC-proven `@mtcute/web@0.32.3`. Host-owned same-origin delivery must include its
transitive ESM and WASM assets. API ID/hash configuration is delivered locally to browser JavaScript;
the API hash is not a secret protected from scripts/visitors receiving that configuration. Production
configuration delivery is host-owned; the POC development endpoint is not part of this package.

One origin lock guards one mtcute storage database, `pde-telegram-desk`, throughout the live client lifetime.
IndexedDB contains reusable Telegram authorization material. Origin/profile changes require authorization
again. Clearing PRT site data can also remove PRT identity/Binding credentials; do not use it as a generic
Telegram logout procedure. Origin changes and browser eviction have no automatic session migration.

Application parameters persist in `pde-telegram-preferences` only after successful authorization.
Same-origin scripts can access these parameters and the Telegram session; no separate encryption/key
layer is claimed. Explicit close/sign out removes parameters; browser termination does not.

## Host Lifecycle And Portability

Current `main` is a browser execution profile. The Node plugin serves assets; it is not Node Resource execution. Session restoration requires an active browser page and retains browser-origin storage rules. Background/suspension or OS termination can stop transport/execution; no unrestricted Service Worker/native background mode is supplied. Wider native/Node integration must use explicit compatible facilities without imposing them on SDK Desk or changing [authority/Binding semantics](https://github.com/flancer32/pde-skill/blob/main/skills/pde-skill/references/architecture.md#prt-execution-environments). Legacy `v0.x` remains separate, not an automatic portable fallback.
