// @ts-check

/**
 * @namespace Alarisa_Dcr_Tool_Telegram_Service_Tool
 * @description Public operation declaration, validation, and dispatch service.
 */

const ACCOUNT_OPERATION = 'telegram.account.getMe';
const SEND_OPERATION = 'telegram.message.send';

const OPERATIONS = Object.freeze([
    Object.freeze({
        id: ACCOUNT_OPERATION,
        status: 'implemented',
        input: Object.freeze({type: 'object', additionalProperties: false, properties: Object.freeze({})}),
        result: Object.freeze({type: 'object', fields: Object.freeze(['userId', 'username', 'firstName', 'lastName'])}),
        outcomes: Object.freeze(['success', 'unavailable', 'failed']),
    }),
    Object.freeze({
        id: SEND_OPERATION,
        status: 'implemented',
        input: Object.freeze({
            type: 'object',
            additionalProperties: false,
            required: Object.freeze(['chatId', 'text']),
            properties: Object.freeze({chatId: 'string integer identifier', text: 'non-empty plain text'}),
        }),
        result: Object.freeze({type: 'object', fields: Object.freeze(['chatId', 'messageId', 'senderUserId', 'text'])}),
        outcomes: Object.freeze(['success', 'unavailable', 'failed', 'uncertain']),
    }),
]);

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
function plainObject(value) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
    const prototype = Object.getPrototypeOf(value);
    return prototype === Object.prototype || prototype === null;
}

/**
 * @param {unknown} value
 * @returns {string|undefined}
 */
function chatId(value) {
    if (typeof value === 'string' && /^-?\d+$/.test(value)) return value;
    if (typeof value === 'number' && Number.isSafeInteger(value)) return String(value);
    return undefined;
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
 * @param {string} operation
 * @param {object} outcome
 * @returns {object}
 */
function operationOutcome(operation, outcome) {
    return Object.freeze({operation, ...outcome});
}

/**
 * @param {object} deps
 * @param {Alarisa_Dcr_Tool_Telegram_Service_Telegram} deps.telegram
 * @returns {Alarisa_Dcr_Tool_Telegram_Service_Tool}
 */
export default function ToolService({telegram}) {
    /**
     * @returns {ReadonlyArray<Alarisa_Dcr_Tool_Telegram_OperationDescriptor>}
     */
    const operations = function() {
        return OPERATIONS;
    };

    /**
     * @param {string} message
     * @returns {never}
     */
    const invalid = function(message) {
        throw makeError('INVALID_INPUT', message);
    };

    /**
     * @param {string} operation
     * @param {object} input
     * @returns {Promise<object>}
     */
    const execute = async function(operation, input) {
        if (typeof operation !== 'string') throw makeError('UNKNOWN_OPERATION', 'Operation identifier must be a string.');
        if (operation === ACCOUNT_OPERATION) {
            if (input !== undefined && (!plainObject(input) || Object.keys(input).length > 0)) invalid('telegram.account.getMe does not accept input.');
            return operationOutcome(operation, await telegram.getMe());
        }
        if (operation === SEND_OPERATION) {
            if (!plainObject(input)) invalid('telegram.message.send input must be an object.');
            const record = /** @type {{chatId?: unknown, text?: unknown}} */ (input);
            const normalizedChatId = chatId(record.chatId);
            if (!normalizedChatId) invalid('chatId must be a stable integer identifier.');
            if (typeof record.text !== 'string' || record.text.trim().length === 0) invalid('text must be non-empty plain text.');
            if (Object.keys(input).some((key) => key !== 'chatId' && key !== 'text')) invalid('telegram.message.send input contains an unknown field.');
            return operationOutcome(operation, await telegram.send({chatId: normalizedChatId, text: record.text}));
        }
        throw makeError('UNKNOWN_OPERATION', `Unknown Tool operation: ${operation}.`);
    };

    return Object.freeze({operations, execute});
}

export const __deps__ = Object.freeze({
    default: Object.freeze({telegram: 'Alarisa_Dcr_Tool_Telegram_Service_Telegram$'}),
});
