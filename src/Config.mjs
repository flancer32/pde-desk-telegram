// @ts-check

/**
 * @namespace Alarisa_Dcr_Tool_Telegram_Config
 * @description Normalized trusted configuration for the Telegram plugin.
 */

const CONFIG_NAMESPACE = 'ALARISA_DCR_TOOL_TELEGRAM';
const DEFAULT_SEND_TIMEOUT_MS = 30000;

/**
 * @param {unknown} value
 * @returns {string|undefined}
 */
function optionalString(value) {
    return typeof value === 'string' && value.length > 0 ? value : undefined;
}

/**
 * @param {unknown} value
 * @returns {number|undefined}
 */
function positiveInteger(value) {
    const result = typeof value === 'number' ? value : Number(value);
    return Number.isSafeInteger(result) && result > 0 ? result : undefined;
}

/**
 * @param {unknown} value
 * @param {boolean} fallback
 * @returns {boolean}
 */
function booleanValue(value, fallback) {
    if (value === true || value === 'true' || value === '1') return true;
    if (value === false || value === 'false' || value === '0') return false;
    return fallback;
}

/**
 * @param {object} deps
 * @param {TeqFw_Cfg_Reader} deps.reader
 * @returns {Alarisa_Dcr_Tool_Telegram_Config}
 */
export default function Config({reader}) {
    const raw = reader.get(CONFIG_NAMESPACE);
    const sendTimeoutMs = positiveInteger(raw.SEND_TIMEOUT_MS) ?? DEFAULT_SEND_TIMEOUT_MS;
    return Object.freeze({
        apiId: positiveInteger(raw.API_ID),
        apiHash: optionalString(raw.API_HASH),
        tdjsonPath: optionalString(raw.TDJSON_PATH),
        databaseDirectory: optionalString(raw.DATABASE_DIRECTORY),
        filesDirectory: optionalString(raw.FILES_DIRECTORY),
        useTestDc: booleanValue(raw.USE_TEST_DC, false),
        sendTimeoutMs,
        testBotToken: optionalString(raw.TEST_BOT_TOKEN),
        testChatId: optionalString(raw.TEST_CHAT_ID),
        testChannelId: optionalString(raw.TEST_CHANNEL_ID),
        productionAcceptance: booleanValue(raw.PRODUCTION_ACCEPTANCE, false),
    });
}

export const __deps__ = Object.freeze({
    default: Object.freeze({reader: 'TeqFw_Cfg_Reader$'}),
});
