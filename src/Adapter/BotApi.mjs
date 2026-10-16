// @ts-check

/**
 * @namespace Pde_Desk_Telegram_Adapter_BotApi
 * @description Minimal Telegram Bot API adapter for identity-specific execution.
 */

/**
 * @param {string} token
 * @param {string} fallback
 * @returns {Pde_Desk_Telegram_ErrorData}
 */
function errorData(token, fallback) {
    return {code: fallback, message: token ? fallback.replaceAll(token, '[REDACTED]') : fallback};
}

/**
 * @param {unknown} value
 * @returns {string|undefined}
 */
function idString(value) {
    if (typeof value === 'string' && /^-?\d+$/.test(value)) return value;
    if (typeof value === 'number' && Number.isSafeInteger(value)) return String(value);
    return undefined;
}

/**
 * @param {unknown} error
 * @param {string} token
 * @param {string} fallback
 * @returns {Pde_Desk_Telegram_ErrorData}
 */
function safeError(error, token, fallback) {
    const message = error && typeof error === 'object' && typeof /** @type {{message?: unknown}} */ (error).message === 'string'
        ? /** @type {{message: string}} */ (error).message
        : fallback;
    return errorData(token, message.includes(token) ? fallback : message);
}

/**
 * @param {unknown} value
 * @returns {value is Record<string, unknown>}
 */
function record(value) {
    return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

/**
 * @param {Pde_Desk_Telegram_Message_Entity} entity
 * @param {string} text
 * @returns {object}
 */
function botApiEntity(entity, text) {
    const type = {
        bold: 'bold',
        italic: 'italic',
        underline: 'underline',
        strikethrough: 'strikethrough',
        spoiler: 'spoiler',
        blockQuote: 'blockquote',
        expandableBlockQuote: 'expandable_blockquote',
        code: 'code',
        pre: 'pre',
        preCode: 'pre',
        textUrl: 'text_link',
        mentionName: 'text_mention',
        customEmoji: 'custom_emoji',
    }[entity.type];
    const result = {type, offset: entity.offset, length: entity.length};
    if (entity.type === 'textUrl') result.url = entity.url;
    if (entity.type === 'preCode' && entity.language !== undefined) result.language = entity.language;
    if (entity.type === 'mentionName') result.user = {id: Number(entity.userId), is_bot: false, first_name: text.slice(entity.offset, entity.offset + entity.length)};
    if (entity.type === 'customEmoji') result.custom_emoji_id = entity.customEmojiId;
    return result;
}

/**
 * @param {object} deps
 * @param {string} deps.token
 * @param {typeof fetch=} deps.fetch
 * @returns {Pde_Desk_Telegram_Adapter_BotApi}
 */
export default function BotApiAdapter({token, fetch}) {
    const fetchImpl = fetch ?? globalThis.fetch;
    /**
     * @param {string} method
     * @param {object} payload
     * @param {boolean} uncertain
     * @returns {Promise<object>}
     */
    const request = async function(method, payload, uncertain) {
        if (typeof token !== 'string' || token.length === 0) {
            return {status: 'failed', error: errorData(token ?? '', 'TELEGRAM_BOT_CREDENTIAL_MISSING')};
        }
        if (typeof fetchImpl !== 'function') {
            return {status: 'failed', error: errorData(token, 'TELEGRAM_BOT_FETCH_UNAVAILABLE')};
        }
        let response;
        try {
            response = await fetchImpl(`https://api.telegram.org/bot${token}/${method}`, {
                method: 'POST',
                headers: {'content-type': 'application/json'},
                body: JSON.stringify(payload),
            });
        } catch (error) {
            return {
                status: uncertain ? 'uncertain' : 'failed',
                error: safeError(error, token, uncertain ? 'TELEGRAM_BOT_NETWORK_UNCERTAIN' : 'TELEGRAM_BOT_NETWORK_FAILED'),
            };
        }
        let body;
        try {
            body = await response.json();
        } catch (error) {
            return {status: 'failed', error: safeError(error, token, 'TELEGRAM_BOT_INVALID_RESPONSE')};
        }
        if (!response.ok) {
            return {status: 'failed', error: errorData(token, `TELEGRAM_BOT_HTTP_${Number.isInteger(response.status) ? response.status : 'ERROR'}`)};
        }
        if (!record(body) || body.ok !== true) {
            const errorCode = record(body) && Number.isInteger(body.error_code) ? String(body.error_code) : 'ERROR';
            return {status: 'failed', error: errorData(token, `TELEGRAM_BOT_API_${errorCode}`)};
        }
        if (!('result' in body)) return {status: 'failed', error: errorData(token, 'TELEGRAM_BOT_INVALID_RESPONSE')};
        return {status: 'success', result: body.result};
    };

    /** @returns {Promise<Pde_Desk_Telegram_Identity>} */
    const getMe = async function() {
        const outcome = await request('getMe', {}, false);
        if (outcome.status !== 'success') {
            const error = outcome.error ?? errorData(token ?? '', 'TELEGRAM_BOT_GET_ME_FAILED');
            throw Object.assign(new Error(error.message), {code: error.code});
        }
        if (!record(outcome.result) || outcome.result.is_bot !== true) {
            throw Object.assign(new Error('Telegram Bot API returned a non-bot identity.'), {code: 'TELEGRAM_BOT_INVALID_IDENTITY'});
        }
        const userId = idString(outcome.result.id);
        if (!userId) throw Object.assign(new Error('Telegram Bot API returned an identity without a stable identifier.'), {code: 'TELEGRAM_BOT_INVALID_IDENTITY'});
        const result = {userId, isBot: true};
        if (typeof outcome.result.username === 'string') result.username = outcome.result.username;
        if (typeof outcome.result.first_name === 'string') result.firstName = outcome.result.first_name;
        if (typeof outcome.result.last_name === 'string') result.lastName = outcome.result.last_name;
        return Object.freeze(result);
    };

    /**
     * @param {Pde_Desk_Telegram_Message_Input} input
     * @returns {Promise<object>}
     */
    const sendMessage = async function(input) {
        const chatId = idString(input?.chatId);
        const text = input?.text;
        if (!chatId || typeof text !== 'string' || text.trim().length === 0
            || (input.disableLinkPreview !== undefined && typeof input.disableLinkPreview !== 'boolean')) {
            return {status: 'failed', error: errorData(token ?? '', 'INVALID_INPUT')};
        }
        const payload = {chat_id: chatId, text};
        if (input.disableLinkPreview === true) payload.link_preview_options = {is_disabled: true};
        if (input.parseMode !== undefined) payload.parse_mode = input.parseMode;
        if (Array.isArray(input.entities)) payload.entities = input.entities.map((entity) => botApiEntity(entity, text));
        const outcome = await request('sendMessage', payload, true);
        if (outcome.status !== 'success') return outcome;
        if (!record(outcome.result)) return {status: 'failed', error: errorData(token ?? '', 'TELEGRAM_BOT_INVALID_SEND_RESPONSE')};
        const messageId = idString(outcome.result.message_id);
        const responseChatId = idString(record(outcome.result.chat) ? outcome.result.chat.id : undefined);
        // Channel messages may identify the sender through sender_chat instead of from.
        const senderUserId = idString(record(outcome.result.from) ? outcome.result.from.id : undefined)
            ?? idString(record(outcome.result.sender_chat) ? outcome.result.sender_chat.id : undefined);
        if (!messageId || responseChatId !== chatId || !senderUserId || typeof outcome.result.text !== 'string') {
            return {status: 'failed', error: errorData(token ?? '', 'TELEGRAM_BOT_INVALID_SEND_RESPONSE')};
        }
        return {
            status: 'success',
            result: Object.freeze({chatId: responseChatId, messageId, senderUserId, text: outcome.result.text}),
        };
    };

    return Object.freeze({getMe, sendMessage});
}
