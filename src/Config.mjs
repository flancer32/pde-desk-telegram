// @ts-check

/**
 * @namespace Pde_Desk_Telegram_Config
 * @description Normalized trusted configuration for the Telegram plugin.
 */

const CONFIG_NAMESPACE = 'PDE_DESK_TELEGRAM';
const DEFAULT_SEND_TIMEOUT_MS = 30000;
const DEFAULT_AUTHORIZATION_TTL_SECONDS = 300;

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
 * @param {TeqFw_Cli_Config} [deps.cliConfig]
 * @param {typeof import('node:path')} [deps.path]
 * @returns {Pde_Desk_Telegram_Config}
 */
export default function Config({reader, cliConfig, path}) {
    const raw = reader.get(CONFIG_NAMESPACE);
    const tdlibDirectory = optionalString(raw.TDLIB_DIRECTORY);
    if (tdlibDirectory?.includes('\0')) {
        throw new Error('Invalid TDLib directory configuration.');
    }
    if (tdlibDirectory && (!path || !cliConfig)) throw new Error('TDLib directory requires CLI application-root configuration.');
    const tdlibRoot = tdlibDirectory
        ? (path.isAbsolute(tdlibDirectory) ? tdlibDirectory : path.resolve(cliConfig.applicationRoot, tdlibDirectory))
        : undefined;
    const useTestDc = booleanValue(raw.USE_TEST_DC, false);
    const tdlibProfile = useTestDc ? 'test-dc' : 'production';
    const tdlibDatabaseDirectory = tdlibRoot ? path.join(tdlibRoot, tdlibProfile, 'database') : undefined;
    const tdlibFilesDirectory = tdlibRoot ? path.join(tdlibRoot, tdlibProfile, 'files') : undefined;
    const sendTimeoutMs = positiveInteger(raw.SEND_TIMEOUT_MS) ?? DEFAULT_SEND_TIMEOUT_MS;
    return Object.freeze({
        apiId: positiveInteger(raw.API_ID),
        apiHash: optionalString(raw.API_HASH),
        tdjsonPath: optionalString(raw.TDJSON_PATH),
        tdlibDirectory: tdlibRoot,
        tdlibProfile,
        tdlibDatabaseDirectory,
        tdlibFilesDirectory,
        useTestDc,
        sendTimeoutMs,
        authorizationTtlSeconds: positiveInteger(raw.AUTHORIZATION_TTL_SECONDS) ?? DEFAULT_AUTHORIZATION_TTL_SECONDS,
        testBotToken: optionalString(raw.TEST_BOT_TOKEN),
        testChatId: optionalString(raw.TEST_CHAT_ID),
        testChannelId: optionalString(raw.TEST_CHANNEL_ID),
        productionAcceptance: booleanValue(raw.PRODUCTION_ACCEPTANCE, false),
    });
}

export const __deps__ = Object.freeze({
    default: Object.freeze({reader: 'TeqFw_Cfg_Reader$', cliConfig: 'TeqFw_Cli_Config$', path: 'node:path'}),
});
