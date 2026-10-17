// @ts-check

/**
 * @namespace Pde_Desk_Telegram_Service_Telegram
 * @description Telegram capability normalization over Resource Connection-specific adapters.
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
const CHAT_TYPES = new Set(['private', 'basicGroup', 'supergroup', 'channel', 'secret']);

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
 * @param {unknown} value
 * @returns {boolean}
 */
function validChat(value) {
    const source = value && typeof value === 'object' ? /** @type {{chatId?: unknown, type?: unknown, title?: unknown}} */ (value) : undefined;
    return Boolean(source) && stableId(source.chatId) && typeof source.type === 'string' && CHAT_TYPES.has(source.type) && typeof source.title === 'string';
}

/**
 * @param {unknown} value
 * @returns {boolean}
 */
function validReplyTo(value) {
    const source = value && typeof value === 'object'
        ? /** @type {{chatId?: unknown, messageId?: unknown, quote?: unknown}} */ (value)
        : undefined;
    return Boolean(source)
        && (source.chatId === undefined || stableId(source.chatId))
        && (source.messageId === undefined || stableId(source.messageId))
        && (source.quote === undefined || typeof source.quote === 'string');
}

/**
 * The portable SDK schema cannot express discriminated unions or integer
 * bounds; enforce the complete normalized reaction contract here.
 *
 * @param {unknown} value
 * @returns {boolean}
 */
function validReaction(value) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
    const source = /** @type {{type?: unknown, count?: unknown, emoji?: unknown, customEmojiId?: unknown}} */ (value);
    if (!Number.isSafeInteger(source.count) || /** @type {number} */ (source.count) <= 0) return false;
    let keys;
    if (source.type === 'emoji') {
        if (typeof source.emoji !== 'string' || source.emoji.trim().length === 0) return false;
        keys = ['type', 'emoji', 'count'];
    } else if (source.type === 'customEmoji') {
        if (!stableId(source.customEmojiId) || /^-?0+$/.test(/** @type {string} */ (source.customEmojiId))) return false;
        keys = ['type', 'customEmojiId', 'count'];
    } else if (source.type === 'paid') {
        keys = ['type', 'count'];
    } else return false;
    return Object.keys(source).every((key) => keys.includes(key));
}

/**
 * @param {unknown} value
 * @param {string} chatId
 * @returns {boolean}
 */
function validHistoryMessage(value, chatId) {
    const source = value && typeof value === 'object'
        ? /** @type {{chatId?: unknown, messageId?: unknown, date?: unknown, contentType?: unknown, senderUserId?: unknown, senderChatId?: unknown, text?: unknown, replyTo?: unknown, reactions?: unknown}} */ (value)
        : undefined;
    if (!source || source.chatId !== chatId || !stableId(source.messageId)
        || !Number.isSafeInteger(source.date) || typeof source.contentType !== 'string') return false;
    return (source.senderUserId === undefined || stableId(source.senderUserId))
        && (source.senderChatId === undefined || stableId(source.senderChatId))
        && (source.text === undefined || typeof source.text === 'string')
        && (source.replyTo === undefined || validReplyTo(source.replyTo))
        && (source.reactions === undefined || (Array.isArray(source.reactions)
            && source.reactions.length > 0 && source.reactions.every(validReaction)));
}

/**
 * @param {unknown} value
 * @param {Pde_Desk_Telegram_Message_Reactions_Input} input
 * @returns {boolean}
 */
function validReactionCounts(value, input) {
    if (!value || typeof value !== 'object') return false;
    const source = /** @type {{chatId?: unknown, paidReactionsIncluded?: unknown, results?: unknown}} */ (value);
    if (source.chatId !== input.chatId || source.paidReactionsIncluded !== false
        || Object.keys(value).some(key => !['chatId', 'paidReactionsIncluded', 'results'].includes(key))
        || !Array.isArray(source.results) || source.results.length !== input.messageIds.length) return false;
    return source.results.every((item, index) => {
        if (!item || item.messageId !== input.messageIds[index]) return false;
        if (item.status === 'failed') return Object.keys(item).every(key => ['messageId', 'status', 'error'].includes(key))
            && item.error && typeof item.error.code === 'string' && typeof item.error.message === 'string'
            && Object.keys(item.error).every(key => key === 'code' || key === 'message');
        if (item.status !== 'success' || !Number.isSafeInteger(item.totalCount) || item.totalCount < 0
            || Object.keys(item).some(key => !['messageId', 'status', 'totalCount', 'reactions'].includes(key))) return false;
        if (!input.includeBreakdown) return !Object.hasOwn(item, 'reactions');
        if (!Array.isArray(item.reactions)) return false;
        const types = new Set();
        let total = 0;
        for (const reaction of item.reactions) {
            if (!validReaction(reaction) || reaction.type === 'paid') return false;
            const key = reaction.type === 'emoji' ? `emoji:${reaction.emoji}` : `customEmoji:${reaction.customEmojiId}`;
            if (types.has(key)) return false;
            types.add(key);
            total += reaction.count;
        }
        return Number.isSafeInteger(total) && total === item.totalCount;
    });
}

/**
 * @param {string} operation
 * @returns {string}
 */
function failureCode(operation) {
    if (operation === ACCOUNT_OPERATION) return 'TELEGRAM_GET_ME_FAILED';
    if (operation === CONTACTS_OPERATION) return 'TELEGRAM_GET_CONTACTS_FAILED';
    if (operation === CHAT_LIST_OPERATION) return 'TELEGRAM_LIST_CHATS_FAILED';
    if (operation === CHAT_GET_OPERATION) return 'TELEGRAM_GET_CHAT_FAILED';
    if (operation === CHAT_SEARCH_OPERATION) return 'TELEGRAM_SEARCH_CHATS_FAILED';
    if (operation === CHAT_HISTORY_OPERATION) return 'TELEGRAM_GET_CHAT_HISTORY_FAILED';
    if (operation === MESSAGE_GET_OPERATION) return 'TELEGRAM_GET_MESSAGE_FAILED';
    if (operation === MESSAGE_REACTIONS_OPERATION) return 'TELEGRAM_GET_MESSAGE_REACTIONS_FAILED';
    return 'TELEGRAM_SEND_FAILED';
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
    if (operation === CHAT_LIST_OPERATION || operation === CHAT_SEARCH_OPERATION) {
        const response = /** @type {{chats?: unknown}} */ (await (operation === CHAT_LIST_OPERATION ? adapter.listChats(input) : adapter.searchChats(input)));
        if (!response || !Array.isArray(response.chats) || !response.chats.every(validChat)) {
            return {status: 'failed', error: {code: 'ADAPTER_INVALID_RESULT', message: 'The adapter returned an invalid chats result.'}};
        }
        return {status: 'success', result: Object.freeze({chats: Object.freeze(response.chats.map((chat) => Object.freeze({...chat})))})};
    }
    if (operation === CHAT_GET_OPERATION) {
        const chat = await adapter.getChat(input);
        if (!validChat(chat)) return {status: 'failed', error: {code: 'ADAPTER_INVALID_RESULT', message: 'The adapter returned an invalid chat result.'}};
        return {status: 'success', result: Object.freeze({...chat})};
    }
    if (operation === CHAT_HISTORY_OPERATION) {
        const response = /** @type {{chatId?: unknown, messages?: unknown, nextBeforeMessageId?: unknown}} */ (await adapter.getChatHistory(input));
        if (!response || response.chatId !== input.chatId || !Array.isArray(response.messages)
            || !response.messages.every((message) => validHistoryMessage(message, input.chatId))
            || (response.nextBeforeMessageId !== undefined && !stableId(response.nextBeforeMessageId))) {
            return {status: 'failed', error: {code: 'ADAPTER_INVALID_RESULT', message: 'The adapter returned an invalid chat history result.'}};
        }
        const result = {chatId: input.chatId, messages: Object.freeze(response.messages.map((message) => Object.freeze({...message})))};
        if (response.nextBeforeMessageId !== undefined) result.nextBeforeMessageId = response.nextBeforeMessageId;
        return {status: 'success', result: Object.freeze(result)};
    }
    if (operation === MESSAGE_REACTIONS_OPERATION) {
        const request = /** @type {Pde_Desk_Telegram_Message_Reactions_Input} */ (input);
        if (typeof adapter.getMessageReactions !== 'function') throw makeError('TELEGRAM_CAPABILITY_UNSUPPORTED', 'Reaction refinement requires a TDLib user connection.');
        const response = await adapter.getMessageReactions(request);
        if (!validReactionCounts(response, request)) throw makeError('ADAPTER_INVALID_RESULT', 'The adapter returned invalid reaction counts.');
        return {status: 'success', result: Object.freeze({
            chatId: response.chatId, paidReactionsIncluded: false,
            results: Object.freeze(response.results.map(item => Object.freeze(item.status === 'success'
                ? {...item, ...(item.reactions ? {reactions: Object.freeze(item.reactions.map(reaction => Object.freeze({...reaction})))} : {})}
                : {...item, error: Object.freeze({...item.error})}))),
        })};
    }
    if (operation === MESSAGE_GET_OPERATION) {
        if (typeof adapter.getMessage !== 'function') {
            return {status: 'failed', error: {code: 'ADAPTER_INVALID_RESULT', message: 'The adapter does not support Telegram message lookup.'}};
        }
        const message = await adapter.getMessage(input);
        if (!validHistoryMessage(message, input.chatId)) {
            return {status: 'failed', error: {code: 'ADAPTER_INVALID_RESULT', message: 'The adapter returned an invalid Telegram message result.'}};
        }
        return {status: 'success', result: Object.freeze({...message})};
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
     * @param {object} [invocation]
     * @returns {Promise<object>}
     */
    const execute = async function(operation, input, invocation) {
        try {
            if (!router) throw makeError('TELEGRAM_RESOURCE_CONNECTION_NOT_CONFIGURED', 'The Telegram Resource Connection router is not configured.');
            // This selector is strictly internal to Telegram Desk. It is never
            // present in an SDK Operation request or Runtime authorization.
            const selected = router.resolve(invocation?.resourceConnection, operation);
            return await executeWithAdapter(selected, operation, input);
        } catch (error) {
            const normalized = safeError(error, failureCode(operation));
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
            const normalized = safeError(error, failureCode(operation));
            return {
                status: configurationFailure(normalized.code) ? 'unavailable' : 'failed',
                error: normalized,
            };
        }
    };

    /**
     * @param {object} [invocation]
     * @returns {Promise<object>}
     */
    const getMe = function(invocation) {
        return invocation ? execute(ACCOUNT_OPERATION, {}, invocation) : executeLegacy(ACCOUNT_OPERATION, {});
    };

    /**
     * @param {object} input
     * @param {object} [invocation]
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
