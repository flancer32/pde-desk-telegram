// @ts-check

/**
 * @namespace Pde_Desk_Telegram_Api_Desk
 * @description DI-resolved public Desk facade for Telegram operations.
 */

/**
 * @param {object} deps
 * @param {Pde_Desk_Telegram_Service_Desk} deps.service
 * @returns {Pde_Desk_Telegram_Api_Desk}
 */
export default function DeskApi({service}) {
    return Object.freeze({
        operations: service.operations,
        descriptors: service.descriptors,
        contribution: service.contribution,
        invoke: service.invoke,
        execute: service.execute,
    });
}

export const __deps__ = Object.freeze({
    default: Object.freeze({service: 'Pde_Desk_Telegram_Service_Desk$'}),
});
