// @ts-check

/**
 * @namespace Alarisa_Dcr_Tool_Telegram_Cli_Command_Telegram_Authorize
 * @description Trusted local command for interactive Telegram session authorization.
 * The public TeqFW CLI id is dcr:tool:telegram:authorize in the dcr:tool:telegram namespace.
 * TeqFW CLI treats command ids as opaque strings; ':' is the project convention for namespace parts.
 */

/**
 * @param {object} deps
 * @param {Alarisa_Dcr_Tool_Telegram_Adapter_Tdlib} deps.adapter
 * @param {TeqFw_Log_Provider} deps.logger
 * @returns {object}
 */
export default function Authorize({adapter, logger}) {
    const log = logger.forSource('Alarisa_Dcr_Tool_Telegram_Cli_Command_Telegram_Authorize');
    return Object.freeze({
        id: 'dcr:tool:telegram:authorize',
        summary: 'Authorize the local Telegram session.',
        lifetime: 'finite',
        arguments: Object.freeze([]),
        options: Object.freeze([]),
        execute: async function() {
            const identity = await adapter.authorizeInteractive();
            if (!identity || typeof identity.userId !== 'string') {
                throw Object.assign(new Error('Telegram authorization returned an invalid account identity.'), {
                    code: 'TELEGRAM_INVALID_AUTHORIZATION_RESULT',
                });
            }
            const result = Object.freeze({userId: identity.userId});
            log.info('Telegram authorization is ready.', result);
            return result;
        },
    });
}

export const __deps__ = Object.freeze({
    default: Object.freeze({
        adapter: 'Alarisa_Dcr_Tool_Telegram_Adapter_Tdlib$',
        logger: 'TeqFw_Log_Provider$',
    }),
});
