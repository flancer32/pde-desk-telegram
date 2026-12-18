# GitHub Actions

- Path: `.github/AGENTS.md`
- Template Version: `20261205`
- Changed: `20261218`

Inherit the root `AGENTS.md` and applicable project context, including verification requirements. Accepted project requirements and human instructions can strengthen or replace the default below.

There is no automatic CI on push or pull request. Run checks appropriate to the change before pushing; the manually dispatched LIVE workflow retains release preparation and smoke checks. Keep deeper environment-dependent checks in an appropriate local or advanced environment. A release smoke check is bounded evidence, not proof of full product conformity.
