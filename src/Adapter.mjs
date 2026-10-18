// @ts-check

/**
 * @namespace Pde_Desk_Telegram_Adapter
 * @description Implements SDK Desk API v1 for a browser-local Telegram account.
 * @implements {Pde_Sdk_Desk_Adapter}
 */
export default class Adapter {
    /**
     * @param {object} deps
     * @param {Pde_Desk_Telegram_Session} deps.session
     * @param {Pde_Sdk_Desk_Capability} deps.capability
     * @param {Pde_Sdk_Core_Policy} deps.policy
     */
    constructor({session, capability, policy}) {
        const idSchema = {type: 'string', minLength: 1, maxLength: 17};
        const chatSchema = {type: 'object', properties: {chatId: idSchema,
            kind: {type: 'string', enum: ['user', 'group', 'supergroup', 'channel', 'gigagroup', 'monoforum', 'community']},
            title: {type: 'string', maxLength: 256}}, required: ['chatId', 'kind', 'title'], additionalProperties: false};
        const chatRestrictions = {chatId: {forms: ['membership']}};
        const descriptor = capability.normalize({apiVersion: 1, adapterCode: 'telegram', title: 'Telegram',
            description: 'Operates on a Telegram account whose session stays in this browser.', operations: [{
                operationCode: 'get_me', title: 'Get Telegram identity',
                description: 'Returns the current authorized Telegram account identity.',
                inputSchema: {type: 'object', properties: {}, required: [], additionalProperties: false},
                outputSchema: {type: 'object', properties: {
                    userId: {type: 'string', minLength: 1, maxLength: 32},
                    firstName: {type: 'string', maxLength: 256}, lastName: {type: 'string', maxLength: 256},
                    username: {type: 'string', maxLength: 256},
                }, required: ['userId'], additionalProperties: false}, restrictions: {},
            }, {
                operationCode: 'search_contacts', title: 'Search Telegram contacts',
                description: 'Account-wide contact discovery by Unicode name or username substring. Query is 2–100 characters after trimming; optional limit defaults to 10 (maximum 20). Limits do not prevent repeated enumeration. Discovery grants no chat read or send access.',
                inputSchema: {type: 'object', properties: {
                    query: {type: 'string', description: '2–100 Unicode code points after trimming; optional leading @ for usernames.'},
                    limit: {type: 'integer', minimum: 1, maximum: 20},
                }, required: ['query'], additionalProperties: false},
                outputSchema: {type: 'object', properties: {contacts: {type: 'array', maxItems: 20,
                    items: {type: 'object', properties: {
                        userId: {type: 'string', minLength: 1, maxLength: 16},
                        firstName: {type: 'string', maxLength: 256}, lastName: {type: 'string', maxLength: 256},
                        username: {type: 'string', maxLength: 256},
                    }, required: ['userId'], additionalProperties: false},
                }}, required: ['contacts'], additionalProperties: false}, restrictions: {},
            }, {
                operationCode: 'get_chat', title: 'Get Telegram chat', description: 'Returns a chat or private peer by its canonical signed Telegram chatId.',
                inputSchema: {type: 'object', properties: {chatId: idSchema}, required: ['chatId'], additionalProperties: false},
                outputSchema: chatSchema, restrictions: chatRestrictions,
            }, {
                operationCode: 'list_chats', title: 'List Telegram chats',
                description: 'Account-wide discovery including archived and pinned chats in provider order. Granting this operation exposes any chat title and ID; it has no chat membership filter. Cursors expire with the session or after 64 retained pages.',
                inputSchema: {type: 'object', properties: {limit: {type: 'integer', minimum: 1, maximum: 20}, cursor: {type: 'string', minLength: 36, maxLength: 36}}, required: ['limit'], additionalProperties: false},
                outputSchema: {type: 'object', properties: {chats: {type: 'array', items: chatSchema, maxItems: 20}, nextCursor: {type: 'string', minLength: 36, maxLength: 36}}, required: ['chats'], additionalProperties: false}, restrictions: {},
            }, {
                operationCode: 'get_chat_history', title: 'Get Telegram chat history',
                description: 'Returns up to 10 messages in descending ID order. Continue with nextBeforeMessageId; an extra empty page can mark the end. Text only, without raw media, access hashes or reactions. This operation makes no claim about reaction presence or counts.',
                inputSchema: {type: 'object', properties: {chatId: idSchema, limit: {type: 'integer', minimum: 1, maximum: 10}, beforeMessageId: {type: 'string', minLength: 1, maxLength: 10}}, required: ['chatId', 'limit'], additionalProperties: false},
                outputSchema: {type: 'object', properties: {
                    messages: {type: 'array', maxItems: 10, items: {type: 'object', properties: {
                        messageId: {type: 'string', minLength: 1, maxLength: 10}, chatId: idSchema,
                        date: {type: 'string', maxLength: 32}, text: {type: 'string', maxLength: 4096},
                    }, required: ['messageId', 'chatId', 'date', 'text'], additionalProperties: false}},
                    nextBeforeMessageId: {type: 'string', minLength: 1, maxLength: 10},
                }, required: ['messages'], additionalProperties: false}, restrictions: chatRestrictions,
            }, {
                operationCode: 'send_message', title: 'Send Telegram message',
                description: 'Sends plain text once. Confirmed includes a message ID. Uncertain means delivery may have happened: inspect history and never automatically resend. A timeout or lost transport reply is also uncertain. No offline queue. At most 128 send invocations per local session.',
                inputSchema: {type: 'object', properties: {chatId: idSchema, text: {type: 'string', minLength: 1, maxLength: 4096}}, required: ['chatId', 'text'], additionalProperties: false},
                outputSchema: {type: 'object', properties: {status: {type: 'string', enum: ['confirmed', 'uncertain']}, chatId: idSchema,
                    messageId: {type: 'string', minLength: 1, maxLength: 10}}, required: ['status', 'chatId'], additionalProperties: false}, restrictions: chatRestrictions,
            }]});
        /** @returns {Pde_Sdk_Desk_Descriptor} */
        this.describe = function () { return descriptor; };
        /** @param {Pde_Sdk_Desk_ChangeListener} listener @returns {Pde_Sdk_Desk_Unsubscribe} */
        this.subscribe = function (listener) { return session.subscribe(listener); };
        /** @param {string} operationCode @returns {boolean} */
        this.isAvailable = function (operationCode) { return descriptor.operations.some(operation => operation.operationCode === operationCode) && session.supports(operationCode); };
        /** @param {string} code @returns {Pde_Desk_Telegram_Failure} */
        const failure = function (code) { return Object.assign(new Error('Telegram invocation refused.'), {code}); };
        /** @param {Pde_Sdk_Desk_InvocationContext} context @returns {boolean} */
        const active = function (context) {
            return Boolean(context && Number.isSafeInteger(context.deadline) && context.deadline > Date.now()
                && context.signal && !context.signal.aborted);
        };
        /**
         * @param {string} operationCode
         * @param {Record<string, unknown>} input
         * @param {Pde_Sdk_Desk_InvocationContext} context
         * @returns {Promise<Pde_Desk_Telegram_Result>}
         */
        this.invoke = async function (operationCode, input, context) {
            if (!this.isAvailable(operationCode) || !active(context)) throw failure('unavailable');
            const operation = descriptor.operations.find(value => value.operationCode === operationCode);
            try { if (!policy.validateInput(operation.inputSchema, input)) throw failure('invalid_input'); }
            catch { throw failure('invalid_input'); }
            let result;
            try {
                switch (operationCode) {
                    case 'send_message': result = await session.sendMessage(/** @type {string} */ (input.chatId), /** @type {string} */ (input.text), context); break;
                    case 'get_me': result = await session.getMe(); break;
                    case 'search_contacts': result = await session.searchContacts(/** @type {string} */ (input.query), /** @type {number | undefined} */ (input.limit)); break;
                    case 'get_chat': result = await session.getChat(/** @type {string} */ (input.chatId)); break;
                    case 'list_chats': result = await session.listChats(/** @type {number} */ (input.limit), /** @type {string | undefined} */ (input.cursor)); break;
                    case 'get_chat_history': result = await session.getHistory(/** @type {string} */ (input.chatId), /** @type {number} */ (input.limit), /** @type {string | undefined} */ (input.beforeMessageId)); break;
                    default: throw failure('unavailable');
                }
            }
            catch (error) {
                throw failure(error && typeof error === 'object' && 'code' in error && ['unavailable', 'invalid_input'].includes(String(error.code))
                    ? String(error.code) : 'execution_failed');
            }
            if (operationCode === 'send_message' && (!active(context) || !this.isAvailable(operationCode)))
                result = {status: 'uncertain', chatId: /** @type {string} */ (input.chatId)};
            else if (!active(context)) throw failure('unavailable');
            try { if (!policy.validateInput(operation.outputSchema, result)) throw failure('execution_failed'); }
            catch { throw failure('execution_failed'); }
            return result;
        };
    }
}
export const __deps__ = Object.freeze({default: Object.freeze({
    session: 'Pde_Desk_Telegram_Session$', capability: 'Pde_Sdk_Desk_Capability$', policy: 'Pde_Sdk_Core_Policy$',
})});
