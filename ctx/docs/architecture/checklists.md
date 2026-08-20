# Architecture Checklists

- Path: `ctx/docs/architecture/checklists.md`
- Changed: `20260820`

## Drift Diagnosis Checklist

- Does the proposed change introduce a new authority owner, External Identity selection rule, or external side effect?
- Are credentials and user-session secrets still confined to the Telegram Tool trusted boundary?
- Is the target explicit and unambiguous before any send?
- Does the change interpret natural language or expand the current implementation scope without the required capability documentation?
- Does a timeout or lost response produce an explicit uncertain outcome without an automatic duplicate send?
- Is a temporary standalone contract being treated as the target shared DCR contract?
- Does the change make the Tool depend on DCR Runtime implementation or a transport, duplicate a shared contract, or let DCR decide Telegram compatibility?

## Approval Checklist

- Product documentation defines the new capability or boundary.
- Architecture documentation names the new owner, state, integration, or contract.

## First Capability Readiness

- A local Ubuntu TDLib runtime is usable from the Node.js package.
- Local ignored configuration supplies Telegram application credentials and distinct persistent state directories.
- A trusted interactive setup path can complete phone, code, and optional 2FA authorization and observes TDLib `authorizationStateReady`.
- `dcr:tool:telegram:authorize` is declared in static TeqFW CLI metadata under the `dcr:tool:telegram` namespace, is discoverable through `teq help`, and resolves only when explicitly selected.
- The lifecycle component is declared through `teqfw.fw.cli.plugin`, implements `onStartup()`/`onShutdown()`, and closes the adapter through the host shutdown path.
- `telegram.account.getMe` proves which current TDLib user identity the restored session represents; it does not prove a permanent one-identity product boundary.
- Test DC integration restores a dedicated Test DC session with state directories separate from Production and proves a real terminal send result through the public Tool boundary.
- `operations()` declares `telegram.account.getMe` and `telegram.message.send` with stable identifiers and input/result/error contracts; no raw TDLib operation is exposed.
- Shared descriptors expose `operationId`, schemas, and handlers receiving `Tool Invocation.externalIdentity`; user and bot bindings use the same operation IDs.
- Bot API acceptance obtains the bot ID from `getMe`, then performs exactly one configured-chat send without retry.
- Standalone execution is limited to a trusted local test harness; authorization is absent from the package and belongs to DCR Runtime.
- A real test message carries a unique marker, reaches correlated TDLib terminal send success, and returns final message identity that can be checked against the requested chat, text, and authenticated sender.
- Unit coverage proves pending-send terminal success, terminal failure, correlated deletion/loss failure, and timeout uncertainty without a real Telegram account.
- Unit, integration, and acceptance tests remain distinct; only the latter two are explicitly invoked and create external effects.

## Further Expansion Approval

- The human has approved new persistent state, external integrations, and major system boundaries.
- Code and tests can verify the stated invariant without exposing secrets.

## Baseline Verification

- `adsm-ctx adsm-ctx:validate`
- `teqfw-esm-validator src`
- `npm run typecheck`
- `npm test`
- `git diff --check`

## Reading Route

Read `constraints.md` and `decisions.md` before approving architecture expansion; then read `state.md`, `integration.md`, and `behavior.md` for the affected boundary.
