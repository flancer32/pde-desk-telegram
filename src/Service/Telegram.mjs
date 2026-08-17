// @ts-check

/**
 * @namespace Alarisa_Dcr_Tool_Telegram_Service_Telegram
 * @description Telegram capability normalization over the TDLib adapter.
 */

/**
 * @param {string} code
 * @param {string} message
 * @returns {Error}
 */
function makeError(code, message) {
    return Object.assign(new Error(message), {code});
}

/**
 * @param {unknown} value
 * @returns {boolean}
 */
function stableId(value) {
    return typeof value === 'string' && /^-?\d+$/.test(value);
}

/**
 * @param {unknown} error
 * @param {string} fallbackCode
 * @returns {Alarisa_Dcr_Tool_Telegram_ErrorData}
 */
function safeError(error, fallbackCode) {
    if (error && typeof error === 'object') {
        const source = /** @type {{code?: unknown, message?: unknown}} */ (error);
        return {
            code: typeof source.code === 'string' ? source.code : fallbackCode,
            message: typeof source.message === 'string' ? source.message : fallbackCode,
        };
    }
    return {code: fallbackCode, message: fallbackCode};
}

/**
 * @param {object} deps
 * @param {Alarisa_Dcr_Tool_Telegram_Adapter_Tdlib} deps.adapter
 * @returns {Alarisa_Dcr_Tool_Telegram_Service_Telegram}
 */
export default function TelegramService({adapter}) {
    /**
     * @returns {Promise<object>}
     */
    const getMe = async function() {
        try {
            const identity = /** @type {{userId?: unknown}} */ (await adapter.getMe());
            if (!identity || !stableId(identity.userId)) throw makeError('ADAPTER_INVALID_RESULT', 'The adapter returned an invalid account identity.');
            return {status: 'success', result: Object.freeze({...identity})};
        } catch (error) {
            const normalized = safeError(error, 'TELEGRAM_GET_ME_FAILED');
            return {
                status: normalized.code === 'TELEGRAM_NOT_READY' || normalized.code === 'TELEGRAM_CONFIGURATION_MISSING' ? 'unavailable' : 'failed',
                error: normalized,
            };
        }
    };

    /**
     * @param {object} input
     * @returns {Promise<object>}
     */
    const send = async function(input) {
        try {
            const outcome = /** @type {{status?: unknown, result?: object, error?: unknown}} */ (await adapter.sendMessage(input));
            if (!outcome || typeof outcome !== 'object') {
                return {status: 'failed', error: {code: 'ADAPTER_INVALID_RESULT', message: 'The adapter returned no send outcome.'}};
            }
            if (outcome.status === 'success') {
                const result = outcome.result;
                if (!result || !stableId(result.chatId) || !stableId(result.messageId) || !stableId(result.senderUserId) || typeof result.text !== 'string') {
                    return {status: 'failed', error: {code: 'ADAPTER_INVALID_RESULT', message: 'The adapter returned an invalid successful send outcome.'}};
                }
                return {status: 'success', result: Object.freeze({...result})};
            }
            if (outcome.status === 'uncertain') return {status: 'uncertain', error: safeError(outcome.error, 'TELEGRAM_SEND_UNCERTAIN')};
            if (outcome.status === 'failed') return {status: 'failed', error: safeError(outcome.error, 'TELEGRAM_SEND_FAILED')};
            if (outcome.status === 'unavailable') return {status: 'unavailable', error: safeError(outcome.error, 'TELEGRAM_NOT_READY')};
            return {status: 'failed', error: {code: 'ADAPTER_INVALID_RESULT', message: 'The adapter returned an unknown send status.'}};
        } catch (error) {
            const normalized = safeError(error, 'TELEGRAM_SEND_FAILED');
            return {
                status: normalized.code === 'TELEGRAM_NOT_READY' || normalized.code === 'TELEGRAM_CONFIGURATION_MISSING' ? 'unavailable' : 'failed',
                error: normalized,
            };
        }
    };

    return Object.freeze({getMe, send});
}

export const __deps__ = Object.freeze({
    default: Object.freeze({adapter: 'Alarisa_Dcr_Tool_Telegram_Adapter_Tdlib$'}),
});
