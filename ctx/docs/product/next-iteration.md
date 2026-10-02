# Next-Iteration Product Boundary

- Path: `ctx/docs/product/next-iteration.md`
- Changed: `20261002`

Resource Adapter for Telegram with local credentials and session storage.

Repository identity remains `flancer32/pde-desk-telegram` by the human decision on 2026-10-02. The conceptual first-party family role is `pde-desk-telegram`. npm identity remains `@flancer32/pde-desk-telegram`; DI namespace remains `Pde_Desk_Telegram_`.

The accepted next iteration is defined by [PDE responsibility map](https://github.com/flancer32/pde-skill/blob/a2bd34c04b1810c4c6882852b0bc54e797ab78cd/ctx/agent/gpt/work/05-mvp-repositories.md). Hub owns MCP/OAuth and Invoker permissions. Personal Runtime owns Adapter hosting, per-Hub exposure, local policy and dispatch. Resource credentials remain local to Runtime/Adapter. Adapters ultimately consume the public pde-sdk-desk contract independently of PRT implementations.

Existing Desk/Capability/Permission/Registry terminology and executable interfaces in this repository describe retained previous-iteration functionality. They do not define the new Adapter API or future Hub/PRT architecture. The public pde-sdk-desk API has not been accepted. No functional migration or new wire contract is introduced during initialization.
