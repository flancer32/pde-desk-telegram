// @ts-check

/**
 * @namespace Pde_Desk_Telegram_Service_Desk
 * @description Shared PDE operation descriptors and transitional local dispatch.
 */

const ACCOUNT_OPERATION = 'telegram.account.getMe';
const CONTACTS_OPERATION = 'telegram.contact.list';
const SEND_OPERATION = 'telegram.message.send';

const ACCOUNT_INPUT_SCHEMA = Object.freeze({type: 'object', additionalProperties: false, properties: Object.freeze({})});
const CONTACTS_INPUT_SCHEMA = ACCOUNT_INPUT_SCHEMA;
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
    additionalProperties: false,
    required: Object.freeze(['userId']),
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
    additionalProperties: false,
    required: Object.freeze(['chatId', 'messageId', 'senderUserId', 'text']),
    properties: Object.freeze({
        chatId: Object.freeze({type: 'string'}),
        messageId: Object.freeze({type: 'string'}),
        senderUserId: Object.freeze({type: 'string'}),
        text: Object.freeze({type: 'string'}),
    }),
});
const CONTACT_PROFILE_SCHEMA = Object.freeze({
    type: 'object',
    additionalProperties: false,
    required: Object.freeze(['userId']),
    properties: Object.freeze({
        userId: Object.freeze({type: 'string'}),
        username: Object.freeze({type: 'string'}),
        firstName: Object.freeze({type: 'string'}),
        lastName: Object.freeze({type: 'string'}),
    }),
});
const CONTACTS_OUTPUT_SCHEMA = Object.freeze({
    type: 'object',
    additionalProperties: false,
    required: Object.freeze(['totalCount', 'contacts']),
    properties: Object.freeze({
        totalCount: Object.freeze({type: 'number'}),
        contacts: Object.freeze({type: 'array', items: CONTACT_PROFILE_SCHEMA}),
    }),
});
const ERROR_OUTPUT_SCHEMA = Object.freeze({
    type: 'object',
    additionalProperties: false,
    required: Object.freeze(['code', 'message']),
    properties: Object.freeze({
        code: Object.freeze({type: 'string'}),
        message: Object.freeze({type: 'string'}),
    }),
});

/**
 * The canonical Desk handler returns an outcome envelope. Keep the descriptor
 * schema aligned so Runtime validates and MCP projects the actual result.
 *
 * @param {Pde_Sdk_Operation_Schema} resultSchema
 * @returns {Pde_Sdk_Operation_Schema}
 */
function outcomeSchema(resultSchema) {
    return Object.freeze({
        type: 'object',
        additionalProperties: false,
        required: Object.freeze(['operation', 'status']),
        properties: Object.freeze({
            operation: Object.freeze({type: 'string'}),
            status: Object.freeze({type: 'string'}),
            result: resultSchema,
            error: ERROR_OUTPUT_SCHEMA,
        }),
    });
}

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
    if (operationId === ACCOUNT_OPERATION || operationId === CONTACTS_OPERATION) {
        if (input !== undefined && (!plainObject(input) || Object.keys(input).length > 0)) throw makeError('INVALID_INPUT', `${operationId} does not accept input.`);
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
 * @param {Pde_Sdk_Operation_Schema} schema
 * @param {Pde_Sdk_Operation_Schema} outputSchema
 * @param {string} title
 * @param {string} description
 * @param {Pde_Desk_Telegram_Service_Telegram} telegram
 * @returns {Pde_Sdk_Operation_Descriptor}
 */
function descriptor(operationId, schema, outputSchema, title, description, telegram) {
    const authorization = Object.freeze({
        capabilityId: operationId,
        resource: (input) => {
            if (operationId === ACCOUNT_OPERATION) return 'telegram:account';
            if (operationId === CONTACTS_OPERATION) return 'telegram:contacts';
            const stableChatId = chatId(input.chatId);
            return stableChatId ? `telegram:chat:${stableChatId}` : 'telegram:invalid-chat';
        },
    });
    /**
     * @param {Record<string, unknown>} input
     * @param {Pde_Sdk_Desk_Invocation} invocation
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
        outputSchema: outcomeSchema(outputSchema),
        annotations: Object.freeze({resourceConnectionAware: true}),
        // This metadata identifies the bounded Owner Resource. Runtime owns
        // the actual decision and only passes a safe authorization result to
        // the handler after its current Delegation check succeeds.
        authorization,
        handler,
    });
}

/**
 * @param {object} deps
 * @param {Pde_Desk_Telegram_Service_Telegram} deps.telegram
 * @returns {Pde_Desk_Telegram_Service_Desk}
 */
export default function DeskService({telegram}) {
    const descriptors = Object.freeze([
        descriptor(ACCOUNT_OPERATION, ACCOUNT_INPUT_SCHEMA, ACCOUNT_OUTPUT_SCHEMA, 'Get Telegram account identity', 'Get the account identity through the selected Telegram Resource Connection.', telegram),
        descriptor(CONTACTS_OPERATION, CONTACTS_INPUT_SCHEMA, CONTACTS_OUTPUT_SCHEMA, 'List Telegram contacts', 'List the contacts of the selected Telegram user Resource Connection.', telegram),
        descriptor(SEND_OPERATION, SEND_INPUT_SCHEMA, SEND_OUTPUT_SCHEMA, 'Send a Telegram text message', 'Send plain text through the selected Telegram Resource Connection.', telegram),
    ]);
    const byId = new Map(descriptors.map((item) => [item.operationId, item]));

    /** @returns {ReadonlyArray<Pde_Sdk_Operation_Descriptor>} */
    const operations = function() {
        return descriptors;
    };

    /**
     * @param {string} operationId
     * @param {Record<string, unknown>} input
     * @param {Pde_Sdk_Desk_Invocation} invocation
     * @returns {Promise<Pde_Desk_Telegram_DeskOutcome>}
     */
    const invoke = async function(operationId, input, invocation) {
        if (typeof operationId !== 'string') throw makeError('UNKNOWN_OPERATION', 'Operation identifier must be a string.');
        const item = byId.get(operationId);
        if (!item) throw makeError('UNKNOWN_OPERATION', `Unknown Desk operation: ${operationId}.`);
        if (!invocation || typeof invocation !== 'object') throw makeError('INVALID_INVOCATION', 'Desk Invocation is required.');
        return /** @type {Promise<Pde_Desk_Telegram_DeskOutcome>} */ (item.handler(validateInput(operationId, input), invocation));
    };

    // Explicit compatibility facade for the pre-shared-contract local harness.
    /**
     * @param {string} operationId
     * @param {object=} input
     * @param {Pde_Sdk_Desk_Invocation=} invocation
     * @returns {Promise<Pde_Desk_Telegram_DeskOutcome>}
     */
    const execute = async function(operationId, input, invocation) {
        if (invocation !== undefined) return invoke(operationId, input, invocation);
        if (typeof operationId !== 'string') throw makeError('UNKNOWN_OPERATION', 'Operation identifier must be a string.');
        if (!byId.has(operationId)) throw makeError('UNKNOWN_OPERATION', `Unknown Desk operation: ${operationId}.`);
        const normalized = validateInput(operationId, input);
        const legacyTelegram = /** @type {{executeLegacy?: (operation: string, value: object) => Promise<object>, getMe?: () => Promise<object>, getContacts?: () => Promise<object>, send?: (value: object) => Promise<object>}} */ (telegram);
        const result = legacyTelegram.executeLegacy
            ? await legacyTelegram.executeLegacy(operationId, normalized)
            : operationId === ACCOUNT_OPERATION
                ? await legacyTelegram.getMe()
                : operationId === CONTACTS_OPERATION
                    ? await legacyTelegram.getContacts()
                : await legacyTelegram.send(normalized);
        return Object.freeze({operation: operationId, ...result});
    };

    return Object.freeze({operations, descriptors: operations, invoke, execute});
}

export const __deps__ = Object.freeze({
    default: Object.freeze({telegram: 'Pde_Desk_Telegram_Service_Telegram$'}),
});
