// @ts-check

/**
 * @namespace Pde_Desk_Telegram_Service_ResourceConnectionRouter
 * @description Desk-internal Resource Connection to Telegram adapter routing seam.
 */

/**
 * @param {string} code
 * @param {string} message
 * @returns {Error}
 */
function makeError(code, message) {
    return Object.assign(new Error(message), {code});
}

/** @returns {Pde_Desk_Telegram_Service_ResourceConnectionRouter} */
export default function ResourceConnectionRouter() {
    const bindings = new Map();
    const DEFAULT_RESOURCE_CONNECTION = 'telegram:primary';

    /**
     * @param {string} resourceConnection
     * @param {Pde_Desk_Telegram_Resource_Connection_Router_Binding} binding
     * @returns {void}
     */
    const bind = function(resourceConnection, binding) {
        if (typeof resourceConnection !== 'string' || resourceConnection.length === 0) {
            throw makeError('TELEGRAM_RESOURCE_CONNECTION_INVALID', 'Resource Connection must be a non-empty opaque identifier.');
        }
        if (!binding || (binding.kind !== 'user' && binding.kind !== 'bot') || !binding.adapter) {
            throw makeError('TELEGRAM_RESOURCE_CONNECTION_BINDING_INVALID', 'Telegram Resource Connection binding is invalid.');
        }
        if (bindings.has(resourceConnection)) {
            throw makeError('TELEGRAM_RESOURCE_CONNECTION_ALREADY_BOUND', 'Resource Connection is already bound.');
        }
        bindings.set(resourceConnection, Object.freeze({kind: binding.kind, adapter: binding.adapter}));
    };

    /**
     * @param {string|undefined} resourceConnection
     * @param {string} operationId
     * @returns {Pde_Desk_Telegram_Adapter_Any}
     */
    const resolve = function(resourceConnection, operationId) {
        const selected = typeof resourceConnection === 'string' && resourceConnection.length > 0
            ? resourceConnection
            : DEFAULT_RESOURCE_CONNECTION;
        const binding = bindings.get(selected);
        if (!binding) throw makeError('TELEGRAM_RESOURCE_CONNECTION_NOT_CONFIGURED', 'The selected Resource Connection is not configured for Telegram.');
        if (['telegram.contact.list', 'telegram.chat.list', 'telegram.chat.get', 'telegram.chat.search', 'telegram.chat.history', 'telegram.message.get', 'telegram.message.reactions'].includes(operationId) && binding.kind !== 'user') {
            throw makeError('TELEGRAM_CAPABILITY_UNSUPPORTED', 'The selected Telegram Resource Connection does not support this read operation.');
        }
        const method = operationId === 'telegram.account.getMe' ? 'getMe'
            : operationId === 'telegram.contact.list' ? 'getContacts'
                : operationId === 'telegram.chat.list' ? 'listChats'
                    : operationId === 'telegram.chat.get' ? 'getChat'
                        : operationId === 'telegram.chat.search' ? 'searchChats'
                            : operationId === 'telegram.chat.history' ? 'getChatHistory'
                                : operationId === 'telegram.message.get' ? 'getMessage'
                                : operationId === 'telegram.message.reactions' ? 'getMessageReactions'
                                : operationId === 'telegram.message.send' ? 'sendMessage'
                                    : undefined;
        if (!method || typeof binding.adapter[method] !== 'function') {
            throw makeError('TELEGRAM_CAPABILITY_UNSUPPORTED', 'The selected Telegram Resource Connection does not support this operation.');
        }
        return binding.adapter;
    };

    /**
     * @param {string} resourceConnection
     * @returns {void}
     */
    const unbind = function(resourceConnection) {
        bindings.delete(resourceConnection);
    };

    return Object.freeze({bind, resolve, unbind});
}
