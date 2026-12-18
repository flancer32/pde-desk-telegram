# Project Documentation

- Path: `ctx/docs/AGENTS.md`
- Template Version: `20261118`
- Changed: `20261218`

## Purpose

This branch holds authoritative project declarations. Product → architecture → environment → code is the ordered hierarchy; lower levels refine upstream meaning. The mandatory Verification Layer is cross-cutting and does not establish a fifth declarative authority.

The documentation describes the accepted target, including approved requirements not yet implemented; evidence, obsolete states, plans, and progress reports do not establish that target. Keep detailed ADSM methodology in the skill.

## Bootstrap Marker

- This documentation baseline follows ADSM conventions.
- Use skill `adsm-ctx` for structure validation, document-shape discipline, and methodology rules.

## Level Map

- `architecture/` — project architecture documents.
- `code/` — code-level constraints and testing guidance.
- `environment/` — runtime and infrastructure assumptions.
- `product/` — product meaning, roles, and use cases.
- `verification/` — cross-cutting durable verification specifications.
- `AGENTS.md` — entry note for `ctx/docs/`.
- `ai-intro.md` — compact agent orientation for the concrete project.
- `filesystem.md` — top-level repository map.

## Level Boundary

Defines:

- The declarative documentation boundary for the project.
- The documentation dependency chain from product to code.
- The local entry points used to orient agents within `ctx/docs/`.

Does NOT define:

- Project-local agent operations under `ctx/agent/`.
- Product source files or runtime assets outside documentation.
- Detailed ADSM methodology beyond the bootstrap routing marker.

## Documentation Rules

- Use explicit line breaks to keep each durable statement easy to scan.
- Use section separators only where they improve navigation or clarify a level boundary.
- Keep documents compact and avoid long uninterrupted blocks of text.
- Keep project-facing documents below `5,000` tokens unless a longer document preserves a load-bearing distinction.
- Treat ordinary `*.md` files as agent-facing operational context documents.
- Treat `*.skin.<lang>.md` files as human-facing semantic skins for matching agent documents with the same basename and directory.
- Read a matching skin before changing an agent document.
- Report a human decision if a requested agent-document change would violate the matching skin.
- Keep project-specific nested subdirectories inside `product/`, `architecture/`, `environment/`, and `code/` when they improve maintainability.
- Keep each documentation level to no more than nine direct directories and nine direct ordinary files, excluding `AGENTS.md` and paired `*.skin.<lang>.md` files, where practical.
- When a level deliberately exceeds either value, add a `## Documentation Capacity Exception` section to that level's `AGENTS.md` that states the exception and its reason.
- Place durable verification specifications under their primary declarative targets and link secondary targets. Keep specifications separate from observations, evidence records, and operational feedback state.
- Put visual, generated, rendered, or auxiliary artifacts under `ctx/assets/**`.
- Maintain `Path` and `Changed` attributes in stable documents.

## Isolated Desk Documentation Scope

The active package target is `ctx/docs/product/overview.md` and `ctx/docs/architecture/overview.md` from the repository root, under canonical pde-skill. Earlier product/architecture designs and code/environment evidence are version-specific where explicitly retained. They do not govern new browser Desk authority or certify target mechanisms. Read existing public consumer APIs separately from target integration requirements.
