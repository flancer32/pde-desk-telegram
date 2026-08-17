# Architecture Overview

- Path: `ctx/docs/architecture/overview.md`
- Template Version: `20260702`
- Changed: `20260817`

Keep this document short enough for fast supervision.

If the draft grows too large, move detail into `structure.md`, `behavior.md`, `state.md`, `integration.md`, `constraints.md`, `decisions.md`, `checklists.md`, or `supervision.md` and keep only the load-bearing overview here.

## Purpose

Provide a compact entry point to the architecture level.

## Architecture Role

Describe how this level translates product intent into stable engineering structure.

This level should answer briefly:

- what is structurally built;
- how the system behaves internally;
- where state is owned;
- what integrations exist;
- what constraints must not be violated;
- why key decisions were made;
- how human and agents supervise architectural consistency.

## Architectural Style

Describe the stable architectural style or organizing principle of the system.

## Major Areas

List the main architectural areas and explain what each area is responsible for.

Do not list source directories, classes, database tables, or endpoint inventories here.

## Documentation Map

Use this level in the following navigation pattern:

- Read `structure.md` when the question is "what are the main architectural areas and boundaries?"
- Read `behavior.md` when the question is "how do those areas work together through major internal flows?"
- Read `checklists.md` when the question is "which fast human checks should I run before concluding that agent work drifted?"
- Read `state.md` when the question is "where is authoritative state owned, persisted, changed, and derived?"
- Read `integration.md` when the question is "which external systems and internal contract boundaries matter?"
- Read `constraints.md` when the question is "which architectural options are forbidden or non-negotiable?"
- Read `decisions.md` when the question is "why was this architecture chosen over other durable alternatives?"
- Read `supervision.md` when the question is "what may agents change, what requires approval, and what signals drift?"

## Product Dependency

State explicitly that architecture depends on product documentation.

Product documentation defines what the product is.

Architecture documentation defines how that product is realized structurally.

The expected dependency is:

```text
product
  → architecture
  → environment
  → code
```

Architecture must not redefine product meaning, invent missing product behavior, or normalize product contradictions silently.

## Collaboration

Describe how one human and many agents use this architecture level as an operational interface.
