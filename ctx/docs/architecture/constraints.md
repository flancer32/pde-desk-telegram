# Architecture Constraints

- Path: `ctx/docs/architecture/constraints.md`
- Changed: `20260817`

## Core Constraints

- Preserve the product boundary of one narrow Telegram DCR Tool.
- Keep personal Telegram credentials and reusable user-session secrets on the trusted side.
- Require explicit target, final content, granted capability, and request identity before an external send.
- Reject ambiguity rather than guessing or substituting a recipient.
- Preserve replay safety for confirmed successful external effects.
- Keep the standalone implementation independent of an unvalidated future DCR Runtime protocol.

## Boundary Constraints

Architecture must not redefine product roles, interpret natural-language intent, become a general Telegram client, or silently add history reading, incoming processing, autonomous replies, broad discovery, media, editing, deletion, or multi-Principal operation.

## Change Constraints

Human approval is required for:

- a new architectural owner or authority boundary;
- a new persistent state category or storage owner;
- a new external integration;
- a new major system boundary;
- a public or future-runtime contract that is not already accepted in product documentation.

## Human Review Use

Before approving architecture expansion, verify that the change preserves credential isolation, unambiguous recipient resolution, explicit request semantics, replay safety, and the narrow MVP scope.
