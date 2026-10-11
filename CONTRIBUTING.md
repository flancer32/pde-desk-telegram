# Contributing

This package is a browser-local Telegram Adapter for PDE v2; the prior Node Desk is retained in `v0.x`.
Before extending the Operation surface, document Resource scope, inputs/results, authority requirements,
side effects, failure modes and idempotency in the migration plan or an authorized issue.

Use public SDK Core/Desk contracts and explicit TeqFW DI. Keep Hub OAuth/MCP and PRT Exposure enforcement
outside this package. Keep browser authentication/session data local and out of logs/contracts/fixtures.
Select checks from `ctx/docs/code/testing.md`. Deterministic checks must never contact Telegram.
