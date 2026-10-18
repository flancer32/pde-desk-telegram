// @ts-check

/**
 * @namespace Pde_Desk_Telegram_Session
 * @description Holds a browser-owned authorized client; never exports its credentials or raw user object.
 */
export default class Session {
    /** @param {object} deps @param {Pde_Sdk_Desk_Changes} deps.changes */
    constructor({changes}) {
        /** @type {Pde_Desk_Telegram_Diagnostics | undefined} */
        let diagnostics;
        /** Trusted local diagnostics setup, never an Invoker Operation.
         * @param {Pde_Desk_Telegram_Diagnostics} [sink] @returns {void} */
        this.setDiagnostics = function (sink) {diagnostics = sink;};
        /** @type {Pde_Desk_Telegram_Client | undefined} */
        let client;
        let revision = 0;
        /** @type {Map<string, Record<string, unknown>>} */
        const cursors = new Map();
        /** @type {Set<AbortController>} */
        const sends = new Set();
        /** @type {Set<string>} */
        const sentInvocations = new Set();
        const channel = changes.create('telegram');
        /** @param {string} code @returns {Pde_Desk_Telegram_Failure} */
        const failure = function (code) { return Object.assign(new Error('Telegram session unavailable.'), {code}); };
        /** @returns {boolean} */
        this.isReady = function () { return client !== undefined; };
        /** Trusted local setup only, after authorization under the browser storage lock.
         * @param {Pde_Desk_Telegram_Client} value @returns {void} */
        this.attach = function (value) {
            if (client) throw failure('unavailable');
            if (!value || typeof value.getMe !== 'function') throw failure('unavailable');
            client = value;
            revision += 1;
            channel.emit('availability', null);
        };
        /** Makes future and in-flight calls unavailable; the setup owner must also destroy its client.
         * @returns {void} */
        this.detach = function () {
            if (!client) return;
            client = undefined;
            cursors.clear();
            for (const controller of sends) controller.abort();
            sentInvocations.clear();
            revision += 1;
            channel.emit('availability', null);
        };
        /** @param {Pde_Sdk_Desk_ChangeListener} listener @returns {Pde_Sdk_Desk_Unsubscribe} */
        this.subscribe = function (listener) { return channel.subscribe(listener); };
        /** @param {string} operationCode @returns {boolean} */
        this.supports = function (operationCode) {
            const methods = {get_me: 'getMe', search_contacts: 'getContacts', get_chat: 'getPeer', list_chats: 'iterDialogs', get_chat_history: 'getHistory', send_message: 'sendText'};
            return Boolean(client && typeof client[methods[operationCode]] === 'function');
        };
        /** Canonical signed marked Telegram identifiers, never usernames or access hashes.
         * @param {unknown} value @returns {number} */
        const identifier = function (value) {
            if (typeof value !== 'string' || !/^-?[1-9][0-9]{0,15}$/u.test(value)
                || !Number.isSafeInteger(Number(value)) || String(Number(value)) !== value) throw failure('invalid_input');
            return Number(value);
        };
        /** @param {unknown} value @returns {Pde_Desk_Telegram_Chat} */
        const chat = function (value) {
            const peer = /** @type {any} */ (value);
            if (!peer || !Number.isSafeInteger(peer.id) || peer.id === 0
                || !['user', 'chat'].includes(peer.type)) throw failure('execution_failed');
            const title = peer.type === 'user' ? peer.displayName : peer.title;
            const kind = peer.type === 'user' ? 'user' : peer.chatType;
            if (typeof title !== 'string' || [...title].length > 256
                || !['user', 'group', 'supergroup', 'channel', 'gigagroup', 'monoforum', 'community'].includes(kind)) throw failure('execution_failed');
            return Object.freeze({chatId: String(peer.id), kind, title});
        };
        /** Provider failures never propagate credential-bearing objects.
         * @param {Pde_Desk_Telegram_ReadAction} action @returns {Promise<any>} */
        const read = async function (action) {
            if (!client) throw failure('unavailable');
            const current = client;
            const started = revision;
            let value;
            try { value = await action(current); }
            catch (error) {
                if (started !== revision) throw failure('unavailable');
                if (error && typeof error === 'object' && 'code' in error && error.code === 'invalid_input') throw failure('invalid_input');
                throw failure('execution_failed');
            }
            if (started !== revision) throw failure('unavailable');
            return value;
        };
        /** Account-wide contacts only, without a second stored contact list or raw provider output.
         * @param {string} query @param {number} [limit] @returns {Promise<Pde_Desk_Telegram_ContactPage>} */
        this.searchContacts = async function (query, limit = 10) {
            // SDK schemas cannot express trimmed length or well-formed Unicode; enforce locally.
            if (typeof query !== 'string' || !query.isWellFormed() || /\p{Cc}/u.test(query.trim())
                || [...query.trim()].length < 2 || [...query.trim()].length > 100
                || !Number.isSafeInteger(limit) || limit < 1 || limit > 20) throw failure('invalid_input');
            /** @param {string} text @returns {string} */
            const normalize = function (text) { return text.normalize('NFKC').toLowerCase().normalize('NFKC'); };
            const needle = normalize(query.trim());
            const usernameNeedle = needle.startsWith('@') ? needle.slice(1) : needle;
            if (!this.supports('search_contacts')) throw failure('unavailable');
            return read(async current => {
                const values = await current.getContacts();
                if (!Array.isArray(values)) throw failure('execution_failed');
                /** @type {Pde_Desk_Telegram_Identity[]} */
                const contacts = [];
                for (const value of values) {
                    if (!value || typeof value !== 'object' || !('id' in value)
                        || typeof value.id !== 'number' || !Number.isSafeInteger(value.id) || value.id <= 0) throw failure('execution_failed');
                    const user = /** @type {Record<string, unknown>} */ (value);
                    /** @type {{userId: string; firstName?: string; lastName?: string; username?: string}} */
                    const contact = {userId: String(user.id)};
                    for (const key of /** @type {const} */ (['firstName', 'lastName', 'username'])) {
                        const text = user[key];
                        if (text === undefined || text === null) continue;
                        if (typeof text !== 'string' || !text.isWellFormed() || /\p{Cc}/u.test(text)
                            || [...text].length > 256) throw failure('execution_failed');
                        contact[key] = text;
                    }
                    const names = [contact.firstName ?? '', contact.lastName ?? '',
                        [contact.firstName, contact.lastName].filter(Boolean).join(' ')];
                    if (contacts.length < limit && (names.some(name => normalize(name).includes(needle))
                        || (contact.username !== undefined && normalize(contact.username).includes(usernameNeedle))))
                        contacts.push(Object.freeze(contact));
                }
                return {contacts};
            });
        };
        /** @param {string} chatId @returns {Promise<Pde_Desk_Telegram_Chat>} */
        this.getChat = async function (chatId) {
            const id = identifier(chatId);
            return read(async current => {
                const result = chat(await current.getPeer(id));
                if (result.chatId !== chatId) throw failure('execution_failed');
                return result;
            });
        };
        /** Account-wide discovery, including archived and pinned dialogs in provider order.
         * Opaque cursors contain no Telegram access hash and expire with the session or after 64 pages.
         * @param {number} limit @param {string} [cursor] @returns {Promise<Pde_Desk_Telegram_ChatPage>} */
        this.listChats = async function (limit, cursor) {
            if (!Number.isSafeInteger(limit) || limit < 1 || limit > 20) throw failure('invalid_input');
            const offset = cursor === undefined ? {} : cursors.get(cursor);
            if (!offset) throw failure('invalid_input');
            const started = revision;
            const result = await read(async current => {
                /** @type {Pde_Desk_Telegram_Chat[]} */
                const chats = [];
                let last;
                for await (const dialog of current.iterDialogs({...offset, limit, chunkSize: limit, pinned: 'keep', archived: 'keep'})) {
                    chats.push(chat(dialog.peer));
                    last = dialog;
                    if (chats.length >= limit) break;
                }
                /** @type {Pde_Desk_Telegram_ChatPage} */
                const page = {chats};
                if (chats.length === limit && last) {
                    const rawDate = last.lastMessage?.raw.date;
                    if (rawDate !== undefined && (!Number.isSafeInteger(rawDate) || rawDate < 0)) throw failure('execution_failed');
                    // Telegram raw dates are seconds; mtcute's public offsetDate accepts milliseconds.
                    const date = rawDate === undefined ? offset.offsetDate ?? 0 : rawDate * 1000;
                    if (!last.peer.inputPeer || !Number.isSafeInteger(last.raw.topMessage)
                        || last.raw.topMessage < 0 || typeof date !== 'number' || !Number.isSafeInteger(date)
                        || date < 0) throw failure('execution_failed');
                    // Commit only after the provider result has passed the revision check.
                    return {page, offset: {offsetPeer: last.peer.inputPeer, offsetId: last.raw.topMessage, offsetDate: date}};
                }
                return {page};
            });
            if (started !== revision) throw failure('unavailable');
            if (result.offset) {
                const nextCursor = crypto.randomUUID();
                if (cursors.size >= 64) cursors.delete(cursors.keys().next().value);
                cursors.set(nextCursor, result.offset);
                result.page.nextCursor = nextCursor;
            }
            // Optional local assembly sink: no peer identifiers, dates, cursor values or provider objects.
            try {diagnostics?.({operation: 'list_chats', limit, continuation: cursor !== undefined,
                yieldedCount: result.page.chats.length, hasNextCursor: Boolean(result.page.nextCursor)});} catch {}
            return result.page;
        };
        /** @param {string} chatId @param {number} limit @param {string} [beforeMessageId]
         * @returns {Promise<Pde_Desk_Telegram_HistoryPage>} */
        this.getHistory = async function (chatId, limit, beforeMessageId) {
            const id = identifier(chatId);
            const before = beforeMessageId === undefined ? 0 : identifier(beforeMessageId);
            if (before < 0 || before > 2147483647 || !Number.isSafeInteger(limit) || limit < 1 || limit > 10) throw failure('invalid_input');
            return read(async current => {
                const values = await current.getHistory(id, {limit, offset: {id: before, date: 0}});
                if (!Array.isArray(values) || values.length > limit) throw failure('execution_failed');
                const messages = values.map(value => {
                    if (!value || !Number.isSafeInteger(value.id) || value.id <= 0 || value.id > 2147483647
                        || String(value.chat?.id) !== chatId || !(value.date instanceof Date) || !Number.isFinite(value.date.getTime())
                        || typeof value.text !== 'string' || [...value.text].length > 4096
                        || (before && value.id >= before)) throw failure('execution_failed');
                    // Reaction snapshots are intentionally outside the message contract.
                    // Project content fields explicitly, even if the provider has aggregates.
                    return {messageId: String(value.id), chatId, date: value.date.toISOString(), text: value.text};
                });
                for (let index = 1; index < messages.length; index += 1) {
                    if (Number(messages[index].messageId) >= Number(messages[index - 1].messageId)) throw failure('execution_failed');
                }
                /** @type {Pde_Desk_Telegram_HistoryPage} */
                const page = {messages};
                if (messages.length === limit) page.nextBeforeMessageId = messages[messages.length - 1].messageId;
                return page;
            });
        };
        /** Dispatch once in this session. Missing acknowledgment is uncertainty, never a resend instruction.
         * @param {string} chatId @param {string} text @param {Pde_Sdk_Desk_InvocationContext} context
         * @returns {Promise<Pde_Desk_Telegram_SendResult>} */
        this.sendMessage = async function (chatId, text, context) {
            const id = identifier(chatId);
            if (typeof text !== 'string' || text.length === 0 || text.length > 4096) throw failure('invalid_input');
            if (!client || typeof client.sendText !== 'function' || !context || context.signal?.aborted
                || !Number.isSafeInteger(context.deadline) || context.deadline - Date.now() <= 250
                || typeof context.invocationId !== 'string' || !context.invocationId.length) throw failure('unavailable');
            // Never evict accepted invocation IDs within the client lifetime: capacity refuses new effects.
            if (sentInvocations.has(context.invocationId) || sentInvocations.size >= 128) throw failure('unavailable');
            const current = client;
            const started = revision;
            const controller = new AbortController();
            /** @type {Pde_Desk_Telegram_SendResult} */
            const uncertain = {status: 'uncertain', chatId};
            /** @type {Pde_Desk_Telegram_Cancel} */
            let cancel = () => {};
            const cancelled = new Promise(resolve => {cancel = () => {controller.abort(); resolve(uncertain);};});
            /** @returns {void} */
            const onAbort = () => cancel();
            context.signal.addEventListener('abort', onAbort, {once: true});
            controller.signal.addEventListener('abort', () => cancel(), {once: true});
            const timer = setTimeout(cancel, Math.min(30000, context.deadline - Date.now() - 250));
            sends.add(controller);
            sentInvocations.add(context.invocationId);
            try {
                let execution;
                try {
                    // mtcute generates one randomId per call, retained in its serialized transport retries.
                    execution = Promise.resolve(current.sendText(id, text, {abortSignal: controller.signal, disableWebPreview: true}));
                } catch { return uncertain; }
                const completed = execution.then(value => {
                    try {
                    if (controller.signal.aborted || context.signal.aborted || context.deadline <= Date.now() || started !== revision
                        || !value || !Number.isSafeInteger(value.id) || value.id <= 0 || value.id > 2147483647
                        || String(value.chat?.id) !== chatId || value.text !== text) return uncertain;
                    return {status: 'confirmed', chatId, messageId: String(value.id)};
                    } catch { return uncertain; }
                }, () => uncertain);
                return await Promise.race([completed, cancelled]);
            } finally {
                clearTimeout(timer);
                context.signal.removeEventListener('abort', onAbort);
                sends.delete(controller);
            }
        };
        /** @returns {Promise<Pde_Desk_Telegram_Identity>} */
        this.getMe = async function () {
            if (!client) throw failure('unavailable');
            const current = client;
            const started = revision;
            let value;
            try { value = await current.getMe(); }
            catch (error) {
                // Transport failures preserve the client and mtcute's reconnect machinery.
                const text = error && typeof error === 'object' && 'text' in error ? error.text : undefined;
                if (started === revision && ['SESSION_REVOKED', 'SESSION_EXPIRED', 'AUTH_KEY_UNREGISTERED', 'AUTH_KEY_DUPLICATED', 'USER_DEACTIVATED', 'USER_DEACTIVATED_BAN'].includes(String(text))) this.detach();
                throw failure('execution_failed');
            }
            if (started !== revision) throw failure('unavailable');
            if (!value || typeof value !== 'object' || !('id' in value)
                || typeof value.id !== 'number' || !Number.isSafeInteger(value.id) || value.id <= 0) throw failure('execution_failed');
            const user = /** @type {Record<string, unknown>} */ (value);
            /** @type {{userId: string; firstName?: string; lastName?: string; username?: string}} */
            const result = {userId: String(user.id)};
            for (const key of /** @type {const} */ (['firstName', 'lastName', 'username'])) {
                if (user[key] !== undefined && user[key] !== null) {
                    if (typeof user[key] !== 'string' || [...user[key]].length > 256) throw failure('execution_failed');
                    result[key] = user[key];
                }
            }
            return Object.freeze(result);
        };
    }
}
export const __deps__ = Object.freeze({default: Object.freeze({changes: 'Pde_Sdk_Desk_Changes$'})});
