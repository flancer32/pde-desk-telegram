# Repository Map

- Path: `ctx/docs/filesystem.md`
- Template Version: `20260707`
- Changed: `20261218`

The working tree implements the standalone PDE v3 Browser Desk migrated from the PDE v2 browser implementation. `v0.x`, `v1`, and `v2` are historical branches.

- `ctx/`: cognitive context, project declarations and supporting materials; follow its local navigation.
- `bootstrap/`: dependency injection startup configuration.
- `scripts/`: package build tooling.
- `src/`: Node.js application startup, DI/configuration and server-host setup.
- `web/`: browser-only application and Resource code. Keep conventional public entry files such as the manifest and favicon at its root; organize application modules, Resource code, assets and built vendor bundles in subdirectories. See [browser resources and delivery](code/overview.md#browser-resources-and-delivery) for layout and mapping conventions.
- `tmpl/`: TeqCMS/TeqTmpl sources and package-template adaptations; keep rendered HTML templates separate from static browser assets.
- `test/`: focused deterministic checks; inspect actual tests for current v3 coverage.
- `skills/`: published consumer instructions.
- `types.d.ts`, `package.json`: types, distribution and dependency declarations. `.npmrc` selects the canonical lockfile-free installation policy.

Context stays versioned with the package and outside the published npm artifact.
