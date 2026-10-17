// @ts-check

/**
 * @namespace Pde_Desk_Telegram_Service_Desk
 * @description Shared PDE operation descriptors and transitional local dispatch.
 */

const ACCOUNT_OPERATION = 'telegram.account.getMe';
const CONTACTS_OPERATION = 'telegram.contact.list';
const CHAT_LIST_OPERATION = 'telegram.chat.list';
const CHAT_GET_OPERATION = 'telegram.chat.get';
const CHAT_SEARCH_OPERATION = 'telegram.chat.search';
const CHAT_HISTORY_OPERATION = 'telegram.chat.history';
const MESSAGE_GET_OPERATION = 'telegram.message.get';
const MESSAGE_REACTIONS_OPERATION = 'telegram.message.reactions';
const SEND_OPERATION = 'telegram.message.send';

const CAPABILITY_METADATA = Object.freeze({
    'telegram.account.read': Object.freeze({
        title: 'Read Telegram account information',
        description: 'Allows a Client to read identity information for the Telegram account configured in this Desk.',
    }),
    'telegram.contacts.read': Object.freeze({
        title: 'List Telegram contacts',
        description: 'Allows a Client to list contacts from the configured Telegram user account.',
    }),
    'telegram.chats.read': Object.freeze({
        title: 'Find and view Telegram chats',
        description: 'Allows a Client to list, search, and view known chats in the configured Telegram user account.',
    }),
    'telegram.history.read': Object.freeze({
        title: 'Read Telegram messages',
        description: 'Allows a Client to read message history and individual messages in known Telegram chats.',
    }),
    'telegram.reactions.read': Object.freeze({
        title: 'Refine Telegram reaction counts',
        description: 'Allows a Client to request server-backed non-paid reaction totals and optional aggregate breakdowns for selected messages.',
    }),
    'telegram.messages.send': Object.freeze({
        title: 'Send Telegram messages',
        description: 'Allows a Client to send messages to the chats selected by the Person.',
    }),
});

const ACCOUNT_INPUT_SCHEMA = Object.freeze({type: 'object', additionalProperties: false, properties: Object.freeze({})});
const CONTACTS_INPUT_SCHEMA = ACCOUNT_INPUT_SCHEMA;
const CHAT_LIST_INPUT_SCHEMA = Object.freeze({
    type: 'object',
    additionalProperties: false,
    properties: Object.freeze({limit: Object.freeze({type: 'number', description: 'Maximum number of chats to return (1-100; default 50).'})}),
});
const CHAT_GET_INPUT_SCHEMA = Object.freeze({
    type: 'object',
    additionalProperties: false,
    required: Object.freeze(['chatId']),
    properties: Object.freeze({chatId: Object.freeze({type: 'string', description: 'Stable integer Telegram chat identifier.'})}),
});
const CHAT_SEARCH_INPUT_SCHEMA = Object.freeze({
    type: 'object',
    additionalProperties: false,
    required: Object.freeze(['query']),
    properties: Object.freeze({
        query: Object.freeze({type: 'string', description: 'Non-empty display-name or title query over known chats.'}),
        limit: Object.freeze({type: 'number', description: 'Maximum number of chats to return (1-100; default 50).'}),
    }),
});
const CHAT_HISTORY_INPUT_SCHEMA = Object.freeze({
    type: 'object',
    additionalProperties: false,
    required: Object.freeze(['chatId']),
    properties: Object.freeze({
        chatId: Object.freeze({type: 'string', description: 'Stable integer Telegram chat identifier.'}),
        beforeMessageId: Object.freeze({type: 'string', description: 'Return messages older than this message identifier.'}),
        limit: Object.freeze({type: 'number', description: 'Number of messages to collect (1-100; default 50). Short TDLib batches are followed until this limit or an empty batch is reached.'}),
    }),
});
const MESSAGE_GET_INPUT_SCHEMA = Object.freeze({
    type: 'object',
    additionalProperties: false,
    required: Object.freeze(['chatId', 'messageId']),
    properties: Object.freeze({
        chatId: Object.freeze({type: 'string', description: 'Stable integer Telegram chat identifier.'}),
        messageId: Object.freeze({type: 'string', description: 'Stable integer Telegram message identifier.'}),
    }),
});
const SEND_INPUT_SCHEMA = Object.freeze({
    type: 'object',
    additionalProperties: false,
    required: Object.freeze(['chatId', 'text']),
    properties: Object.freeze({
        chatId: Object.freeze({type: 'string', description: 'Stable integer Telegram chat identifier.'}),
        text: Object.freeze({type: 'string', description: 'Non-empty message text; markup is parsed only when parseMode is provided.'}),
        disableLinkPreview: Object.freeze({type: 'boolean', description: 'Set true to suppress URL link previews. False or omitted preserves Telegram defaults; independent of parseMode and entities.'}),
        parseMode: Object.freeze({type: 'string', description: 'Optional Telegram text markup mode: Markdown, MarkdownV2, or HTML. Cannot be combined with entities.'}),
        entities: Object.freeze({
            type: 'array',
            description: 'Optional Telegram message entities with UTF-16 offset and length. For example, {type: "spoiler", offset: 13, length: 27} hides the selected range. Cannot be combined with parseMode.',
            items: Object.freeze({
                type: 'object',
                additionalProperties: false,
                required: Object.freeze(['type', 'offset', 'length']),
                properties: Object.freeze({
                    type: Object.freeze({type: 'string', description: 'Entity type: bold, italic, underline, strikethrough, spoiler, blockQuote, expandableBlockQuote, code, pre, preCode, textUrl, mentionName, or customEmoji.'}),
                    offset: Object.freeze({type: 'number', description: 'Non-negative integer start offset in UTF-16 code units.'}),
                    length: Object.freeze({type: 'number', description: 'Positive integer length in UTF-16 code units.'}),
                    url: Object.freeze({type: 'string', description: 'HTTP or tg:// destination for textUrl.'}),
                    language: Object.freeze({type: 'string', description: 'Optional language for preCode.'}),
                    userId: Object.freeze({type: 'string', description: 'Telegram user ID for mentionName.'}),
                    customEmojiId: Object.freeze({type: 'string', description: 'Telegram custom emoji ID for customEmoji.'}),
                }),
            }),
        }),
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
const CHAT_SCHEMA = Object.freeze({
    type: 'object',
    additionalProperties: false,
    required: Object.freeze(['chatId', 'type', 'title']),
    properties: Object.freeze({
        chatId: Object.freeze({type: 'string'}),
        type: Object.freeze({type: 'string'}),
        title: Object.freeze({type: 'string'}),
    }),
});
const CHATS_OUTPUT_SCHEMA = Object.freeze({
    type: 'object',
    additionalProperties: false,
    required: Object.freeze(['chats']),
    properties: Object.freeze({chats: Object.freeze({type: 'array', items: CHAT_SCHEMA})}),
});
const REPLY_TO_SCHEMA = Object.freeze({
    type: 'object',
    additionalProperties: false,
    properties: Object.freeze({
        chatId: Object.freeze({type: 'string', description: 'Stable integer identifier of the chat containing the replied message, when available.'}),
        messageId: Object.freeze({type: 'string', description: 'Stable integer identifier of the replied message, when available.'}),
        quote: Object.freeze({type: 'string', description: 'The exact text fragment quoted from the replied message, when available.'}),
    }),
});
const REACTION_SCHEMA = Object.freeze({
    type: 'object',
    additionalProperties: false,
    required: Object.freeze(['type', 'count']),
    description: 'Aggregate reaction: emoji requires emoji; customEmoji requires customEmojiId; paid has neither. No other fields. Kind-specific constraints are validated by the Desk.',
    properties: Object.freeze({
        type: Object.freeze({type: 'string', description: 'emoji, customEmoji, or paid.'}),
        emoji: Object.freeze({type: 'string', description: 'Non-empty Telegram emoji; present only for emoji reactions.'}),
        customEmojiId: Object.freeze({type: 'string', description: 'Lossless non-zero integer identifier; present only for customEmoji reactions.'}),
        count: Object.freeze({type: 'number', description: 'Positive safe integer aggregate count reported by Telegram.'}),
    }),
});
const HISTORY_MESSAGE_SCHEMA = Object.freeze({
    type: 'object',
    additionalProperties: false,
    required: Object.freeze(['chatId', 'messageId', 'date', 'contentType']),
    properties: Object.freeze({
        chatId: Object.freeze({type: 'string'}),
        messageId: Object.freeze({type: 'string'}),
        date: Object.freeze({type: 'number', description: 'Unix timestamp in seconds.'}),
        senderUserId: Object.freeze({type: 'string'}),
        senderChatId: Object.freeze({type: 'string'}),
        contentType: Object.freeze({type: 'string'}),
        text: Object.freeze({type: 'string'}),
        replyTo: REPLY_TO_SCHEMA,
        reactions: Object.freeze({type: 'array', items: REACTION_SCHEMA, description: 'Aggregate Telegram reactions. Omitted when none are reported; never contains reactor identities or Saved Messages tags.'}),
    }),
});
const HISTORY_OUTPUT_SCHEMA = Object.freeze({
    type: 'object',
    additionalProperties: false,
    required: Object.freeze(['chatId', 'messages']),
    properties: Object.freeze({
        chatId: Object.freeze({type: 'string'}),
        messages: Object.freeze({type: 'array', items: HISTORY_MESSAGE_SCHEMA}),
        nextBeforeMessageId: Object.freeze({type: 'string'}),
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
const MESSAGE_REACTIONS_INPUT_SCHEMA = Object.freeze({
    type: 'object', additionalProperties: false, required: Object.freeze(['chatId', 'messageIds']),
    properties: Object.freeze({
        chatId: Object.freeze({type: 'string', description: 'Stable integer Telegram chat identifier.'}),
        messageIds: Object.freeze({type: 'array', items: Object.freeze({type: 'string'}), description: '1-100 unique positive TDLib message IDs in one chat. Output order matches input.'}),
        includeBreakdown: Object.freeze({type: 'boolean', description: 'Default false: read only total_count with one list request per message. True: collect all list pages and aggregate emoji/custom emoji counts.'}),
    }),
});
const MESSAGE_REACTIONS_OUTPUT_SCHEMA = Object.freeze({
    type: 'object', additionalProperties: false, required: Object.freeze(['chatId', 'paidReactionsIncluded', 'results']),
    properties: Object.freeze({
        chatId: Object.freeze({type: 'string'}),
        paidReactionsIncluded: Object.freeze({type: 'boolean', description: 'Always false. TDLib list reads do not support paid reactions.'}),
        results: Object.freeze({type: 'array', items: Object.freeze({
            type: 'object', additionalProperties: false, required: Object.freeze(['messageId', 'status']),
            description: 'success includes totalCount and optional requested reactions; failed includes error only. A failure is unknown, never zero.',
            properties: Object.freeze({
                messageId: Object.freeze({type: 'string'}),
                status: Object.freeze({type: 'string', description: 'success or failed.'}),
                totalCount: Object.freeze({type: 'number', description: 'Non-negative safe integer count of non-paid reactions from the server list; present only on success.'}),
                reactions: Object.freeze({type: 'array', items: REACTION_SCHEMA, description: 'Present only on success when includeBreakdown is true. Emoji/customEmoji aggregates only; empty when totalCount is zero.'}),
                error: ERROR_OUTPUT_SCHEMA,
            }),
        })}),
    }),
});

/**
 * The canonical Desk handler returns an outcome envelope. Keep the descriptor
 * schema aligned so Runtime validates and MCP projects the actual result.
 *
 * @param {object} resultSchema
 * @returns {Pde_Sdk_Operation_Schema}
 */
function outcomeSchema(resultSchema) {
    return /** @type {Pde_Sdk_Operation_Schema} */ (Object.freeze({
        type: 'object',
        additionalProperties: false,
        required: Object.freeze(['operation', 'status']),
        properties: Object.freeze({
            operation: Object.freeze({type: 'string'}),
            status: Object.freeze({type: 'string'}),
            result: resultSchema,
            error: ERROR_OUTPUT_SCHEMA,
        }),
    }));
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
 * @param {unknown} value
 * @returns {number}
 */
function limit(value) {
    if (value === undefined) return 50;
    if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < 1 || value > 100) {
        throw makeError('INVALID_INPUT', 'limit must be an integer between 1 and 100.');
    }
    return value;
}

/** @param {string} text @param {number} offset @returns {boolean} */
function utf16Boundary(text, offset) {
    const before = text.charCodeAt(offset - 1);
    const after = text.charCodeAt(offset);
    return !(before >= 0xD800 && before <= 0xDBFF && after >= 0xDC00 && after <= 0xDFFF);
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
    if (operationId === CHAT_LIST_OPERATION) {
        if (input === undefined) return {limit: 50};
        if (!plainObject(input) || Object.keys(input).some((key) => key !== 'limit')) throw makeError('INVALID_INPUT', 'telegram.chat.list input contains an unknown field.');
        const record = /** @type {{limit?: unknown}} */ (input);
        return {limit: limit(record.limit)};
    }
    if (!plainObject(input)) throw makeError('INVALID_INPUT', `${operationId} input must be an object.`);
    const record = /** @type {{chatId?: unknown, messageId?: unknown, query?: unknown, beforeMessageId?: unknown, limit?: unknown, text?: unknown, parseMode?: unknown, entities?: unknown, disableLinkPreview?: unknown}} */ (input);
    if (operationId === CHAT_GET_OPERATION) {
        if (Object.keys(input).some((key) => key !== 'chatId')) throw makeError('INVALID_INPUT', 'telegram.chat.get input contains an unknown field.');
        const normalizedChatId = chatId(record.chatId);
        if (!normalizedChatId) throw makeError('INVALID_INPUT', 'chatId must be a stable integer identifier.');
        return {chatId: normalizedChatId};
    }
    if (operationId === CHAT_SEARCH_OPERATION) {
        if (Object.keys(input).some((key) => key !== 'query' && key !== 'limit')) throw makeError('INVALID_INPUT', 'telegram.chat.search input contains an unknown field.');
        if (typeof record.query !== 'string' || record.query.trim().length === 0) throw makeError('INVALID_INPUT', 'query must be a non-empty string.');
        return {query: record.query.trim(), limit: limit(record.limit)};
    }
    if (operationId === CHAT_HISTORY_OPERATION) {
        if (Object.keys(input).some((key) => key !== 'chatId' && key !== 'beforeMessageId' && key !== 'limit')) throw makeError('INVALID_INPUT', 'telegram.chat.history input contains an unknown field.');
        const normalizedChatId = chatId(record.chatId);
        const beforeMessageId = record.beforeMessageId === undefined ? undefined : chatId(record.beforeMessageId);
        if (!normalizedChatId || (record.beforeMessageId !== undefined && !beforeMessageId)) throw makeError('INVALID_INPUT', 'chatId and beforeMessageId must be stable integer identifiers.');
        const result = {chatId: normalizedChatId, limit: limit(record.limit)};
        if (beforeMessageId) result.beforeMessageId = beforeMessageId;
        return result;
    }
    if (operationId === MESSAGE_REACTIONS_OPERATION) {
        if (Object.keys(input).some(key => !['chatId', 'messageIds', 'includeBreakdown'].includes(key))) throw makeError('INVALID_INPUT', 'Reaction input contains an unknown field.');
        const request = /** @type {{chatId?: unknown, messageIds?: unknown, includeBreakdown?: unknown}} */ (input);
        const normalizedChatId = chatId(request.chatId);
        if (!normalizedChatId || !Array.isArray(request.messageIds) || request.messageIds.length < 1 || request.messageIds.length > 100
            || !request.messageIds.every(id => typeof id === 'string' && /^[1-9]\d*$/.test(id))
            || new Set(request.messageIds).size !== request.messageIds.length) throw makeError('INVALID_INPUT', 'Provide chatId and 1-100 unique positive string messageIds.');
        if (request.includeBreakdown !== undefined && typeof request.includeBreakdown !== 'boolean') throw makeError('INVALID_INPUT', 'includeBreakdown must be boolean.');
        return {chatId: normalizedChatId, messageIds: Object.freeze([...request.messageIds]), includeBreakdown: request.includeBreakdown ?? false};
    }
    if (operationId === MESSAGE_GET_OPERATION) {
        if (Object.keys(input).some((key) => key !== 'chatId' && key !== 'messageId')) throw makeError('INVALID_INPUT', 'telegram.message.get input contains an unknown field.');
        const normalizedChatId = chatId(record.chatId);
        const normalizedMessageId = chatId(record.messageId);
        if (!normalizedChatId || !normalizedMessageId) throw makeError('INVALID_INPUT', 'chatId and messageId must be stable integer identifiers.');
        return {chatId: normalizedChatId, messageId: normalizedMessageId};
    }
    const normalizedChatId = chatId(record.chatId);
    if (!normalizedChatId) throw makeError('INVALID_INPUT', 'chatId must be a stable integer identifier.');
    const messageText = record.text;
    if (typeof messageText !== 'string' || messageText.trim().length === 0) throw makeError('INVALID_INPUT', 'text must be a non-empty string.');
    if (Object.keys(input).some((key) => !['chatId', 'text', 'parseMode', 'entities', 'disableLinkPreview'].includes(key))) throw makeError('INVALID_INPUT', 'telegram.message.send input contains an unknown field.');
    const parseMode = record.parseMode;
    if (parseMode !== undefined && (typeof parseMode !== 'string' || !['Markdown', 'MarkdownV2', 'HTML'].includes(parseMode))) throw makeError('INVALID_INPUT', 'parseMode must be Markdown, MarkdownV2, or HTML.');
    if (record.parseMode !== undefined && record.entities !== undefined) throw makeError('INVALID_INPUT', 'parseMode and entities cannot be combined.');
    if (record.disableLinkPreview !== undefined && typeof record.disableLinkPreview !== 'boolean') throw makeError('INVALID_INPUT', 'disableLinkPreview must be a boolean.');
    const result = {chatId: normalizedChatId, text: messageText};
    if (record.disableLinkPreview !== undefined) result.disableLinkPreview = record.disableLinkPreview;
    if (parseMode !== undefined) result.parseMode = parseMode;
    if (record.entities !== undefined) {
        const types = new Set(['bold', 'italic', 'underline', 'strikethrough', 'spoiler', 'blockQuote', 'expandableBlockQuote', 'code', 'pre', 'preCode', 'textUrl', 'mentionName', 'customEmoji']);
        if (!Array.isArray(record.entities)) throw makeError('INVALID_INPUT', 'entities must be an array.');
        result.entities = record.entities.map((entity) => {
            if (!plainObject(entity)) throw makeError('INVALID_INPUT', 'Each entity must be an object.');
            const item = /** @type {{type?: unknown, offset?: unknown, length?: unknown, url?: unknown, language?: unknown, userId?: unknown, customEmojiId?: unknown}} */ (entity);
            if (Object.keys(entity).some((key) => !['type', 'offset', 'length', 'url', 'language', 'userId', 'customEmojiId'].includes(key))) throw makeError('INVALID_INPUT', 'A message entity contains an unknown field.');
            if (typeof item.type !== 'string' || !types.has(item.type)
                || !Number.isSafeInteger(item.offset) || !Number.isSafeInteger(item.length)
                || /** @type {number} */ (item.offset) < 0 || /** @type {number} */ (item.length) < 1
                || /** @type {number} */ (item.offset) + /** @type {number} */ (item.length) > messageText.length
                || !utf16Boundary(messageText, /** @type {number} */ (item.offset))
                || !utf16Boundary(messageText, /** @type {number} */ (item.offset) + /** @type {number} */ (item.length))) {
                throw makeError('INVALID_INPUT', 'Each entity must have a supported type and a valid UTF-16 text range.');
            }
            const allowed = item.type === 'textUrl' ? ['url']
                : item.type === 'preCode' ? ['language']
                    : item.type === 'mentionName' ? ['userId']
                        : item.type === 'customEmoji' ? ['customEmojiId'] : [];
            if (Object.keys(entity).some((key) => !['type', 'offset', 'length', ...allowed].includes(key))) throw makeError('INVALID_INPUT', `Entity type ${item.type} contains an unsupported field.`);
            if ((item.type === 'textUrl' && (typeof item.url !== 'string' || !/^https?:\/\//i.test(item.url) && !/^tg:\/\//i.test(item.url)))
                || (item.type === 'preCode' && item.language !== undefined && typeof item.language !== 'string')
                || (item.type === 'mentionName' && (typeof item.userId !== 'string' || !/^[1-9]\d*$/.test(item.userId) || !Number.isSafeInteger(Number(item.userId))))
                || (item.type === 'customEmoji' && (typeof item.customEmojiId !== 'string' || !/^\d+$/.test(item.customEmojiId)))) {
                throw makeError('INVALID_INPUT', `Entity type ${item.type} has invalid parameters.`);
            }
            return Object.freeze({...entity});
        });
    }
    return result;
}

/**
 * @param {string} operationId
 * @param {Pde_Sdk_Operation_Schema} schema
 * @param {object} outputSchema
 * @param {string} title
 * @param {string} description
 * @param {Pde_Desk_Telegram_Service_Telegram} telegram
 * @returns {Pde_Sdk_Operation_Descriptor}
 */
function descriptor(operationId, schema, outputSchema, title, description, telegram) {
    /**
     * @param {Record<string, unknown>} input
     * @returns {Promise<object>}
     */
    const handler = async function(input) {
        return Object.freeze({operation: operationId, ...await telegram.execute(operationId, validateInput(operationId, input))});
    };
    return Object.freeze({
        operationId,
        title,
        description,
        inputSchema: schema,
        outputSchema: outcomeSchema(outputSchema),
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
        descriptor(ACCOUNT_OPERATION, ACCOUNT_INPUT_SCHEMA, ACCOUNT_OUTPUT_SCHEMA, 'Get Telegram account identity', 'Get the account identity from this Desk\'s configured Telegram account.', telegram),
        descriptor(CONTACTS_OPERATION, CONTACTS_INPUT_SCHEMA, CONTACTS_OUTPUT_SCHEMA, 'List Telegram contacts', 'List contacts from this Desk\'s configured Telegram user account.', telegram),
        descriptor(SEND_OPERATION, SEND_INPUT_SCHEMA, SEND_OUTPUT_SCHEMA, 'Send a Telegram text message', 'Send text with optional Telegram formatting and link preview suppression through this Desk\'s configured Telegram account.', telegram),
        descriptor(CHAT_LIST_OPERATION, CHAT_LIST_INPUT_SCHEMA, CHATS_OUTPUT_SCHEMA, 'List Telegram chats', 'List known chats from this Desk\'s configured Telegram user account.', telegram),
        descriptor(CHAT_GET_OPERATION, CHAT_GET_INPUT_SCHEMA, CHAT_SCHEMA, 'Get Telegram chat', 'Get one known Telegram chat by its stable identifier.', telegram),
        descriptor(CHAT_SEARCH_OPERATION, CHAT_SEARCH_INPUT_SCHEMA, CHATS_OUTPUT_SCHEMA, 'Search Telegram chats', 'Search known Telegram chats by display name or title.', telegram),
        descriptor(CHAT_HISTORY_OPERATION, CHAT_HISTORY_INPUT_SCHEMA, HISTORY_OUTPUT_SCHEMA, 'Get Telegram chat history', 'Get normalized messages in reverse chronological order.', telegram),
        descriptor(MESSAGE_GET_OPERATION, MESSAGE_GET_INPUT_SCHEMA, HISTORY_MESSAGE_SCHEMA, 'Get Telegram message', 'Get one normalized Telegram message by chat and message identifier without downloading binary content.', telegram),
        descriptor(MESSAGE_REACTIONS_OPERATION, MESSAGE_REACTIONS_INPUT_SCHEMA, MESSAGE_REACTIONS_OUTPUT_SCHEMA, 'Refine Telegram reaction counts', 'Read server-backed non-paid reaction totals for selected messages. Optionally collect complete emoji/custom emoji breakdowns; per-message failures remain unknown.', telegram),
    ]);
    const byId = new Map(descriptors.map((item) => [item.operationId, item]));
    const capabilityByOperation = Object.freeze({
        [ACCOUNT_OPERATION]: 'telegram.account.read',
        [CONTACTS_OPERATION]: 'telegram.contacts.read',
        [CHAT_LIST_OPERATION]: 'telegram.chats.read',
        [CHAT_GET_OPERATION]: 'telegram.chats.read',
        [CHAT_SEARCH_OPERATION]: 'telegram.chats.read',
        [CHAT_HISTORY_OPERATION]: 'telegram.history.read',
        [MESSAGE_GET_OPERATION]: 'telegram.history.read',
        [MESSAGE_REACTIONS_OPERATION]: 'telegram.reactions.read',
        [SEND_OPERATION]: 'telegram.messages.send',
    });
    const capabilities = Object.freeze([
        ...new Set(Object.values(capabilityByOperation)),
    ].map((capabilityId) => {
        const metadata = CAPABILITY_METADATA[capabilityId];
        if (!metadata) throw new Error(`Capability metadata is missing for ${capabilityId}.`);
        return Object.freeze({
            capabilityId,
            title: metadata.title,
            description: metadata.description,
            permissionSchema: capabilityId === 'telegram.messages.send'
                ? Object.freeze({type: 'object', properties: Object.freeze({chatIds: Object.freeze({type: 'array', items: Object.freeze({type: 'string'})})}), additionalProperties: false})
                : Object.freeze({type: 'object', additionalProperties: false}),
            normalizePermission: (input) => {
                if (capabilityId !== 'telegram.messages.send') {
                    if (!plainObject(input) || Object.keys(input).length !== 0) throw makeError('INVALID_PERMISSION', 'Read permissions do not accept conditions.');
                    return Object.freeze({});
                }
                if (!plainObject(input)) throw makeError('INVALID_PERMISSION', 'Send permission must be an object.');
                const sendPermission = /** @type {{chatIds?: unknown, allChats?: unknown}} */ (input);
                if (sendPermission.allChats === true && Object.keys(input).length === 1) return Object.freeze({allChats: true});
                const ids = sendPermission.chatIds;
                if (!Array.isArray(ids) || ids.length === 0 || !ids.every((value) => chatId(value))) throw makeError('INVALID_PERMISSION', 'chatIds must contain one or more stable chat identifiers.');
                return Object.freeze({chatIds: Object.freeze([...new Set(ids.map((value) => chatId(value)))])});
            },
            operationIds: Object.freeze(Object.entries(capabilityByOperation).filter(([, candidate]) => candidate === capabilityId).map(([operationId]) => operationId)),
            authorizationRevision: 1,
            unrestrictedPermission: Object.freeze({
                description: capabilityId === 'telegram.messages.send' ? 'Send messages to every chat available to this Desk.' : 'Read the complete declared Telegram surface.',
                create: () => capabilityId === 'telegram.messages.send' ? Object.freeze({allChats: true}) : Object.freeze({}),
            }),
            describePermission: (permission) => {
                if (capabilityId !== 'telegram.messages.send') return Object.freeze({access: 'unrestricted', summary: 'All declared Telegram reads are allowed.'});
                const data = permission && typeof permission === 'object' ? /** @type {{allChats?: unknown, chatIds?: unknown}} */ (permission) : {};
                if (data.allChats === true) return Object.freeze({access: 'unrestricted', summary: 'Messages may be sent to all chats.'});
                const count = Array.isArray(data.chatIds) ? data.chatIds.length : 0;
                return Object.freeze({access: 'bounded', summary: `Messages may be sent to ${count} selected chat${count === 1 ? '' : 's'}.`});
            },
        });
    }));
    const publicDescriptors = descriptors;

    /** @param {Pde_Sdk_Authorization_Request} request @returns {Pde_Sdk_Authorization_Decision} */
    const authorize = (request) => {
        const capabilityId = capabilityByOperation[request.operationId];
        if (!capabilityId) return Object.freeze({allowed: false, reason: 'unknown-operation'});
        const layer = request.layer;
        const permission = layer?.permission;
        if (!permission || permission.capabilityId !== capabilityId) return Object.freeze({allowed: false, reason: 'missing-capability-delegation'});
        if (capabilityId !== 'telegram.messages.send') return Object.freeze({allowed: true, reason: 'read-capability-allowed'});
        const requestedChatId = plainObject(request.input) ? chatId(/** @type {{chatId?: unknown}} */ (request.input).chatId) : undefined;
        const permittedChatIds = permission.data && typeof permission.data === 'object'
            ? /** @type {{chatIds?: unknown}} */ (permission.data).chatIds
            : undefined;
        const unrestricted = permission.data && typeof permission.data === 'object'
            && /** @type {{allChats?: unknown}} */ (permission.data).allChats === true;
        if (!requestedChatId || (!unrestricted && (!Array.isArray(permittedChatIds) || !permittedChatIds.includes(requestedChatId)))) return Object.freeze({allowed: false, reason: 'chat-not-permitted'});
        return Object.freeze({allowed: true, reason: 'chat-permitted'});
    };
    const contribution = Object.freeze({deskId: 'telegram', title: 'Telegram', description: 'Read and send messages through the configured Telegram account.', capabilities, operations: publicDescriptors, authorize});

    /** @returns {ReadonlyArray<Pde_Sdk_Operation_Descriptor>} */
    const operations = function() {
        return descriptors;
    };

    /**
     * @param {string} operationId
     * @param {Record<string, unknown>} input
     * @returns {Promise<Pde_Desk_Telegram_DeskOutcome>}
     */
    const invoke = async function(operationId, input) {
        if (typeof operationId !== 'string') throw makeError('UNKNOWN_OPERATION', 'Operation identifier must be a string.');
        const item = byId.get(operationId);
        if (!item) throw makeError('UNKNOWN_OPERATION', `Unknown Desk operation: ${operationId}.`);
        return /** @type {Promise<Pde_Desk_Telegram_DeskOutcome>} */ (item.handler(validateInput(operationId, input)));
    };

    // Explicit compatibility facade for the pre-shared-contract local harness.
    /**
     * @param {string} operationId
     * @param {object=} input
     * @returns {Promise<Pde_Desk_Telegram_DeskOutcome>}
     */
    const execute = async function(operationId, input) {
        if (typeof operationId !== 'string') throw makeError('UNKNOWN_OPERATION', 'Operation identifier must be a string.');
        if (!byId.has(operationId)) throw makeError('UNKNOWN_OPERATION', `Unknown Desk operation: ${operationId}.`);
        const normalized = validateInput(operationId, input);
        const legacyTelegram = /** @type {{executeLegacy?: (operation: string, value: object) => Promise<object>, getMe?: () => Promise<object>, getContacts?: () => Promise<object>, listChats?: (value: object) => Promise<object>, getChat?: (value: object) => Promise<object>, searchChats?: (value: object) => Promise<object>, getChatHistory?: (value: object) => Promise<object>, getMessage?: (value: object) => Promise<object>, getMessageReactions?: (value: object) => Promise<object>, send?: (value: object) => Promise<object>}} */ (telegram);
        const result = legacyTelegram.executeLegacy
            ? await legacyTelegram.executeLegacy(operationId, normalized)
            : operationId === ACCOUNT_OPERATION
                ? await legacyTelegram.getMe()
                : operationId === CONTACTS_OPERATION
                    ? await legacyTelegram.getContacts()
                    : operationId === CHAT_LIST_OPERATION
                        ? await legacyTelegram.listChats(normalized)
                        : operationId === CHAT_GET_OPERATION
                            ? await legacyTelegram.getChat(normalized)
                            : operationId === CHAT_SEARCH_OPERATION
                                ? await legacyTelegram.searchChats(normalized)
                            : operationId === CHAT_HISTORY_OPERATION
                                ? await legacyTelegram.getChatHistory(normalized)
                                : operationId === MESSAGE_GET_OPERATION
                                    ? await legacyTelegram.getMessage(normalized)
                                    : operationId === MESSAGE_REACTIONS_OPERATION
                                        ? await legacyTelegram.getMessageReactions(normalized)
                                        : await legacyTelegram.send(normalized);
        return Object.freeze({operation: operationId, ...result});
    };

    return Object.freeze({operations, descriptors: operations, contribution: () => contribution, invoke, execute});
}

export const __deps__ = Object.freeze({
    default: Object.freeze({telegram: 'Pde_Desk_Telegram_Service_Telegram$'}),
});
