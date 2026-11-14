# Repository Map

- Path: `ctx/docs/filesystem.md`
- Changed: `20261114`

The working tree implements the standalone PDE v3 Browser Desk migrated from the PDE v2 browser implementation. `v0.x`, `v1`, and `v2` are historical branches.

- `ctx/docs/product/overview.md`, `next-iteration.md`: current product scope.
- `ctx/docs/architecture/overview.md`, `migration/v3-baseline.md`: accepted architecture and actionable migration map; `migration/overview.md` is historical.
- `ctx/docs/environment/overview.md`, `code/overview.md`, `code/testing.md`: current execution/check profile.
- Other documents explicitly labelled historical: prior implementation evidence only.
- `src/`: application delivery and Resource implementation, including Adapter and Session.
- `web/`: application composition and browser Resource modules, including POC-derived setup code.
- `test/`: focused deterministic checks; inspect actual tests for current v3 coverage.
- `skills/pde-desk-telegram/`: published consumer instructions.
- `types.d.ts`, `package.json`: types, distribution and dependency declarations. `.npmrc` selects the canonical lockfile-free installation policy.

Context stays versioned with the package and outside the published npm artifact.
