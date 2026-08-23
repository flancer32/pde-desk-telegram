// @ts-check

/**
 * @namespace Pde_Desk_Telegram_Lifecycle
 * @description Registers Telegram operations at CLI startup and closes TDLib resources on shutdown.
 */

/**
 * @param {object} deps
 * @param {Pde_Desk_Telegram_Adapter_Tdlib} deps.adapter
 * @param {Pde_Desk_Telegram_Api_Desk} deps.desk
 * @param {Pde_Sdk_Operation_Registry} deps.registry
 * @returns {TeqFw_Cli_Api_Plugin}
 */
export default function Lifecycle({adapter, desk, registry}) {
    return {
        onStartup: async function() {
            for (const descriptor of desk.operations()) registry.register(descriptor);
        },
        onShutdown: async function() {
            await adapter.close();
        },
    };
}

export const __deps__ = Object.freeze({
    default: Object.freeze({
        adapter: 'Pde_Desk_Telegram_Adapter_Tdlib$',
        desk: 'Pde_Desk_Telegram_Api_Desk$',
        registry: 'Pde_Sdk_Operation_Registry$',
    }),
});
