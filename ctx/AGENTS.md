# Cognitive Context

- Path: `ctx/AGENTS.md`
- Template Version: `20261118`
- Changed: `20261117`

## Purpose

This directory contains the project cognitive context. `docs/` declares the accepted target, including approved requirements not yet implemented. Obsolete states, historical narratives, plans, progress reports, and evidence are not authoritative declarations; Git preserves their history.

`agent/` holds project-local operations and `assets/` holds supporting materials; neither has authority over `docs/`. Keep generic ADSM methodology outside the project context.

## Bootstrap Marker

- This context follows ADSM conventions.
- Use skill `adsm-ctx` for structure validation, upgrade logic, and methodology rules.

## Level Map

- `agent/` — project-local agent and desk materials outside the reusable ADSM baseline.
- `assets/` — visual, generated, rendered, or auxiliary artifacts that support documentation without defining authoritative meaning.
- `docs/` — project-facing documentation and constraints.
- `AGENTS.md` — level definition for `ctx/`.
- `README.md` — short entry note for the cognitive context.
- `adsm.json` — context metadata for versioning and upgrade eligibility.

## Level Boundary

Defines:

- `ctx/` as the project cognitive context boundary.
- The split between project-facing documentation and project-local agent materials.
- The local entry points agents should read before deeper work.

Does NOT define:

- Product-specific meaning that belongs in subordinate product and architecture documents.
- Implementation structure outside the cognitive context.
- Detailed ADSM methodology that belongs to the skill and its references.

## Local Reading Map

- Read `README.md` for a short entry note.
- Read `docs/filesystem.md` for the top-level repository map.
- Read `docs/` for project documentation.

## Isolated Desk Documentation Scope

The active package target is `ctx/docs/product/overview.md` and `ctx/docs/architecture/overview.md` from the repository root, under canonical pde-skill. Earlier product/architecture designs and code/environment evidence are version-specific where explicitly retained. They do not govern new browser Desk authority or certify target mechanisms. Read existing public consumer APIs separately from target integration requirements.
