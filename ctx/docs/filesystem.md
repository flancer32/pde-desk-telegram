# Filesystem Structure

- Path: `ctx/docs/filesystem.md`
- Changed: `20260817`

## Purpose

Defines the top-level repository navigation model. It lists only root-level directories and files; lower-level structure belongs to the corresponding local `AGENTS.md` files and code documentation.

## Root Structure

- `.agents/` — repository-local agent skills, including project conventions.
- `ctx/` — ADSM cognitive context with project documentation, assets, and local agent boundaries.
- `skills/` — package-owned agent guidance published with the npm package.
- `src/` — native ESM package implementation: configuration, TDLib bridge/adapter, Telegram capability and Owner QR services, public Desk facade, protected web handler, and lifecycle plugin.
- `web/` — package-owned static Owner setup page; it contains no QR link/token or secret material.
- `test/` — Node.js test tree with unit, plugin/DI, Test DC integration, and Production acceptance suites.

Generated, dependency, cache, and local desk directories such as `.git/`, `.codex/`, `node_modules/`, and `var/` are not part of the authoritative project map.

## Root Files

- `.env` — ignored local environment overrides; never commit credentials or session material.
- `.env.example` — safe development configuration placeholder.
- `.gitignore` — repository ignore rules.
- `AGENTS.md` — root-level agent instructions and context entry point.
- `CHANGELOG.md` — release history.
- `CONTRIBUTING.md` — contribution and security-boundary guidance.
- `LICENSE` — Apache-2.0 license.
- `README.md` — repository orientation and product summary.
- `SECURITY.md` — security disclosure and credential-handling policy.
- `jsconfig.json` — JavaScript and JSDoc type-check configuration.
- `package-lock.json` — npm dependency lockfile.
- `package.json` — package metadata, TeqFW namespace mapping, and project scripts.
- `types.d.ts` — package-level ambient type map.

## Boundary Definition

- `ctx/` is the authoritative project cognitive context.
- `src/` and `test/` are implementation and verification areas, not sources of product meaning.
- `.env` and ignored local directories may contain development state but never authoritative project meaning.
