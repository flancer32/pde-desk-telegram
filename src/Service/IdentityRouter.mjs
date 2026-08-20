// @ts-check

/**
 * @namespace Alarisa_Dcr_Tool_Telegram_Service_IdentityRouter
 * @description Tool-internal External Identity to Telegram adapter routing seam.
 */

/**
 * @param {string} code
 * @param {string} message
 * @returns {Error}
 */
function makeError(code, message) {
    return Object.assign(new Error(message), {code});
}

/** @returns {Alarisa_Dcr_Tool_Telegram_Service_IdentityRouter} */
export default function IdentityRouter() {
    const bindings = new Map();

    /**
     * @param {string} externalIdentity
     * @param {Alarisa_Dcr_Tool_Telegram_Identity_Router_Binding} binding
     * @returns {void}
     */
    const bind = function(externalIdentity, binding) {
        if (typeof externalIdentity !== 'string' || externalIdentity.length === 0) {
            throw makeError('TELEGRAM_IDENTITY_INVALID', 'External Identity must be a non-empty opaque identifier.');
        }
        if (!binding || (binding.kind !== 'user' && binding.kind !== 'bot') || !binding.adapter) {
            throw makeError('TELEGRAM_IDENTITY_BINDING_INVALID', 'Telegram Identity binding is invalid.');
        }
        if (bindings.has(externalIdentity)) {
            throw makeError('TELEGRAM_IDENTITY_ALREADY_BOUND', 'External Identity is already bound.');
        }
        bindings.set(externalIdentity, Object.freeze({kind: binding.kind, adapter: binding.adapter}));
    };

    /**
     * @param {string|undefined} externalIdentity
     * @param {string} operationId
     * @returns {Alarisa_Dcr_Tool_Telegram_Adapter_Any}
     */
    const resolve = function(externalIdentity, operationId) {
        if (typeof externalIdentity !== 'string' || externalIdentity.length === 0) {
            throw makeError('TELEGRAM_EXTERNAL_IDENTITY_REQUIRED', 'A selected External Identity is required.');
        }
        const binding = bindings.get(externalIdentity);
        if (!binding) throw makeError('TELEGRAM_EXTERNAL_IDENTITY_NOT_CONFIGURED', 'The selected External Identity is not configured for Telegram.');
        const method = operationId === 'telegram.account.getMe' ? 'getMe' : operationId === 'telegram.message.send' ? 'sendMessage' : undefined;
        if (!method || typeof binding.adapter[method] !== 'function') {
            throw makeError('TELEGRAM_CAPABILITY_UNSUPPORTED', 'The selected Telegram Identity does not support this operation.');
        }
        return binding.adapter;
    };

    /**
     * @param {string} externalIdentity
     * @returns {void}
     */
    const unbind = function(externalIdentity) {
        bindings.delete(externalIdentity);
    };

    return Object.freeze({bind, resolve, unbind});
}
