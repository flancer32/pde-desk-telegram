// @ts-check

/**
 * @namespace Pde_Desk_Telegram_Cli_Command_Telegram_Authorize
 * @description Trusted local command for interactive Telegram session authorization.
 * The public TeqFW CLI id is pde:desk:telegram:authorize in the pde:desk:telegram namespace.
 * TeqFW CLI treats command ids as opaque strings; ':' is the project convention for namespace parts.
 */

/**
 * @param {object} deps
 * @param {Pde_Desk_Telegram_Adapter_Tdlib} deps.adapter
 * @param {Pde_Desk_Telegram_Cli_Interactive} deps.interactive
 * @param {TeqFw_Log_Provider} deps.logger
 * @returns {object}
 */
export default function Authorize({adapter, interactive, logger}) {
    const log = logger.forSource('Pde_Desk_Telegram_Cli_Command_Telegram_Authorize');
    return Object.freeze({
        id: 'pde:desk:telegram:authorize',
        summary: 'Authorize the local Telegram session.',
        lifetime: 'finite',
        arguments: Object.freeze([]),
        options: Object.freeze([]),
        execute: async function() {
            const alreadyReady = typeof adapter.isReady === 'function' && adapter.isReady();
            const method = alreadyReady ? undefined : await interactive.chooseMethod();
            const identity = await adapter.authorizeInteractive({
                method,
                onQrLoginLink: interactive.showQrLoginLink,
                requestPhoneNumber: interactive.requestPhoneNumber,
                requestAuthenticationCode: interactive.requestAuthenticationCode,
                requestPassword: interactive.requestPassword,
                requestEmailAddress: interactive.requestEmailAddress,
                requestEmailCode: interactive.requestEmailCode,
                requestRegistration: interactive.requestRegistration,
            });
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
        adapter: 'Pde_Desk_Telegram_Adapter_Tdlib$',
        interactive: 'Pde_Desk_Telegram_Cli_Interactive$',
        logger: 'TeqFw_Log_Provider$',
    }),
});
