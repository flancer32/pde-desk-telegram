# Architecture Constraints

- Path: `ctx/docs/architecture/constraints.md`
- Changed: `20260817`

## Core Constraints

- Preserve the product boundary of one narrow Telegram DCR Tool.
- Model the capability source on the Telegram User API / MTProto API and use TDLib as the first implementation mechanism, never the Bot API.
- Keep personal Telegram credentials and reusable user-session secrets on the trusted side.
- Require an explicit stable `chatId` and final non-empty plain text before an external send.
- Reject invalid input rather than guessing or substituting a recipient.
- Do not automatically retry a dispatched message send; report uncertain completion instead. Generalized retry and DCR idempotency are non-goals of this iteration.
- Treat only the two exposed operations as permitted for this proof iteration; do not infer a permanent authorization mechanism from that allow-all rule.
- Keep the standalone implementation independent of an unvalidated future DCR Runtime protocol.

## Boundary Constraints

Architecture must not redefine product roles, interpret natural-language intent, become a general Telegram client, or silently add human-name resolution, history reading, incoming processing, autonomous replies, broad discovery, media, editing, deletion, group/channel administration, multi-Principal operation, or a DCR transport in this iteration.

## Change Constraints

Human approval is required for:

- a new architectural owner or authority boundary;
- a new persistent state category or storage owner;
- a new external integration;
- a new major system boundary;
- a public or future-runtime contract that is not already accepted in product documentation.

## Human Review Use

Before approving architecture expansion, verify that the change preserves credential isolation, unambiguous recipient resolution, explicit request semantics, explicit uncertain-outcome handling without automatic retry, and the narrow MVP scope.
