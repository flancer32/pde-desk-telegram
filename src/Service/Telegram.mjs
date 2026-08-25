// @ts-check

/**
 * @namespace Pde_Desk_Telegram_Service_Telegram
 * @description Telegram capability normalization over Resource Connection-specific adapters.
 */

const ACCOUNT_OPERATION = 'telegram.account.getMe';
const CONTACTS_OPERATION = 'telegram.contact.list';
const SEND_OPERATION = 'telegram.message.send';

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
 * @returns {Pde_Desk_Telegram_ErrorData}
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
 * @param {string} code
 * @returns {boolean}
 */
function configurationFailure(code) {
    return code.startsWith('TELEGRAM_RESOURCE_CONNECTION_') || code === 'TELEGRAM_CAPABILITY_UNSUPPORTED'
        || code === 'TELEGRAM_NOT_READY' || code === 'TELEGRAM_CONFIGURATION_MISSING';
}

/**
 * @param {object} adapter
 * @param {string} operation
 * @param {object} input
 * @returns {Promise<object>}
 */
async function executeWithAdapter(adapter, operation, input) {
    if (operation === ACCOUNT_OPERATION) {
        const identity = /** @type {{userId?: unknown}} */ (await adapter.getMe());
        if (!identity || !stableId(identity.userId)) throw makeError('ADAPTER_INVALID_RESULT', 'The adapter returned an invalid account identity.');
        return {status: 'success', result: Object.freeze({...identity})};
    }
    if (operation === CONTACTS_OPERATION) {
        const contacts = /** @type {{totalCount?: unknown, contacts?: unknown}} */ (await adapter.getContacts());
        if (!contacts || !Array.isArray(contacts.contacts) || !contacts.contacts.every((item) => item && typeof item === 'object' && stableId(item.userId))) {
            return {status: 'failed', error: {code: 'ADAPTER_INVALID_RESULT', message: 'The adapter returned an invalid contacts result.'}};
        }
        return {status: 'success', result: Object.freeze({
            totalCount: typeof contacts.totalCount === 'number' ? contacts.totalCount : contacts.contacts.length,
            contacts: Object.freeze(contacts.contacts.map((item) => Object.freeze({...item}))),
        })};
    }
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
}

/**
 * @param {object} deps
 * @param {Pde_Desk_Telegram_Service_ResourceConnectionRouter=} deps.router
 * @param {Pde_Desk_Telegram_Adapter_Any} deps.adapter
 * @returns {Pde_Desk_Telegram_Service_Telegram}
 */
export default function TelegramService({router, adapter}) {
    /**
     * @param {string} operation
     * @param {object} input
     * @param {Pde_Sdk_Desk_Invocation} invocation
     * @returns {Promise<object>}
     */
    const execute = async function(operation, input, invocation) {
        try {
            if (!router) throw makeError('TELEGRAM_RESOURCE_CONNECTION_NOT_CONFIGURED', 'The Telegram Resource Connection router is not configured.');
            const selected = router.resolve(invocation?.resourceConnection, operation);
            return await executeWithAdapter(selected, operation, input);
        } catch (error) {
            const normalized = safeError(error, operation === ACCOUNT_OPERATION ? 'TELEGRAM_GET_ME_FAILED' : operation === CONTACTS_OPERATION ? 'TELEGRAM_GET_CONTACTS_FAILED' : 'TELEGRAM_SEND_FAILED');
            return {
                status: configurationFailure(normalized.code) ? 'unavailable' : 'failed',
                error: normalized,
            };
        }
    };

    // Transitional local harness path. It has no Resource Connection and is not the PDE-facing contract.
    /**
     * @param {string} operation
     * @param {object} input
     * @returns {Promise<object>}
     */
    const executeLegacy = async function(operation, input) {
        try {
            return await executeWithAdapter(adapter, operation, input);
        } catch (error) {
            const normalized = safeError(error, operation === ACCOUNT_OPERATION ? 'TELEGRAM_GET_ME_FAILED' : operation === CONTACTS_OPERATION ? 'TELEGRAM_GET_CONTACTS_FAILED' : 'TELEGRAM_SEND_FAILED');
            return {
                status: configurationFailure(normalized.code) ? 'unavailable' : 'failed',
                error: normalized,
            };
        }
    };

    /**
     * @param {Pde_Sdk_Desk_Invocation=} invocation
     * @returns {Promise<object>}
     */
    const getMe = function(invocation) {
        return invocation ? execute(ACCOUNT_OPERATION, {}, invocation) : executeLegacy(ACCOUNT_OPERATION, {});
    };

    /**
     * @param {object} input
     * @param {Pde_Sdk_Desk_Invocation=} invocation
     * @returns {Promise<object>}
     */
    const send = function(input, invocation) {
        return invocation ? execute(SEND_OPERATION, input, invocation) : executeLegacy(SEND_OPERATION, input);
    };

    return Object.freeze({execute, executeLegacy, getMe, send});
}

export const __deps__ = Object.freeze({
    default: Object.freeze({
        router: 'Pde_Desk_Telegram_Service_ResourceConnectionRouter$',
        adapter: 'Pde_Desk_Telegram_Adapter_Tdlib$',
    }),
});
