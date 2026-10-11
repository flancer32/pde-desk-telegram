# Repository Map

- Path: `ctx/docs/filesystem.md`
- Changed: `20261011`

`main` is the PDE v2 browser migration. `v0.x` preserves the complete PDE v1 package.

- `ctx/docs/product/overview.md`, `next-iteration.md`: current product scope.
- `ctx/docs/architecture/overview.md`, `migration/overview.md`: current architecture and staged plan.
- `ctx/docs/environment/overview.md`, `code/overview.md`, `code/testing.md`: current execution/check profile.
- Other documents explicitly labelled historical: prior implementation evidence only.
- `src/`: SDK Adapter, private session seam and Node static-mount plugin.
- `web/`: browser initializer and POC-derived setup modules.
- `test/`: deterministic unit, real DI/plugin, browser-profile and package-artifact checks.
- `skills/pde-desk-telegram/`: published consumer instructions.
- `types.d.ts`, `package.json`, `package-lock.json`: types, distribution and exact dependency revisions.

Context stays versioned with the package and outside the published npm artifact.
