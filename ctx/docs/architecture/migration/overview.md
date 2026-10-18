# Migration Boundary

- Path: `ctx/docs/architecture/migration/overview.md`
- Changed: `20261018`

Read [next-iteration product boundary](../../product/next-iteration.md) first.

The canonical namespace maps to real existing `.mjs` components under `src/`. No new first-party namespace or Adapter API is introduced. Retained prior functionality and its project context remain in place.

## Follow-up decisions

- Replace legacy `@flancer32/pde-sdk` contract consumption only after `pde-sdk-desk` defines its public Adapter contract.
- Map current Desk descriptors, Operation identifiers, Permission evaluation, Registry registration, and CLI lifecycle to accepted future contracts; do not rename them speculatively.
- Choose a stable globally collision-resistant vendor-qualified Adapter Code. Current legacy Desk IDs are not approved next-iteration Adapter Codes.
- Add SDK conformance tests when the contract exists; existing tests prove retained behavior only.
- Isolate current Person setup/editor web integration from legacy `Pde_Runtime_*` tokens when a public replacement exists. Keep those working integrations until then.
- Legacy dependencies are retained; optional real Telegram/Test DC/Production acceptance is outside structural initialization and must not load local secret configuration.

The adapter does not depend on any new `pde-prt-*` implementation package. The next-iteration migration requires an accepted SDK contract before source or dependency replacement.

## Reaction output contract migration (v1)

Message/history reads exclude reaction snapshots; reaction failures now require `totalCount: -1`. This is a package-owned output contract change, separate from the future SDK migration. See [decision](../decisions.md) and the published [consumer migration notes](../../../../skills/pde-desk-telegram/references/reactions-migration.md). Hosts must refresh generated descriptor/MCP schemas and consumers must stop using message reactions as a candidate filter. No SDK or authorization model change is introduced.
