// @ts-check

/**
 * @namespace Alarisa_Dcr_Tool_Telegram_Api_Tool
 * @description DI-resolved public Tool facade for Telegram operations.
 */

/**
 * @param {object} deps
 * @param {Alarisa_Dcr_Tool_Telegram_Service_Tool} deps.service
 * @returns {Alarisa_Dcr_Tool_Telegram_Api_Tool}
 */
export default function ToolApi({service}) {
    return Object.freeze({
        operations: service.operations,
        descriptors: service.descriptors,
        invoke: service.invoke,
        execute: service.execute,
    });
}

export const __deps__ = Object.freeze({
    default: Object.freeze({service: 'Alarisa_Dcr_Tool_Telegram_Service_Tool$'}),
});
