// @ts-check

/**
 * @namespace Pde_Desk_Telegram_Adapter_Tdlib
 * @description TDLib client lifecycle, authorization, and message correlation adapter.
 */

const READY_STATE = 'authorizationStateReady';
const REACTION_PAGE_LIMIT = 100;
const REACTION_MAX_PAGES = 100;
const REACTION_READ_CONCURRENCY = 4;
const INTERACTIVE_STATES = new Set([
    'authorizationStateWaitPhoneNumber',
    'authorizationStateWaitCode',
    'authorizationStateWaitPassword',
    'authorizationStateWaitEmailAddress',
    'authorizationStateWaitEmailCode',
    'authorizationStateWaitOtherDeviceConfirmation',
    'authorizationStateWaitRegistration',
]);

const AUTHENTICATION_REQUEST_PREFIXES = [
    'checkAuthentication',
    'requestQrCodeAuthentication',
    'setAuthentication',
];

const SENSITIVE_FIELDS = new Set([
    'api_hash',
    'apiHash',
    'access_token',
    'accessToken',
    'auth_token',
    'authToken',
    'authorization_token',
    'authorizationToken',
    'code',
    'email',
    'email_address',
    'emailAddress',
    'link',
    'nonce',
    'password',
    'phone_number',
    'phoneNumber',
    'receipt',
    // TDLib reaction containers include reactor identities, unlike public aggregates.
    'reactions',
    'offset',
    'next_offset',
    'secret',
    'secret_token',
    'secretToken',
    'session_token',
    'sessionToken',
    'text',
    'token',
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
 * @param {string} value
 * @returns {string}
 */
function redactSensitiveText(value) {
    return value
        .replace(/tg:\/\/login\?[^\s'"`]+/g, '[REDACTED]')
        .replace(/(api[_-]?hash|phone[_-]?number|password|token|secret|code)=([^\s'"`,}]+)/gi, '$1=[REDACTED]');
}

/**
 * @param {unknown} value
 * @returns {string|undefined}
 */
function idString(value) {
    if (typeof value === 'bigint') return value.toString();
    if (typeof value === 'number') return Number.isSafeInteger(value) ? String(value) : undefined;
    if (typeof value === 'string' && /^-?\d+$/.test(value)) return value;
    return undefined;
}

/**
 * @param {unknown} error
 * @param {string} fallbackCode
 * @returns {Pde_Desk_Telegram_ErrorData}
 */
function safeError(error, fallbackCode) {
    if (error && typeof error === 'object') {
        const source = /** @type {{code?: unknown, message?: unknown}} */ (error);
        const code = typeof source.code === 'number' ? `${fallbackCode}_${source.code}` : fallbackCode;
        const message = typeof source.message === 'string' && source.message.length > 0
            ? redactSensitiveText(source.message)
            : fallbackCode;
        return {code, message};
    }
    return {code: fallbackCode, message: fallbackCode};
}

/**
 * @param {unknown} error
 * @param {string} fallbackCode
 * @returns {Pde_Desk_Telegram_SafeAuthorizationError}
 */
function safeAuthorizationError(error, fallbackCode) {
    const safe = safeError(error, fallbackCode);
    const source = error && typeof error === 'object' ? /** @type {{code?: unknown}} */ (error) : {};
    const code = typeof source.code === 'string' ? source.code : safe.code;
    return {code, message: safe.message};
}

/**
 * @param {unknown} value
 * @returns {string|undefined}
 */
function tdlibType(value) {
    if (!value || typeof value !== 'object') return undefined;
    const source = /** @type {{_?: unknown}} */ (value);
    return typeof source._ === 'string' ? source._ : undefined;
}

/**
 * @param {string} field
 * @returns {boolean}
 */
function isSensitiveField(field) {
    return SENSITIVE_FIELDS.has(field);
}

/**
 * @param {unknown} value
 * @param {string=} field
 * @returns {unknown}
 */
function safeTdlibPayload(value, field) {
    if (field && SENSITIVE_FIELDS.has(field)) return '[REDACTED]';
    if (Array.isArray(value)) return value.map((item) => safeTdlibPayload(item));
    if (!value || typeof value !== 'object') return value;
    const result = {};
    for (const [key, item] of Object.entries(value)) result[key] = safeTdlibPayload(item, key);
    return result;
}

/**
 * Serialize diagnostic data so the complete structure remains visible in a
 * plain text log even when the console formatter prints nested objects as
 * `[Object]`.
 *
 * @param {unknown} value
 * @returns {string}
 */
function safeTdlibJson(value) {
    const seen = new WeakSet();
    return JSON.stringify(value, function(key, item) {
        if (key && isSensitiveField(key)) return '[REDACTED]';
        if (typeof item === 'bigint') return item.toString();
        if (!item || typeof item !== 'object') return item;
        if (seen.has(item)) return '[CIRCULAR]';
        seen.add(item);
        return safeTdlibPayload(item, key);
    }) ?? 'null';
}

/**
 * @param {string|undefined} type
 * @returns {boolean}
 */
function isAuthenticationRequest(type) {
    return type === 'registerUser'
        || Boolean(type && AUTHENTICATION_REQUEST_PREFIXES.some((prefix) => type.startsWith(prefix)));
}

/**
 * @param {object} state
 * @returns {object}
 */
function authorizationStateData(state) {
    const details = {};
    if (state._ === 'authorizationStateWaitCode' && state.code_info) {
        const codeInfo = /** @type {{type?: unknown, next_type?: unknown, timeout?: unknown}} */ (state.code_info);
        const timeout = typeof codeInfo.timeout === 'number' ? codeInfo.timeout : undefined;
        details.codeType = tdlibType(codeInfo.type);
        details.nextCodeType = tdlibType(codeInfo.next_type);
        details.timeoutSeconds = timeout;
        details.authorizationStateDetails = safeTdlibJson({codeInfo: safeTdlibPayload(codeInfo)});
    } else if (state._ === 'authorizationStateWaitEmailAddress') {
        details.authorizationStateDetails = safeTdlibJson({
            allowAppleId: state.allow_apple_id === true,
            allowGoogleId: state.allow_google_id === true,
        });
    } else if (state._ === 'authorizationStateWaitEmailCode' && state.code_info) {
        details.authorizationStateDetails = safeTdlibJson({
            allowAppleId: state.allow_apple_id === true,
            allowGoogleId: state.allow_google_id === true,
            codeInfo: safeTdlibPayload(state.code_info),
        });
    } else if (state._ === 'authorizationStateWaitPassword') {
        details.authorizationStateDetails = safeTdlibJson({
            hasPasswordHint: typeof state.password_hint === 'string' && state.password_hint.length > 0,
            hasRecoveryEmailAddress: state.has_recovery_email_address === true,
            hasPassportData: state.has_passport_data === true,
            hasRecoveryEmailAddressPattern: typeof state.recovery_email_address_pattern === 'string'
                && state.recovery_email_address_pattern.length > 0,
        });
    } else if (state._ === 'authorizationStateWaitOtherDeviceConfirmation') {
        details.authorizationStateDetails = safeTdlibJson({qrLoginAvailable: typeof state.link === 'string'});
    } else if (state._ === 'authorizationStateWaitRegistration') {
        const terms = state.terms_of_service;
        details.authorizationStateDetails = safeTdlibJson({
            hasTermsOfService: Boolean(terms),
            minimumUserAge: terms && typeof terms.min_user_age === 'number' ? terms.min_user_age : undefined,
            showTermsPopup: terms?.show_popup === true,
        });
    } else if (state._ === 'authorizationStateWaitPhoneNumber') {
        details.authorizationStateDetails = safeTdlibJson({step: 'phoneNumberRequired'});
    } else if (state._ === 'authorizationStateReady') {
        details.authorizationStateDetails = safeTdlibJson({ready: true});
    }
    return details;
}

/**
 * @param {unknown} user
 * @returns {object}
 */
function normalizeUser(user) {
    if (!user || typeof user !== 'object') throw makeError('TDLIB_INVALID_USER', 'TDLib returned an invalid user.');
    const source = /** @type {{id?: unknown, username?: unknown, first_name?: unknown, last_name?: unknown}} */ (user);
    const userId = idString(source.id);
    if (!userId) throw makeError('TDLIB_INVALID_USER', 'TDLib returned a user without a stable identifier.');
    const result = {userId};
    if (typeof source.username === 'string' && source.username.length > 0) result.username = source.username;
    if (typeof source.first_name === 'string') result.firstName = source.first_name;
    if (typeof source.last_name === 'string') result.lastName = source.last_name;
    return Object.freeze(result);
}

/**
 * @param {unknown} chat
 * @returns {Pde_Desk_Telegram_Chat}
 */
function normalizeChat(chat) {
    if (!chat || typeof chat !== 'object') throw makeError('TDLIB_INVALID_CHAT', 'TDLib returned an invalid chat.');
    const source = /** @type {{_?: unknown, id?: unknown, title?: unknown, type?: {_: unknown, is_channel?: unknown}}} */ (chat);
    const chatId = idString(source.id);
    if (source._ !== 'chat' || !chatId || typeof source.title !== 'string') {
        throw makeError('TDLIB_INVALID_CHAT', 'TDLib returned a chat without a stable identifier, title, or type.');
    }
    let type;
    switch (source.type?._) {
        case 'chatTypePrivate': type = 'private'; break;
        case 'chatTypeBasicGroup': type = 'basicGroup'; break;
        case 'chatTypeSupergroup': type = source.type.is_channel === true ? 'channel' : 'supergroup'; break;
        case 'chatTypeSecret': type = 'secret'; break;
        default: throw makeError('TDLIB_INVALID_CHAT', 'TDLib returned a chat with an unsupported type.');
    }
    return Object.freeze({chatId, type: /** @type {Pde_Desk_Telegram_Chat_Type} */ (type), title: source.title});
}

/**
 * @param {unknown} content
 * @returns {string}
 */
function messageContentType(content) {
    const type = tdlibType(content);
    switch (type) {
        case 'messageText': return 'text';
        case 'messageAnimation': return 'animation';
        case 'messageAudio': return 'audio';
        case 'messageDocument': return 'document';
        case 'messagePhoto': return 'photo';
        case 'messageSticker': return 'sticker';
        case 'messageVideo': return 'video';
        case 'messageVideoNote': return 'videoNote';
        case 'messageVoiceNote': return 'voiceNote';
        case 'messageLocation': return 'location';
        case 'messageContact': return 'contact';
        case 'messagePoll': return 'poll';
        default: return 'other';
    }
}

/**
 * @param {unknown} value
 * @returns {string|undefined}
 */
function formattedTextValue(value) {
    if (!value || typeof value !== 'object') return undefined;
    const source = /** @type {{text?: unknown}} */ (value);
    return typeof source.text === 'string' ? source.text : undefined;
}

/**
 * Return text for text messages and captions for media messages. TDLib keeps
 * file metadata in the message content; this helper never downloads a file.
 *
 * @param {unknown} content
 * @returns {string|undefined}
 */
function messageContentText(content) {
    if (!content || typeof content !== 'object') return undefined;
    const source = /** @type {{_?: unknown, text?: unknown, caption?: unknown}} */ (content);
    return source._ === 'messageText'
        ? formattedTextValue(source.text)
        : formattedTextValue(source.caption);
}

/**
 * @param {unknown} replyTo
 * @returns {Pde_Desk_Telegram_Reply_To|undefined}
 */
function normalizeReplyTo(replyTo) {
    if (!replyTo || typeof replyTo !== 'object' || tdlibType(replyTo) !== 'messageReplyToMessage') return undefined;
    const source = /** @type {{chat_id?: unknown, message_id?: unknown, quote?: {text?: unknown}}} */ (replyTo);
    const result = /** @type {{chatId?: string, messageId?: string, quote?: string}} */ ({});
    const chatId = idString(source.chat_id);
    const messageId = idString(source.message_id);
    if (chatId && chatId !== '0') result.chatId = chatId;
    if (messageId && messageId !== '0') result.messageId = messageId;
    const quote = formattedTextValue(source.quote?.text);
    if (quote !== undefined) result.quote = quote;
    return Object.freeze(result);
}

/**
 * Project only aggregate facts from TDLib 1.8.66 messageReactions. Saved
 * Messages tags are not reactions. Unknown or malformed entries cannot leak
 * raw TDLib fields or make an otherwise readable message invalid.
 *
 * @param {unknown} value
 * @returns {Pde_Desk_Telegram_Message_Reactions}
 */
function normalizeReactions(value) {
    if (!value || typeof value !== 'object' || tdlibType(value) !== 'messageReactions') return undefined;
    const source = /** @type {{reactions?: unknown, are_tags?: unknown}} */ (value);
    if (source.are_tags === true || !Array.isArray(source.reactions)) return undefined;
    const result = /** @type {Pde_Desk_Telegram_Message_Reaction[]} */ ([]);
    for (const item of source.reactions) {
        if (!item || typeof item !== 'object' || item._ !== 'messageReaction'
            || !Number.isSafeInteger(item.total_count) || item.total_count <= 0) continue;
        const count = item.total_count;
        const type = item.type;
        if (tdlibType(type) === 'reactionTypeEmoji' && typeof type.emoji === 'string' && type.emoji.trim().length > 0) {
            result.push(Object.freeze({type: 'emoji', emoji: type.emoji, count}));
        } else if (tdlibType(type) === 'reactionTypeCustomEmoji') {
            const customEmojiId = idString(type.custom_emoji_id);
            if (customEmojiId && !/^-?0+$/.test(customEmojiId)) result.push(Object.freeze({type: 'customEmoji', customEmojiId, count}));
        } else if (tdlibType(type) === 'reactionTypePaid') {
            result.push(Object.freeze({type: 'paid', count}));
        }
    }
    return result.length > 0 ? Object.freeze(result) : undefined;
}

/**
 * @param {unknown} message
 * @param {string} expectedChatId
 * @returns {Pde_Desk_Telegram_History_Message}
 */
function normalizeHistoryMessage(message, expectedChatId) {
    if (!message || typeof message !== 'object') throw makeError('TDLIB_INVALID_HISTORY', 'TDLib returned an invalid history message.');
    const source = /** @type {{_?: unknown, id?: unknown, chat_id?: unknown, date?: unknown, sender_id?: {_: unknown, user_id?: unknown, chat_id?: unknown}, content?: {_: unknown, text?: {text?: unknown}, caption?: {text?: unknown}}, reply_to?: unknown, interaction_info?: {reactions?: unknown}}} */ (message);
    const messageId = idString(source.id);
    const chatId = idString(source.chat_id);
    if (source._ !== 'message' || !messageId || chatId !== expectedChatId || !Number.isSafeInteger(source.date)) {
        throw makeError('TDLIB_INVALID_HISTORY', 'TDLib returned an uncorrelatable history message.');
    }
    const result = {chatId, messageId, date: /** @type {number} */ (source.date), contentType: messageContentType(source.content)};
    const senderUserId = source.sender_id?._ === 'messageSenderUser' ? idString(source.sender_id.user_id) : undefined;
    const senderChatId = source.sender_id?._ === 'messageSenderChat' ? idString(source.sender_id.chat_id) : undefined;
    if (senderUserId) result.senderUserId = senderUserId;
    if (senderChatId) result.senderChatId = senderChatId;
    const text = messageContentText(source.content);
    if (text !== undefined) result.text = text;
    const replyTo = normalizeReplyTo(source.reply_to);
    if (replyTo) result.replyTo = replyTo;
    const reactions = normalizeReactions(source.interaction_info?.reactions);
    if (reactions) result.reactions = reactions;
    return Object.freeze(result);
}

/**
 * @param {unknown} error
 * @returns {boolean}
 */
function chatsFullyLoaded(error) {
    return Boolean(error && typeof error === 'object' && /** @type {{code?: unknown}} */ (error).code === 404);
}

/**
 * @param {unknown} message
 * @param {string} expectedChatId
 * @param {string} expectedText
 * @returns {object}
 */
function normalizeSentMessage(message, expectedChatId, expectedText) {
    if (!message || typeof message !== 'object') {
        return {status: 'failed', error: {code: 'TDLIB_INVALID_SEND_SUCCESS', message: 'TDLib returned no final message.'}};
    }
    const source = /** @type {{id?: unknown, chat_id?: unknown, sender_id?: {_: string, user_id?: unknown}, content?: {_: string, text?: {text?: unknown}}}} */ (message);
    const messageId = idString(source.id);
    const chatId = idString(source.chat_id);
    const senderUserId = source.sender_id?._ === 'messageSenderUser' ? idString(source.sender_id.user_id) : undefined;
    const text = source.content?._ === 'messageText' && typeof source.content.text?.text === 'string'
        ? source.content.text.text
        : undefined;
    if (!messageId || chatId !== expectedChatId || !senderUserId || text !== expectedText) {
        return {status: 'failed', error: {code: 'TDLIB_INVALID_SEND_SUCCESS', message: 'TDLib returned an uncorrelatable final message.'}};
    }
    return Object.freeze({
        status: 'success',
        result: Object.freeze({chatId, messageId, senderUserId, text}),
    });
}

/**
 * @param {Pde_Desk_Telegram_Message_Entity} entity
 * @returns {object}
 */
function tdlibEntity(entity) {
    const type = {
        bold: 'textEntityTypeBold',
        italic: 'textEntityTypeItalic',
        underline: 'textEntityTypeUnderline',
        strikethrough: 'textEntityTypeStrikethrough',
        spoiler: 'textEntityTypeSpoiler',
        blockQuote: 'textEntityTypeBlockQuote',
        expandableBlockQuote: 'textEntityTypeExpandableBlockQuote',
        code: 'textEntityTypeCode',
        pre: 'textEntityTypePre',
        preCode: 'textEntityTypePreCode',
        textUrl: 'textEntityTypeTextUrl',
        mentionName: 'textEntityTypeMentionName',
        customEmoji: 'textEntityTypeCustomEmoji',
    }[entity.type];
    const value = {};
    if (entity.type === 'textUrl') value.url = entity.url;
    if (entity.type === 'preCode' && entity.language !== undefined) value.language = entity.language;
    if (entity.type === 'mentionName') value.user_id = Number(entity.userId);
    if (entity.type === 'customEmoji') value.custom_emoji_id = entity.customEmojiId;
    return {_: 'textEntity', offset: entity.offset, length: entity.length, type: {_: type, ...value}};
}

/**
 * @param {object} deps
 * @param {Pde_Desk_Telegram_Bridge_Tdl} deps.bridge
 * @param {Pde_Desk_Telegram_Config} deps.config
 * @param {TeqFw_Log_Provider} deps.logger
 * @param {Pde_Desk_Telegram_Node_FsPromises} deps.fs
 * @returns {Pde_Desk_Telegram_Adapter_Tdlib}
 */
export default function TdlibAdapter({bridge, config, logger, fs}) {
    const log = logger.forSource('Pde_Desk_Telegram_Adapter_Tdlib');
    let client;
    let initPromise;
    let authState;
    const pending = new Map();
    const buffered = new Map();
    const bufferedTimers = new Map();
    const chats = new Map();
    const chatPositions = new Map();
    const readyWaiters = [];
    let authorizationFlow;
    let authorizationFlowReject;
    let closed = false;

    /**
     * @param {object} update
     * @returns {void}
     */
    const recordAuthorization = function(update) {
        const state = update.authorization_state;
        if (!state || typeof state._ !== 'string') return;
        authState = state;
        log.info('TDLib authorization state changed', {
            state: state._,
            useTestDc: config.useTestDc,
            ...authorizationStateData(state),
        });
        if (state._ === READY_STATE) {
            while (readyWaiters.length > 0) readyWaiters.shift().resolve();
        } else if (INTERACTIVE_STATES.has(state._)) {
            const error = makeError('TELEGRAM_NOT_READY', `Telegram authorization is required (${state._}).`);
            while (readyWaiters.length > 0) readyWaiters.shift().reject(error);
        }
    };

    /**
     * @param {string} key
     * @returns {void}
     */
    const clearBuffered = function(key) {
        buffered.delete(key);
        const timer = bufferedTimers.get(key);
        if (timer) clearTimeout(timer);
        bufferedTimers.delete(key);
    };

    /**
     * @param {string} key
     * @param {object} terminal
     * @returns {void}
     */
    const rememberTerminal = function(key, terminal) {
        if (pending.has(key)) {
            settlePending(key, terminal);
            return;
        }
        const previousTimer = bufferedTimers.get(key);
        if (previousTimer) clearTimeout(previousTimer);
        buffered.set(key, terminal);
        bufferedTimers.set(key, setTimeout(function() {
            buffered.delete(key);
            bufferedTimers.delete(key);
        }, config.sendTimeoutMs));
    };

    /**
     * @param {object} update
     * @returns {void}
     */
    const recordMessageUpdate = function(update) {
        if (update._ === 'updateMessageSendSucceeded' || update._ === 'updateMessageSendFailed') {
            const message = update.message;
            const chatId = idString(message?.chat_id);
            const oldMessageId = idString(update.old_message_id);
            if (!chatId || !oldMessageId) return;
            rememberTerminal(`${chatId}:${oldMessageId}`, {
                kind: update._ === 'updateMessageSendSucceeded' ? 'success' : 'failed',
                update,
            });
            return;
        }
        if (update._ === 'updateDeleteMessages') {
            const chatId = idString(update.chat_id);
            if (!chatId || !Array.isArray(update.message_ids)) return;
            for (const messageId of update.message_ids) {
                const normalized = idString(messageId);
                if (normalized) rememberTerminal(`${chatId}:${normalized}`, {kind: 'deleted', update});
            }
        }
    };

    /**
     * @param {unknown} position
     * @returns {string|undefined}
     */
    const mainChatOrder = function(position) {
        if (!position || typeof position !== 'object') return undefined;
        const source = /** @type {{list?: {_: unknown}, order?: unknown}} */ (position);
        return source.list?._ === 'chatListMain' && typeof source.order === 'string' && /^-?\d+$/.test(source.order)
            ? source.order
            : undefined;
    };

    /**
     * @param {unknown} chat
     * @returns {Pde_Desk_Telegram_Chat}
     */
    const rememberChat = function(chat) {
        const normalized = normalizeChat(chat);
        chats.set(normalized.chatId, normalized);
        const positions = /** @type {{positions?: unknown}} */ (chat).positions;
        if (Array.isArray(positions)) {
            let order;
            for (const position of positions) {
                const candidate = mainChatOrder(position);
                if (candidate !== undefined) order = candidate;
            }
            if (order === undefined || order === '0') chatPositions.delete(normalized.chatId);
            else chatPositions.set(normalized.chatId, order);
        }
        return normalized;
    };

    /**
     * @param {object} update
     * @returns {void}
     */
    const recordChatUpdate = function(update) {
        if (update._ === 'updateNewChat') {
            try {
                rememberChat(update.chat);
            } catch (error) {
                const safe = safeError(error, 'TDLIB_INVALID_CHAT_UPDATE');
                log.error('TDLib returned an invalid chat update', safe);
            }
            return;
        }
        const chatId = idString(update.chat_id);
        if (!chatId) return;
        if (update._ === 'updateChatTitle' && typeof update.title === 'string') {
            const previous = chats.get(chatId);
            if (previous) chats.set(chatId, Object.freeze({...previous, title: update.title}));
        }
        if (update._ === 'updateChatPosition') {
            const order = mainChatOrder(update.position);
            if (order === undefined || order === '0') chatPositions.delete(chatId);
            else chatPositions.set(chatId, order);
        }
        if (update._ === 'updateChatLastMessage' && Array.isArray(update.positions)) {
            let order;
            for (const position of update.positions) {
                const candidate = mainChatOrder(position);
                if (candidate !== undefined) order = candidate;
            }
            if (order === undefined || order === '0') chatPositions.delete(chatId);
            else chatPositions.set(chatId, order);
        }
    };

    /**
     * @param {object} update
     * @returns {void}
     */
    const onUpdate = function(update) {
        if (!update || typeof update !== 'object') return;
        const type = tdlibType(update);
        recordAuthorization(update);
        recordMessageUpdate(update);
        recordChatUpdate(update);
        if (type === 'updateAuthorizationState') {
            authorizationFlow?.enqueue(update.authorization_state);
        }
        if (type === 'updateConnectionState') {
            const connectionState = update.state;
            log.info('TDLib connection state changed', {state: tdlibType(connectionState)});
        }
    };

    /**
     * @param {unknown} error
     * @returns {void}
     */
    const onClientError = function(error) {
        const safe = safeError(error, 'TDLIB_CLIENT_ERROR');
        log.error('TDLib client reported an error', {code: safe.code, message: safe.message});
    };

    /**
     * @returns {Promise<void>}
     */
    const initialize = async function() {
        if (closed) throw makeError('TELEGRAM_ADAPTER_CLOSED', 'The Telegram adapter is closed.');
        if (client) return;
        if (initPromise) return initPromise;
        if (!config.apiId || !config.apiHash) {
            throw makeError('TELEGRAM_CONFIGURATION_MISSING', 'Telegram API credentials are not configured.');
        }
        initPromise = (async function() {
            if (!config.tdlibDatabaseDirectory || !config.tdlibFilesDirectory) {
                throw makeError('TELEGRAM_STORAGE_CONFIGURATION_MISSING', 'TDLib storage root is not configured.');
            }
            try {
                for (const directory of [config.tdlibDatabaseDirectory, config.tdlibFilesDirectory]) {
                    await fs.mkdir(directory, {recursive: true, mode: 0o700});
                    await fs.chmod(directory, 0o700);
                }
            } catch (error) {
                const safe = safeError(error, 'TELEGRAM_STORAGE_UNUSABLE');
                throw makeError(safe.code, `TDLib storage is unusable: ${safe.message}`);
            }
            log.info('Creating TDLib client', {
                useTestDc: config.useTestDc,
                profile: config.tdlibProfile,
            });
            const tdlib = /** @type {{createClient: (options: object) => object}} */ (await bridge.load(config));
            const options = /** @type {Record<string, unknown>} */ ({
                apiId: config.apiId,
                apiHash: config.apiHash,
                useTestDc: config.useTestDc,
            });
            options.databaseDirectory = config.tdlibDatabaseDirectory;
            options.filesDirectory = config.tdlibFilesDirectory;
            client = tdlib.createClient(options);
            log.info('TDLib client created', {profile: config.tdlibProfile, useTestDc: config.useTestDc});
            const invoke = client.invoke.bind(client);
            client.invoke = async function(request) {
                const type = tdlibType(request);
                if (isAuthenticationRequest(type)) {
                    log.info('TDLib authentication request sent', {requestType: type});
                } else {
                    log.debug('TDLib request sent', {type, payload: safeTdlibJson(request)});
                }
                try {
                    const response = await invoke(request);
                    const responseData = {requestType: type, responseType: tdlibType(response)};
                    if (isAuthenticationRequest(type)) {
                        log.info('TDLib authentication request completed', responseData);
                    } else {
                        log.debug('TDLib response received', {
                            ...responseData,
                            payload: safeTdlibJson(response),
                        });
                    }
                    return response;
                } catch (error) {
                    const safe = type === 'getMessageAddedReactions'
                        ? {code: 'TDLIB_REACTIONS_REQUEST_FAILED', message: 'TDLib reaction list request failed.'}
                        : safeError(error, 'TDLIB_REQUEST_FAILED');
                    log.error('TDLib request failed', {requestType: type, code: safe.code, message: safe.message});
                    throw error;
                }
            };
            client.on('update', onUpdate);
            client.on('error', onClientError);
        })();
        try {
            await initPromise;
        } catch (error) {
            const safe = safeError(error, 'TDLIB_INITIALIZATION_FAILED');
            log.error('TDLib initialization failed', {
                code: safe.code,
                message: safe.message,
                profile: config.tdlibProfile,
                useTestDc: config.useTestDc,
            });
            initPromise = undefined;
            client = undefined;
            throw error;
        }
    };

    /**
     * @returns {Promise<void>}
     */
    const waitUntilReady = async function() {
        if (closed) throw makeError('TELEGRAM_ADAPTER_CLOSED', 'The Telegram adapter was closed.');
        if (authState?._ === READY_STATE) return;
        if (authState?._ && INTERACTIVE_STATES.has(authState._)) {
            throw makeError('TELEGRAM_NOT_READY', `Telegram authorization is required (${authState._}).`);
        }
        await new Promise(function(resolve, reject) {
            const timer = setTimeout(function() {
                reject(makeError('TELEGRAM_NOT_READY', 'Telegram authorization did not become ready.'));
            }, 15000);
            readyWaiters.push({
                resolve: function() {
                    clearTimeout(timer);
                    resolve();
                },
                reject: function(error) {
                    clearTimeout(timer);
                    reject(error);
                },
            });
        });
    };

    /**
     * @returns {Promise<void>}
     */
    const ensureReady = async function() {
        await initialize();
        await waitUntilReady();
    };

    /**
     * Start the one supported interactive flow: QR authentication. Secret QR
     * links stay inside the trusted adapter callback and are never logged.
     *
     * @param {Pde_Desk_Telegram_QrAuthorizationOptions} options
     * @returns {Promise<void>}
     */
    const startQrAuthorization = async function(options) {
        await initialize();
        if (authState?._ === READY_STATE) {
            await options.onState(Object.freeze({state: 'ready', identity: await getMe()}));
            return;
        }
        if (authorizationFlow) return;

        const flow = {
            queue: Promise.resolve(),
            processed: new Set(),
            qrLink: undefined,
            passwordInFlight: false,
            settled: false,
            resolve: undefined,
            reject: undefined,
            enqueue: undefined,
            promise: undefined,
        };
        const basePromise = new Promise(function(resolve, reject) {
            flow.resolve = function(value) {
                if (flow.settled) return;
                flow.settled = true;
                resolve(value);
            };
            flow.reject = function(error) {
                if (flow.settled) return;
                flow.settled = true;
                reject(error);
            };
        });

        /**
         * @param {object} request
         * @returns {Promise<object>}
         */
        const invokeAuthorization = async function(request) {
            try {
                return await client.invoke(request);
            } catch (error) {
                const safe = safeError(error, `TDLIB_${request._}_FAILED`);
                throw makeError(safe.code, safe.message);
            }
        };
        /**
         * @param {object} state
         * @returns {string|undefined}
         */
        const stateKey = function(state) {
            if (state?._ === 'authorizationStateWaitOtherDeviceConfirmation') {
                return `${state._}:${typeof state.link === 'string' ? state.link : ''}`;
            }
            return state?._;
        };
        /**
         * @param {object} state
         * @returns {Promise<void>}
         */
        const processState = async function(state) {
            if (flow.settled) return;
            if (!state || typeof state._ !== 'string') {
                throw makeError('TELEGRAM_INVALID_AUTHORIZATION_STATE', 'TDLib returned an invalid authorization state.');
            }
            if (state._ === READY_STATE) {
                await options.onState(Object.freeze({state: 'ready', identity: await getMe()}));
                flow.resolve();
                return;
            }
            if (state._ === 'authorizationStateClosed') {
                throw makeError('TELEGRAM_AUTHORIZATION_CLOSED', 'TDLib closed during interactive authorization.');
            }
            if (state._ === 'authorizationStateWaitTdlibParameters') return;
            const key = stateKey(state);
            if (flow.processed.has(key)) return;

            flow.processed.add(key);
            switch (state._) {
                case 'authorizationStateWaitPhoneNumber':
                    await invokeAuthorization({_: 'requestQrCodeAuthentication'});
                    break;
                case 'authorizationStateWaitOtherDeviceConfirmation': {
                    if (typeof state.link !== 'string' || !/^tg:\/\/login\?token=\S+$/.test(state.link)) {
                        throw makeError('TELEGRAM_QR_LINK_UNAVAILABLE', 'TDLib did not return a valid QR login link.');
                    }
                    await options.onState(Object.freeze({
                        state: 'qr_ready',
                        link: state.link,
                        replaced: flow.qrLink !== undefined,
                    }));
                    flow.qrLink = state.link;
                    break;
                }
                case 'authorizationStateWaitPassword':
                    await options.onState(Object.freeze({state: 'password_required'}));
                    break;
                default:
                    throw makeError('TELEGRAM_UNSUPPORTED_AUTHORIZATION_STATE', 'TDLib returned an unsupported interactive authorization state.');
            }
        };
        flow.enqueue = function(state) {
            if (flow.settled) return;
            flow.queue = flow.queue.then(() => processState(state)).catch(async function(error) {
                const safe = safeAuthorizationError(error, 'TELEGRAM_AUTHORIZATION_FAILED');
                log.error('TDLib authorization flow failed', {
                    code: safe.code,
                    message: safe.message,
                    state: authState?._,
                    useTestDc: config.useTestDc,
                    profile: config.tdlibProfile,
                });
                await options.onState(Object.freeze({state: 'failed', error: safeError(safe, 'TELEGRAM_AUTHORIZATION_FAILED')}));
                flow.reject(safe);
            });
        };
        authorizationFlow = flow;
        authorizationFlowReject = flow.reject;
        if (authState) flow.enqueue(authState);
        flow.promise = basePromise.finally(function() {
            if (authorizationFlow === flow) {
                authorizationFlow = undefined;
                authorizationFlowReject = undefined;
            }
        });
        flow.promise.catch(() => {});
    };

    /**
     * Forward one password attempt and retain no password state. Each request
     * is independent; a failed attempt leaves TDLib in WaitPassword for a
     * later protected retry.
     *
     * @param {string} password
     * @returns {Promise<Pde_Desk_Telegram_AuthorizationPasswordResult>}
     */
    const submitAuthorizationPassword = async function(password) {
        const flow = authorizationFlow;
        if (!flow || authState?._ !== 'authorizationStateWaitPassword') throw makeError('TELEGRAM_PASSWORD_NOT_EXPECTED', 'Telegram is not waiting for a 2FA password.');
        if (flow.passwordInFlight) throw makeError('TELEGRAM_PASSWORD_SUBMISSION_BUSY', 'A 2FA password submission is already in progress.');
        flow.passwordInFlight = true;
        let value = password;
        try {
            await client.invoke({_: 'checkAuthenticationPassword', password: value});
            return {accepted: true};
        } catch (error) {
            return {accepted: false, error: safeError(error, 'TELEGRAM_PASSWORD_REJECTED')};
        } finally {
            value = '';
            flow.passwordInFlight = false;
        }
    };

    /** @returns {void} */
    const cancelAuthorization = function() {
        if (authorizationFlowReject) authorizationFlowReject(makeError('TELEGRAM_AUTHORIZATION_CANCELLED', 'Telegram authorization was cancelled.'));
    };

    /**
     * @param {string} key
     * @param {object} terminal
     * @returns {void}
     */
    const settlePending = function(key, terminal) {
        const record = pending.get(key);
        if (!record) return;
        pending.delete(key);
        clearTimeout(record.timer);
        if (terminal.kind === 'success') {
            record.resolve(normalizeSentMessage(terminal.update.message, record.chatId, record.text));
        } else if (terminal.kind === 'failed') {
            record.resolve({status: 'failed', error: safeError(terminal.update.error, 'TELEGRAM_SEND_FAILED')});
        } else {
            record.resolve({status: 'failed', error: {code: 'TELEGRAM_MESSAGE_LOST', message: 'The pending Telegram message was deleted before confirmation.'}});
        }
    };

    /**
     * @param {object} input
     * @returns {Promise<object>}
     */
    const sendMessage = async function(input) {
        const {chatId, text} = input;
        const normalizedChatId = idString(chatId);
        if (!normalizedChatId || typeof text !== 'string' || text.trim().length === 0) {
            throw makeError('INVALID_INPUT', 'A stable chatId and non-empty text are required.');
        }
        if (input.disableLinkPreview !== undefined && typeof input.disableLinkPreview !== 'boolean') {
            throw makeError('INVALID_INPUT', 'disableLinkPreview must be a boolean.');
        }
        await ensureReady();
        if (/^[1-9]\d*$/.test(normalizedChatId)) {
            let privateChat;
            try {
                privateChat = await client.invoke({_: 'createPrivateChat', user_id: normalizedChatId, force: true});
            } catch (error) {
                return {status: 'failed', error: safeError(error, 'TELEGRAM_RECIPIENT_UNAVAILABLE')};
            }
            const privateChatId = idString(privateChat?.id);
            const privateUserId = privateChat?.type?._ === 'chatTypePrivate'
                ? idString(privateChat.type.user_id)
                : undefined;
            if (privateChat?._ !== 'chat' || privateChatId !== normalizedChatId || privateUserId !== normalizedChatId) {
                return {status: 'failed', error: {code: 'TELEGRAM_RECIPIENT_UNAVAILABLE', message: 'Telegram did not return the requested private chat.'}};
            }
        }
        let formattedText = {_: 'formattedText', text, entities: []};
        if (input.parseMode !== undefined) {
            const parseMode = input.parseMode === 'HTML'
                ? {_: 'textParseModeHTML'}
                : {_: 'textParseModeMarkdown', version: input.parseMode === 'MarkdownV2' ? 2 : 1};
            try {
                formattedText = await client.invoke({_: 'parseTextEntities', text, parse_mode: parseMode});
            } catch (error) {
                return {status: 'failed', error: safeError(error, 'TELEGRAM_INVALID_FORMATTING')};
            }
            if (formattedText?._ !== 'formattedText' || typeof formattedText.text !== 'string' || !Array.isArray(formattedText.entities)) {
                return {status: 'failed', error: {code: 'TDLIB_INVALID_FORMATTED_TEXT', message: 'TDLib returned invalid formatted text.'}};
            }
        } else if (Array.isArray(input.entities)) {
            formattedText = {...formattedText, entities: input.entities.map(tdlibEntity)};
        }
        let message;
        try {
            message = await client.invoke({
                _: 'sendMessage',
                chat_id: normalizedChatId,
                input_message_content: {
                    _: 'inputMessageText',
                    text: formattedText,
                    ...(input.disableLinkPreview === true ? {link_preview_options: {_: 'linkPreviewOptions', is_disabled: true}} : {}),
                },
            });
        } catch (error) {
            return {status: 'failed', error: safeError(error, 'TELEGRAM_SEND_FAILED')};
        }
        const temporaryMessageId = idString(message?.id);
        const responseChatId = idString(message?.chat_id) ?? normalizedChatId;
        if (!temporaryMessageId || responseChatId !== normalizedChatId) {
            return {status: 'failed', error: {code: 'TDLIB_INVALID_SEND_RESPONSE', message: 'TDLib returned an invalid pending message.'}};
        }
        const key = `${normalizedChatId}:${temporaryMessageId}`;
        return new Promise(function(resolve) {
            const timer = setTimeout(function() {
                pending.delete(key);
                resolve({status: 'uncertain', error: {code: 'TELEGRAM_SEND_UNCERTAIN', message: 'No terminal Telegram send result was observed before timeout.'}});
            }, config.sendTimeoutMs);
            pending.set(key, {resolve, timer, chatId: normalizedChatId, text: formattedText.text, temporaryMessageId});
            const terminal = buffered.get(key);
            if (terminal) {
                clearBuffered(key);
                settlePending(key, terminal);
            }
        });
    };

    /**
     * @returns {Promise<object>}
     */
    const getMe = async function() {
        await ensureReady();
        try {
            return normalizeUser(await client.invoke({_: 'getMe'}));
        } catch (error) {
            throw makeError('TELEGRAM_GET_ME_FAILED', safeError(error, 'TELEGRAM_GET_ME_FAILED').message);
        }
    };

    /**
     * @returns {Promise<object>}
     */
    const getContacts = async function() {
        await ensureReady();
        try {
            const contacts = await client.invoke({_: 'getContacts'});
            if (!contacts || contacts._ !== 'users' || !Array.isArray(contacts.user_ids)) {
                throw makeError('TDLIB_INVALID_CONTACTS', 'TDLib returned an invalid contacts list.');
            }
            const users = await Promise.all(contacts.user_ids.map(async (userId) => normalizeUser(await client.invoke({_: 'getUser', user_id: userId}))));
            return Object.freeze({totalCount: typeof contacts.total_count === 'number' ? contacts.total_count : users.length, contacts: Object.freeze(users)});
        } catch (error) {
            const safe = safeError(error, 'TELEGRAM_GET_CONTACTS_FAILED');
            throw makeError(safe.code, safe.message);
        }
    };

    /**
     * @param {Pde_Desk_Telegram_Chat_List_Input} input
     * @returns {Promise<Pde_Desk_Telegram_Chat_List_Result>}
     */
    const listChats = async function(input) {
        await ensureReady();
        try {
            await client.invoke({_: 'loadChats', limit: input.limit});
        } catch (error) {
            if (!chatsFullyLoaded(error)) {
                const safe = safeError(error, 'TELEGRAM_LIST_CHATS_FAILED');
                throw makeError(safe.code, safe.message);
            }
        }
        const ordered = [...chatPositions.entries()]
            .sort(([leftId, leftOrder], [rightId, rightOrder]) => {
                const order = BigInt(rightOrder) - BigInt(leftOrder);
                if (order !== 0n) return order > 0n ? 1 : -1;
                const id = BigInt(rightId) - BigInt(leftId);
                return id === 0n ? 0 : id > 0n ? 1 : -1;
            })
            .slice(0, input.limit)
            .map(([chatId]) => chats.get(chatId))
            .filter(Boolean);
        return Object.freeze({chats: Object.freeze(ordered)});
    };

    /**
     * @param {Pde_Desk_Telegram_Chat_Get_Input} input
     * @returns {Promise<Pde_Desk_Telegram_Chat>}
     */
    const getChat = async function(input) {
        await ensureReady();
        try {
            return rememberChat(await client.invoke({_: 'getChat', chat_id: input.chatId}));
        } catch (error) {
            const safe = safeError(error, 'TELEGRAM_GET_CHAT_FAILED');
            throw makeError(safe.code, safe.message);
        }
    };

    /**
     * Read server-backed non-paid reaction counts explicitly, without changing
     * ordinary history/message snapshot semantics or relying on cache refresh.
     *
     * @param {Pde_Desk_Telegram_Reaction_Counts_Input} input
     * @returns {Promise<Pde_Desk_Telegram_Reaction_Counts>}
     */
    const readReactionCounts = async function(input) {
        try {
            // Ensure TDLib knows the message before its list-only lookup. This
            // may load a missing message, but does not force aggregate refresh.
            const raw = await client.invoke({_: 'getMessage', chat_id: input.chatId, message_id: input.messageId});
            const message = normalizeHistoryMessage(raw, input.chatId);
            if (message.messageId !== input.messageId) throw makeError('TDLIB_INVALID_MESSAGE', 'TDLib returned a different message.');
            if (raw.interaction_info?.reactions?.are_tags === true) {
                throw makeError('TELEGRAM_CAPABILITY_UNSUPPORTED', 'Saved Messages tags are not message reactions.');
            }
            const groups = new Map();
            const entries = new Set();
            const cursors = new Set();
            let offset = '';
            let total;
            let received = 0;
            for (let page = 0; page < REACTION_MAX_PAGES; page += 1) {
                let response;
                try {
                    response = await client.invoke({
                        _: 'getMessageAddedReactions', chat_id: message.chatId, message_id: message.messageId,
                        reaction_type: null, offset, limit: input.includeBreakdown ? REACTION_PAGE_LIMIT : 1,
                    });
                } catch (error) {
                    throw makeError('TDLIB_REACTIONS_FAILED', 'TDLib reaction list request failed.');
                }
                if (response?._ !== 'addedReactions' || !Array.isArray(response.reactions)
                    || !Number.isSafeInteger(response.total_count) || response.total_count < 0
                    || (input.includeBreakdown && response.total_count > REACTION_PAGE_LIMIT * REACTION_MAX_PAGES)
                    || typeof response.next_offset !== 'string'
                    || response.reactions.length > (input.includeBreakdown ? REACTION_PAGE_LIMIT : 1)
                    || response.reactions.length > response.total_count
                    || (total !== undefined && response.total_count !== total)) {
                    throw makeError('TDLIB_INVALID_REACTIONS', 'TDLib returned an invalid or changing reaction list.');
                }
                total = response.total_count;
                if (!input.includeBreakdown) return Object.freeze({
                    chatId: input.chatId, messageId: input.messageId, totalCount: total,
                });
                for (const entry of response.reactions) {
                    const reaction = normalizeReactions({_: 'messageReactions', reactions: [
                        {_: 'messageReaction', type: entry?.type, total_count: 1},
                    ]})?.[0];
                    const sender = entry?.sender_id;
                    const senderId = sender?._ === 'messageSenderUser' ? idString(sender.user_id)
                        : sender?._ === 'messageSenderChat' ? idString(sender.chat_id) : undefined;
                    if (entry?._ !== 'addedReaction' || !reaction || reaction.type === 'paid' || !senderId || /^-?0+$/.test(senderId)) {
                        throw makeError('TDLIB_INVALID_REACTIONS', 'TDLib returned an invalid added reaction.');
                    }
                    const key = reaction.type === 'emoji' ? `emoji:${reaction.emoji}` : `customEmoji:${reaction.customEmojiId}`;
                    const identity = JSON.stringify([key, sender._, senderId]);
                    if (entries.has(identity)) throw makeError('TDLIB_INVALID_REACTIONS', 'TDLib repeated an added reaction.');
                    entries.add(identity);
                    const previous = groups.get(key);
                    groups.set(key, {...reaction, count: (previous?.count ?? 0) + 1});
                }
                received += response.reactions.length;
                if (received > total) throw makeError('TDLIB_INVALID_REACTIONS', 'TDLib reaction count exceeded its reported total.');
                if (response.next_offset === '') {
                    if (received !== total) throw makeError('TDLIB_INVALID_REACTIONS', 'TDLib returned an incomplete reaction list.');
                    return Object.freeze({
                        chatId: input.chatId, messageId: input.messageId, totalCount: total,
                        reactions: Object.freeze([...groups.values()].map(item => Object.freeze(item))),
                    });
                }
                if (!response.reactions.length || received >= total || cursors.has(response.next_offset)) {
                    throw makeError('TDLIB_INVALID_REACTIONS', 'TDLib reaction pagination did not advance.');
                }
                cursors.add(response.next_offset);
                offset = response.next_offset;
            }
            throw makeError('TDLIB_INVALID_REACTIONS', 'TDLib reaction list exceeded the bounded page count.');
        } catch (error) {
            // Never forward list request payloads, offsets or sender details.
            if (error?.code === 'TELEGRAM_CAPABILITY_UNSUPPORTED') throw error;
            throw makeError('TELEGRAM_GET_MESSAGE_REACTIONS_FAILED', 'Telegram reaction counts could not be read completely.');
        }
    };

    /**
     * Explicit bounded batch read. One failed lookup remains unknown rather than
     * suppressing successful candidates or becoming a zero reaction count.
     * @param {Pde_Desk_Telegram_Message_Reactions_Input} input
     * @returns {Promise<Pde_Desk_Telegram_Message_Reactions_Result>}
     */
    const getMessageReactions = async function(input) {
        await ensureReady();
        // Saved Messages use the current user's positive chat ID. Exclude the
        // whole chat even if a stale message snapshot has lost its tag marker.
        if (BigInt(input.chatId) > 0n && (await getMe()).userId === input.chatId) {
            throw makeError('TELEGRAM_CAPABILITY_UNSUPPORTED', 'Saved Messages tags are not message reactions.');
        }
        const results = /** @type {Pde_Desk_Telegram_Reaction_Count_Outcome[]} */ (new Array(input.messageIds.length));
        let next = 0;
        /** @returns {Promise<void>} */
        const worker = async function() {
            while (next < input.messageIds.length) {
                const index = next++;
                const messageId = input.messageIds[index];
                try {
                    const result = await readReactionCounts({chatId: input.chatId, messageId, includeBreakdown: input.includeBreakdown});
                    const {chatId: ignoredChat, ...counts} = result;
                    void ignoredChat;
                    results[index] = Object.freeze({status: 'success', ...counts});
                } catch (error) {
                    results[index] = Object.freeze({messageId, status: 'failed', error: Object.freeze({
                        code: error?.code === 'TELEGRAM_CAPABILITY_UNSUPPORTED' ? error.code : 'TELEGRAM_GET_MESSAGE_REACTIONS_FAILED',
                        message: 'Reaction counts are unavailable for this message.',
                    })});
                }
            }
        };
        await Promise.all(Array.from({length: Math.min(REACTION_READ_CONCURRENCY, input.messageIds.length)}, worker));
        return Object.freeze({chatId: input.chatId, paidReactionsIncluded: false, results: Object.freeze(results)});
    };

    /**
     * @param {Pde_Desk_Telegram_Message_Get_Input} input
     * @returns {Promise<Pde_Desk_Telegram_History_Message>}
     */
    const getMessage = async function(input) {
        await ensureReady();
        try {
            const message = await client.invoke({_: 'getMessage', chat_id: input.chatId, message_id: input.messageId});
            return normalizeHistoryMessage(message, input.chatId);
        } catch (error) {
            const safe = safeError(error, 'TELEGRAM_GET_MESSAGE_FAILED');
            throw makeError(safe.code, safe.message);
        }
    };

    /**
     * @param {Pde_Desk_Telegram_Chat_Search_Input} input
     * @returns {Promise<Pde_Desk_Telegram_Chat_List_Result>}
     */
    const searchChats = async function(input) {
        await ensureReady();
        try {
            const found = await client.invoke({_: 'searchChats', query: input.query, limit: input.limit});
            if (!found || found._ !== 'chats' || !Array.isArray(found.chat_ids)) {
                throw makeError('TDLIB_INVALID_CHATS', 'TDLib returned an invalid chat search result.');
            }
            const result = await Promise.all(found.chat_ids.map(async (chatId) => getChat({chatId: idString(chatId) ?? ''})));
            return Object.freeze({chats: Object.freeze(result)});
        } catch (error) {
            const safe = safeError(error, 'TELEGRAM_SEARCH_CHATS_FAILED');
            throw makeError(safe.code, safe.message);
        }
    };

    /**
     * @param {Pde_Desk_Telegram_Chat_History_Input} input
     * @returns {Promise<Pde_Desk_Telegram_History_Result>}
     */
    const getChatHistory = async function(input) {
        let cursor = input.beforeMessageId ?? '0';
        let request;
        let tdlibRequestCount = 0;
        let requestStartedAt;
        let responseType;
        let responseMessageCount;
        let firstMessageId;
        let lastMessageId;
        let nextBeforeMessageId;
        try {
            await ensureReady();
            requestStartedAt = Date.now();
            const messages = /** @type {Pde_Desk_Telegram_History_Message[]} */ ([]);
            const seen = new Set();
            responseMessageCount = 0;
            while (messages.length < input.limit) {
                // TDLib 1.8.66 OrderedMessages::get_history excludes an existing
                // anchor at offset 0. Negative offsets can include it again.
                request = Object.freeze({
                    _: 'getChatHistory', chat_id: input.chatId,
                    from_message_id: cursor, offset: 0, limit: input.limit - messages.length,
                    only_local: false,
                });
                tdlibRequestCount += 1;
                const response = await client.invoke(request);
                responseType = tdlibType(response);
                if (!response || response._ !== 'messages' || !Array.isArray(response.messages)) {
                    throw makeError('TDLIB_INVALID_HISTORY', 'TDLib returned an invalid chat history.');
                }
                responseMessageCount += response.messages.length;
                if (response.messages.length === 0) break;
                const bound = cursor === '0' ? undefined : BigInt(cursor);
                const previousCount = messages.length;
                for (const raw of response.messages.slice(0, request.limit)) {
                    const message = normalizeHistoryMessage(raw, input.chatId);
                    const id = BigInt(message.messageId);
                    if (id <= 0n) throw makeError('TDLIB_INVALID_HISTORY', 'TDLib returned an invalid history message identifier.');
                    // Defend against overlapping provider pages without admitting
                    // cursor/newer messages or duplicating an accumulated message.
                    if ((bound !== undefined && id >= bound) || seen.has(id)) continue;
                    if (messages.length && id >= BigInt(messages.at(-1).messageId)) {
                        throw makeError('TDLIB_INVALID_HISTORY', 'TDLib returned unordered history messages.');
                    }
                    messages.push(message);
                    seen.add(id);
                }
                if (messages.length === previousCount) {
                    throw makeError('TDLIB_HISTORY_NO_PROGRESS', 'TDLib history did not advance before the requested cursor.');
                }
                cursor = messages.at(-1).messageId;
            }
            firstMessageId = messages.at(0)?.messageId;
            lastMessageId = messages.at(-1)?.messageId;
            const result = {chatId: input.chatId, messages: Object.freeze(messages)};
            if (lastMessageId) result.nextBeforeMessageId = lastMessageId;
            nextBeforeMessageId = result.nextBeforeMessageId;
            log.info('Telegram chat history completed', {
                operation: 'telegram.chat.history',
                chatId: input.chatId,
                requestedLimit: input.limit,
                beforeMessageId: input.beforeMessageId ?? null,
                tdlibRequest: request,
                tdlibRequestCount,
                responseType,
                responseMessageCount,
                firstMessageId: firstMessageId ?? null,
                lastMessageId: lastMessageId ?? null,
                nextBeforeMessageId: nextBeforeMessageId ?? null,
                requestDurationMs: Date.now() - requestStartedAt,
            });
            return Object.freeze(result);
        } catch (error) {
            const safe = safeError(error, 'TELEGRAM_GET_CHAT_HISTORY_FAILED');
            log.error('Telegram chat history failed', {
                operation: 'telegram.chat.history',
                chatId: input.chatId,
                requestedLimit: input.limit,
                beforeMessageId: input.beforeMessageId ?? null,
                tdlibRequest: request,
                tdlibRequestCount,
                responseType,
                responseMessageCount,
                firstMessageId: firstMessageId ?? null,
                lastMessageId: lastMessageId ?? null,
                nextBeforeMessageId: nextBeforeMessageId ?? null,
                requestDurationMs: requestStartedAt === undefined ? 0 : Date.now() - requestStartedAt,
                code: safe.code,
                message: safe.message,
                err: safe,
            });
            throw makeError(safe.code, safe.message);
        }
    };

    /**
     * @returns {Promise<string>}
     */
    const getSelfChatId = async function() {
        const me = await getMe();
        const chat = await client.invoke({_: 'createPrivateChat', user_id: me.userId, force: true});
        const chatId = idString(chat?.id);
        const chatType = chat?.type;
        const selfUserId = chatType?._ === 'chatTypePrivate' ? idString(chatType.user_id) : undefined;
        if (chat?._ !== 'chat' || !chatId || selfUserId !== me.userId) {
            throw makeError('TELEGRAM_SELF_CHAT_UNAVAILABLE', "Telegram did not return the authenticated Owner's Saved Messages chat.");
        }
        return chatId;
    };

    /**
     * @param {string} chatId
     * @param {string} messageId
     * @returns {Promise<void>}
     */
    const cleanupAcceptanceMessage = async function(chatId, messageId) {
        await ensureReady();
        await client.invoke({_: 'deleteMessages', chat_id: chatId, message_ids: [messageId], revoke: true});
    };

    /**
     * @returns {Promise<void>}
     */
    const close = async function() {
        closed = true;
        const closedError = makeError('TELEGRAM_ADAPTER_CLOSED', 'The Telegram adapter was closed.');
        if (authorizationFlowReject) authorizationFlowReject(closedError);
        authorizationFlowReject = undefined;
        while (readyWaiters.length > 0) readyWaiters.shift().reject(closedError);
        for (const [key] of pending) {
            settlePending(key, {kind: 'deleted'});
        }
        for (const timer of bufferedTimers.values()) clearTimeout(timer);
        bufferedTimers.clear();
        buffered.clear();
        chats.clear();
        chatPositions.clear();
        if (initPromise) {
            try {
                await initPromise;
            } catch {}
        }
        if (client && !client.isClosed()) await client.close();
        client = undefined;
        initPromise = undefined;
        authState = undefined;
    };

    /**
     * @returns {boolean}
     */
    const isReady = function() {
        return authState?._ === READY_STATE;
    };

    return Object.freeze({initialize, startQrAuthorization, submitAuthorizationPassword, cancelAuthorization, getMe, getContacts, listChats, getChat, getMessage, getMessageReactions, searchChats, getChatHistory, sendMessage, getSelfChatId, cleanupAcceptanceMessage, close, isReady});
}

export const __deps__ = Object.freeze({
    default: Object.freeze({
        bridge: 'Pde_Desk_Telegram_Bridge_Tdl$',
        config: 'Pde_Desk_Telegram_Config$',
        logger: 'TeqFw_Log_Provider$',
        fs: 'node:fs/promises',
    }),
});
