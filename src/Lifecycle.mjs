// @ts-check

/**
 * @namespace Alarisa_Dcr_Tool_Telegram_Lifecycle
 * @description TeqFW CLI lifecycle participant that closes TDLib resources.
 */

/**
 * @param {object} deps
 * @param {Alarisa_Dcr_Tool_Telegram_Adapter_Tdlib} deps.adapter
 * @returns {object}
 */
export default function Lifecycle({adapter}) {
    return Object.freeze({
        initialize: async function() {},
        activate: async function() {},
        deactivate: async function() {
            await adapter.close();
        },
        dispose: async function() {
            await adapter.close();
        },
    });
}

export const __deps__ = Object.freeze({
    default: Object.freeze({adapter: 'Alarisa_Dcr_Tool_Telegram_Adapter_Tdlib$'}),
});
