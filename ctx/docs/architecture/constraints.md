# Architecture Constraints

- Path: `ctx/docs/architecture/constraints.md`
- Changed: `20260820`

## Core Constraints

- Preserve the product boundary of one Telegram DCR Tool with narrow responsibility: Telegram representation and execution, not Assistant reasoning, DCR authorization, or unrelated external systems.
- Model capability availability per Telegram Identity and identity kind. TDLib is the user-identity mechanism; Bot API is the narrow bot-identity mechanism for `getMe` and `sendMessage`.
- Keep credentials and reusable sessions for every Telegram Identity inside the Telegram Tool trusted boundary.
- Require an explicit stable `chatId` and final non-empty plain text before an external send.
- Reject invalid input rather than guessing or substituting a recipient.
- Treat the immediate TDLib `sendMessage` response as pending, not success; resolve a send as success only after its correlated `updateMessageSendSucceeded` terminal update. Treat `updateMessageSendFailed` or correlated deletion/loss of the pending outgoing message as terminal failure; timeout without recognizable terminal evidence is uncertain.
- Do not automatically retry a dispatched message send; report terminal failure or uncertain completion instead. Generalized retry and DCR idempotency are non-goals of this iteration.
- In standalone development, only the trusted local test harness invokes legacy Tool operations directly because authorization is absent from the package. DCR Runtime authorization belongs to `@flancer32/alarisa-dcr`; DCR interoperability belongs to `@flancer32/alarisa-dcr-contract`, not the Tool.
- `dcr:tool:telegram:authorize` is a trusted local setup command in the `dcr:tool:telegram` namespace, not a Tool operation, an Assistant-facing capability, or an alternate DCR execution path. No Tool operation may be added as a CLI command without explicit product and architecture approval.
- CLI command metadata is static under `teqfw.fw.cli.commands`; a lifecycle component is declared only through `teqfw.fw.cli.plugin` and implements only `onStartup()` and `onShutdown()`.
- Commands and lifecycle plugins use ordinary DI dependencies only. They do not create/configure a Container, receive Bootstrap or Host internals, install signal handlers, or set `process.exitCode`; the TeqFW executable owns process lifecycle and status.
- Depend only on `@flancer32/alarisa-dcr-contract` for DCR interoperability; do not depend on DCR Runtime implementation, MCP, HTTP, CLI, registry, policy, or another transport adapter.
- Keep deterministic fake-boundary unit tests, real TDLib Telegram Test DC integration tests, explicit Bot API acceptance, and explicit Production acceptance separate.
- `npm test` must never create Telegram side effects, and ordinary integration tests must never use Production Telegram.
- Production acceptance is manual and explicit, has an additional side-effect opt-in, and can send only to the current authenticated Principal's programmatically verified Saved Messages chat; no arbitrary, named, configured, CLI-provided, or externally saved destination is permitted.
- Production acceptance must send through the public Tool boundary. Trusted harness/setup code may use internal TDLib mechanics to determine the verified self-chat without creating a new public Tool operation.
- Test DC and Production TDLib sessions, database directories, and files directories must be independently configured and physically separate.
- A Production `uncertain` outcome must not trigger automatic resend. Cleanup is diagnostic only: cleanup failure does not overturn a proved send success.

## Boundary Constraints

Architecture must not redefine product roles, interpret natural-language intent, add DCR authorization or unrelated external systems to the Tool, expose raw TDLib or Bot API, or silently add human-name resolution, history reading, incoming processing, autonomous replies, broad discovery, media, editing, deletion, group/channel administration, identity registry/storage, persistent identity discovery, or a DCR transport in this iteration. The minimal Tool-internal identity routing seam is explicit and non-persistent; it never substitutes identities. The Tool must never expand DCR authorization; Telegram technical incompatibility is Tool-owned failure, not DCR `DENY`.

## Change Constraints

Human approval is required for:

- a new architectural owner or authority boundary;
- a new persistent state category or storage owner;
- a new external integration;
- a new major system boundary;
- a public integration contract that is not already accepted in product documentation.

## Human Review Use

Before approving architecture expansion, verify that the change preserves credential isolation, unambiguous recipient resolution, explicit request semantics, explicit uncertain-outcome handling without automatic retry, and the intentionally small current implementation scope.
