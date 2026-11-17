# Repository Map

- Path: `ctx/docs/filesystem.md`
- Changed: `20261114`

The working tree implements the standalone PDE v3 Browser Desk migrated from the PDE v2 browser implementation. `v0.x`, `v1`, and `v2` are historical branches.

- `ctx/docs/product/overview.md`: current product scope.
- `ctx/docs/architecture/overview.md`, `migration/v3-baseline.md`: accepted architecture and current integration route.
- `ctx/docs/environment/overview.md`, `code/overview.md`, `code/testing.md`: current execution/check profile.
- `ctx/docs/verification/`: cross-cutting specification boundary; no product verification coverage is implied by its existence.
- `ctx/agent/archive/`, `ctx/agent/proposals/`: historical evidence and unapproved review artifacts, outside declarative authority.
- `src/`: Node.js application startup, DI/configuration and server-side delivery.
- `web/`: browser-only application and Resource code. Keep conventional public entry files such as the manifest and favicon at its root; organize application modules, Resource code, assets and built vendor bundles in subdirectories. See [browser resources and delivery](code/overview.md#browser-resources-and-delivery) for layout and mapping conventions.
- `tmpl/`: TeqCMS/TeqTmpl sources and package-template adaptations; keep rendered HTML templates separate from static browser assets.
- `test/`: focused deterministic checks; inspect actual tests for current v3 coverage.
- `skills/pde-desk-telegram/`: published consumer instructions.
- `types.d.ts`, `package.json`: types, distribution and dependency declarations. `.npmrc` selects the canonical lockfile-free installation policy.

Context stays versioned with the package and outside the published npm artifact.
