// @ts-check

/**
 * @namespace Pde_Desk_Telegram_Adapter_Tdlib
 * @description TDLib client lifecycle, authorization, and message correlation adapter.
 */

const READY_STATE = 'authorizationStateReady';
const INTERACTIVE_STATES = new Set([
    'authorizationStateWaitPhoneNumber',
    'authorizationStateWaitCode',
    'authorizationStateWaitPassword',
    'authorizationStateWaitEmailAddress',
    'authorizationStateWaitEmailCode',
    'authorizationStateWaitOtherDeviceConfirmation',
    'authorizationStateWaitRegistration',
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
            ? source.message
            : fallbackCode;
        return {code, message};
    }
    return {code: fallbackCode, message: fallbackCode};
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
 * @param {object} state
 * @returns {object}
 */
function authorizationStateData(state) {
    if (state._ !== 'authorizationStateWaitCode' || !state.code_info) return {};
    const codeInfo = /** @type {{type?: unknown, next_type?: {_?: unknown}, timeout?: unknown}} */ (state.code_info);
    const timeout = typeof codeInfo.timeout === 'number' ? codeInfo.timeout : undefined;
    return {
        codeType: tdlibType(codeInfo.type),
        nextCodeType: tdlibType(codeInfo.next_type),
        timeoutSeconds: timeout,
    };
}

const SENSITIVE_FIELDS = new Set([
    'api_hash',
    'code',
    'password',
    'phone_number',
    'text',
]);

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
 * @param {unknown} user
 * @returns {object}
 */
function normalizeUser(user) {
    if (!user || typeof user !== 'object') throw makeError('TDLIB_INVALID_USER', 'TDLib returned an invalid user.');
    const source = /** @type {{id?: unknown, username?: unknown, first_name?: unknown, last_name?: unknown}} */ (user);
    const userId = idString(source.id);
    if (!userId) throw makeError('TDLIB_INVALID_USER', 'TDLib returned a user without a stable identifier.');
    return Object.freeze({
        userId,
        username: typeof source.username === 'string' && source.username.length > 0 ? source.username : undefined,
        firstName: typeof source.first_name === 'string' ? source.first_name : undefined,
        lastName: typeof source.last_name === 'string' ? source.last_name : undefined,
    });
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
 * @param {object} deps
 * @param {Pde_Desk_Telegram_Bridge_Tdl} deps.bridge
 * @param {Pde_Desk_Telegram_Config} deps.config
 * @param {TeqFw_Log_Provider} deps.logger
 * @returns {Pde_Desk_Telegram_Adapter_Tdlib}
 */
export default function TdlibAdapter({bridge, config, logger}) {
    const log = logger.forSource('Pde_Desk_Telegram_Adapter_Tdlib');
    let client;
    let initPromise;
    let authState;
    const pending = new Map();
    const buffered = new Map();
    const bufferedTimers = new Map();
    const readyWaiters = [];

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
     * @param {object} update
     * @returns {void}
     */
    const onUpdate = function(update) {
        if (!update || typeof update !== 'object') return;
        log.info('TDLib update received', {type: tdlibType(update), payload: safeTdlibPayload(update)});
        recordAuthorization(update);
        recordMessageUpdate(update);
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
        if (client) return;
        if (initPromise) return initPromise;
        if (!config.apiId || !config.apiHash) {
            throw makeError('TELEGRAM_CONFIGURATION_MISSING', 'Telegram API credentials are not configured.');
        }
        initPromise = (async function() {
            log.info('Creating TDLib client', {
                useTestDc: config.useTestDc,
                hasDatabaseDirectory: Boolean(config.databaseDirectory),
                hasFilesDirectory: Boolean(config.filesDirectory),
            });
            const tdlib = /** @type {{createClient: (options: object) => object}} */ (await bridge.load(config));
            const options = /** @type {Record<string, unknown>} */ ({
                apiId: config.apiId,
                apiHash: config.apiHash,
                useTestDc: config.useTestDc,
            });
            if (config.databaseDirectory) options.databaseDirectory = config.databaseDirectory;
            if (config.filesDirectory) options.filesDirectory = config.filesDirectory;
            client = tdlib.createClient(options);
            const invoke = client.invoke.bind(client);
            client.invoke = async function(request) {
                const type = tdlibType(request);
                log.info('TDLib request sent', {type, payload: safeTdlibPayload(request)});
                try {
                    const response = await invoke(request);
                    log.info('TDLib response received', {
                        requestType: type,
                        responseType: tdlibType(response),
                        payload: safeTdlibPayload(response),
                    });
                    return response;
                } catch (error) {
                    const safe = safeError(error, 'TDLIB_REQUEST_FAILED');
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
            initPromise = undefined;
            client = undefined;
            throw error;
        }
    };

    /**
     * @returns {Promise<void>}
     */
    const waitUntilReady = async function() {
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
     * @param {object=} loginDetails
     * @returns {Promise<object>}
     */
    const authorizeInteractive = async function(loginDetails) {
        await initialize();
        if (authState?._ !== READY_STATE) {
            log.info('Starting interactive TDLib authorization', {useTestDc: config.useTestDc});
            await client.login(loginDetails);
        }
        await waitUntilReady();
        log.info('TDLib authorization is ready', {useTestDc: config.useTestDc});
        return getMe();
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
        let message;
        try {
            message = await client.invoke({
                _: 'sendMessage',
                chat_id: normalizedChatId,
                input_message_content: {
                    _: 'inputMessageText',
                    text: {_: 'formattedText', text},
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
            pending.set(key, {resolve, timer, chatId: normalizedChatId, text, temporaryMessageId});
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
        const closedError = makeError('TELEGRAM_ADAPTER_CLOSED', 'The Telegram adapter was closed.');
        while (readyWaiters.length > 0) readyWaiters.shift().reject(closedError);
        for (const [key] of pending) {
            settlePending(key, {kind: 'deleted'});
        }
        for (const timer of bufferedTimers.values()) clearTimeout(timer);
        bufferedTimers.clear();
        buffered.clear();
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

    return Object.freeze({initialize, authorizeInteractive, getMe, sendMessage, getSelfChatId, cleanupAcceptanceMessage, close, isReady});
}

export const __deps__ = Object.freeze({
    default: Object.freeze({
        bridge: 'Pde_Desk_Telegram_Bridge_Tdl$',
        config: 'Pde_Desk_Telegram_Config$',
        logger: 'TeqFw_Log_Provider$',
    }),
});
