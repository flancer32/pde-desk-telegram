// @ts-check

/**
 * @namespace Pde_Desk_Telegram_Lifecycle
 * @description TeqFW CLI lifecycle participant that closes TDLib resources.
 */

/**
 * @param {object} deps
 * @param {Pde_Desk_Telegram_Adapter_Tdlib} deps.adapter
 * @returns {TeqFw_Cli_Api_Plugin}
 */
export default function Lifecycle({adapter}) {
    return {
        onStartup: async function() {},
        onShutdown: async function() {
            await adapter.close();
        },
    };
}

export const __deps__ = Object.freeze({
    default: Object.freeze({adapter: 'Pde_Desk_Telegram_Adapter_Tdlib$'}),
});
