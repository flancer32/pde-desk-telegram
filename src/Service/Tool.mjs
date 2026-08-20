// @ts-check

/**
 * @namespace Alarisa_Dcr_Tool_Telegram_Service_Tool
 * @description Shared DCR operation descriptors and transitional local dispatch.
 */

const ACCOUNT_OPERATION = 'telegram.account.getMe';
const SEND_OPERATION = 'telegram.message.send';

const ACCOUNT_INPUT_SCHEMA = Object.freeze({type: 'object', additionalProperties: false, properties: Object.freeze({})});
const SEND_INPUT_SCHEMA = Object.freeze({
    type: 'object',
    additionalProperties: false,
    required: Object.freeze(['chatId', 'text']),
    properties: Object.freeze({
        chatId: Object.freeze({type: 'string', description: 'Stable integer Telegram chat identifier.'}),
        text: Object.freeze({type: 'string', description: 'Non-empty plain text.'}),
    }),
});
const ACCOUNT_OUTPUT_SCHEMA = Object.freeze({
    type: 'object',
    properties: Object.freeze({
        userId: Object.freeze({type: 'string'}),
        username: Object.freeze({type: 'string'}),
        firstName: Object.freeze({type: 'string'}),
        lastName: Object.freeze({type: 'string'}),
        isBot: Object.freeze({type: 'boolean'}),
    }),
});
const SEND_OUTPUT_SCHEMA = Object.freeze({
    type: 'object',
    properties: Object.freeze({
        chatId: Object.freeze({type: 'string'}),
        messageId: Object.freeze({type: 'string'}),
        senderUserId: Object.freeze({type: 'string'}),
        text: Object.freeze({type: 'string'}),
    }),
});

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
 * @param {string} operationId
 * @param {unknown} input
 * @returns {Record<string, unknown>}
 */
function validateInput(operationId, input) {
    if (operationId === ACCOUNT_OPERATION) {
        if (input !== undefined && (!plainObject(input) || Object.keys(input).length > 0)) throw makeError('INVALID_INPUT', 'telegram.account.getMe does not accept input.');
        return {};
    }
    if (!plainObject(input)) throw makeError('INVALID_INPUT', 'telegram.message.send input must be an object.');
    const record = /** @type {{chatId?: unknown, text?: unknown}} */ (input);
    const normalizedChatId = chatId(record.chatId);
    if (!normalizedChatId) throw makeError('INVALID_INPUT', 'chatId must be a stable integer identifier.');
    if (typeof record.text !== 'string' || record.text.trim().length === 0) throw makeError('INVALID_INPUT', 'text must be non-empty plain text.');
    if (Object.keys(input).some((key) => key !== 'chatId' && key !== 'text')) throw makeError('INVALID_INPUT', 'telegram.message.send input contains an unknown field.');
    return {chatId: normalizedChatId, text: record.text};
}

/**
 * @param {string} operationId
 * @param {Alarisa_Dcr_Contract_Operation_Schema} schema
 * @param {Alarisa_Dcr_Contract_Operation_Schema} outputSchema
 * @param {string} title
 * @param {string} description
 * @param {Alarisa_Dcr_Tool_Telegram_Service_Telegram} telegram
 * @returns {Alarisa_Dcr_Contract_Operation_Descriptor}
 */
function descriptor(operationId, schema, outputSchema, title, description, telegram) {
    /**
     * @param {Record<string, unknown>} input
     * @param {Alarisa_Dcr_Contract_Tool_Invocation} invocation
     * @returns {Promise<object>}
     */
    const handler = async function(input, invocation) {
        return Object.freeze({operation: operationId, ...await telegram.execute(operationId, validateInput(operationId, input), invocation)});
    };
    return Object.freeze({
        operationId,
        // Transitional alias retained for old local harnesses; operationId is canonical.
        id: operationId,
        title,
        description,
        inputSchema: schema,
        outputSchema,
        annotations: Object.freeze({identityAware: true}),
        handler,
    });
}

/**
 * @param {object} deps
 * @param {Alarisa_Dcr_Tool_Telegram_Service_Telegram} deps.telegram
 * @returns {Alarisa_Dcr_Tool_Telegram_Service_Tool}
 */
export default function ToolService({telegram}) {
    const descriptors = Object.freeze([
        descriptor(ACCOUNT_OPERATION, ACCOUNT_INPUT_SCHEMA, ACCOUNT_OUTPUT_SCHEMA, 'Get Telegram account identity', 'Get the identity represented by the selected Telegram External Identity.', telegram),
        descriptor(SEND_OPERATION, SEND_INPUT_SCHEMA, SEND_OUTPUT_SCHEMA, 'Send a Telegram text message', 'Send plain text through the selected Telegram External Identity.', telegram),
    ]);
    const byId = new Map(descriptors.map((item) => [item.operationId, item]));

    /** @returns {ReadonlyArray<Alarisa_Dcr_Contract_Operation_Descriptor>} */
    const operations = function() {
        return descriptors;
    };

    /**
     * @param {string} operationId
     * @param {Record<string, unknown>} input
     * @param {Alarisa_Dcr_Contract_Tool_Invocation} invocation
     * @returns {Promise<Alarisa_Dcr_Tool_Telegram_ToolOutcome>}
     */
    const invoke = async function(operationId, input, invocation) {
        if (typeof operationId !== 'string') throw makeError('UNKNOWN_OPERATION', 'Operation identifier must be a string.');
        const item = byId.get(operationId);
        if (!item) throw makeError('UNKNOWN_OPERATION', `Unknown Tool operation: ${operationId}.`);
        if (!invocation || typeof invocation !== 'object') throw makeError('INVALID_INVOCATION', 'Tool Invocation is required.');
        return /** @type {Promise<Alarisa_Dcr_Tool_Telegram_ToolOutcome>} */ (item.handler(validateInput(operationId, input), invocation));
    };

    // Explicit compatibility facade for the pre-shared-contract local harness.
    /**
     * @param {string} operationId
     * @param {object=} input
     * @param {Alarisa_Dcr_Contract_Tool_Invocation=} invocation
     * @returns {Promise<Alarisa_Dcr_Tool_Telegram_ToolOutcome>}
     */
    const execute = async function(operationId, input, invocation) {
        if (invocation !== undefined) return invoke(operationId, input, invocation);
        if (typeof operationId !== 'string') throw makeError('UNKNOWN_OPERATION', 'Operation identifier must be a string.');
        if (!byId.has(operationId)) throw makeError('UNKNOWN_OPERATION', `Unknown Tool operation: ${operationId}.`);
        const normalized = validateInput(operationId, input);
        const legacyTelegram = /** @type {{executeLegacy?: (operation: string, value: object) => Promise<object>, getMe?: () => Promise<object>, send?: (value: object) => Promise<object>}} */ (telegram);
        const result = legacyTelegram.executeLegacy
            ? await legacyTelegram.executeLegacy(operationId, normalized)
            : operationId === ACCOUNT_OPERATION
                ? await legacyTelegram.getMe()
                : await legacyTelegram.send(normalized);
        return Object.freeze({operation: operationId, ...result});
    };

    return Object.freeze({operations, descriptors: operations, invoke, execute});
}

export const __deps__ = Object.freeze({
    default: Object.freeze({telegram: 'Alarisa_Dcr_Tool_Telegram_Service_Telegram$'}),
});
