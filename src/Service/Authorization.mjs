// @ts-check

/**
 * @namespace Pde_Desk_Telegram_Service_Authorization
 * @description Owner-bound QR authorization state, safe snapshots, and QR rendering.
 */

const MAX_PASSWORD_LENGTH = 1024;
const TERMINAL_STATES = new Set(['ready', 'failed', 'expired', 'cancelled']);

/** @param {string} code @param {string} message @returns {Error} */
function error(code, message) { return Object.assign(new Error(message), {code}); }

/** @param {unknown} value @returns {string} */
function safeCode(value) {
    const source = value && typeof value === 'object' ? /** @type {Record<string, unknown>} */ (value) : {};
    return typeof source.code === 'string' && /^[A-Z0-9_]+$/.test(source.code)
        ? source.code
        : 'TELEGRAM_AUTHORIZATION_FAILED';
}

/** @param {unknown} value @returns {object|undefined} */
function safeIdentity(value) {
    if (!value || typeof value !== 'object') return undefined;
    const source = /** @type {Record<string, unknown>} */ (value);
    const result = {};
    for (const key of ['userId', 'username', 'firstName', 'lastName']) {
        if (typeof source[key] === 'string') result[key] = source[key];
    }
    return Object.keys(result).length > 0 ? Object.freeze(result) : undefined;
}

/**
 * @param {object} deps
 * @param {Pde_Desk_Telegram_Adapter_Tdlib} deps.adapter
 * @param {any} deps.qrEncoder
 * @param {Pde_Desk_Telegram_Config} deps.config
 * @param {TeqFw_Log_Provider} deps.logger
 * @returns {Pde_Desk_Telegram_Service_Authorization}
 */
export default function Authorization({adapter, qrEncoder, config, logger}) {
    const log = logger.forSource('Pde_Desk_Telegram_Service_Authorization');
    /** @type {any} */
    let active;
    let sequence = 0;

    /** @param {any} flow @returns {object} */
    const snapshot = function(flow) {
        const result = {state: flow.state, qrRevision: flow.qrRevision};
        if (flow.identity) result.identity = flow.identity;
        if (flow.error) result.error = flow.error;
        return Object.freeze(result);
    };

    /** @param {any} flow */
    const publish = function(flow) {
        const value = snapshot(flow);
        for (const listener of [...flow.listeners]) {
            try { listener(value); } catch { flow.listeners.delete(listener); }
        }
    };

    /** @param {any} flow @param {string} state @param {object=} details */
    const update = function(flow, state, details = {}) {
        if (active !== flow) return;
        flow.state = state;
        if (state !== 'qr_ready') flow.link = undefined;
        if (details.identity) flow.identity = safeIdentity(details.identity);
        if (details.error) flow.error = Object.freeze({code: safeCode(details.error)});
        if (state === 'qr_ready') {
            flow.link = details.link;
            flow.qrRevision += 1;
        }
        if (TERMINAL_STATES.has(state) && flow.ttlTimer) {
            clearTimeout(flow.ttlTimer);
            flow.ttlTimer = undefined;
        }
        publish(flow);
        if (TERMINAL_STATES.has(state)) scheduleCleanup(flow);
    };

    /** @param {any} flow */
    const scheduleCleanup = function(flow) {
        if (flow.cleanupTimer) return;
        flow.cleanupTimer = setTimeout(function() {
            for (const listener of [...flow.listeners]) {
                try { listener(Object.freeze({state: 'expired', qrRevision: flow.qrRevision, error: {code: 'TELEGRAM_AUTHORIZATION_EXPIRED'}})); } catch {}
            }
            flow.listeners.clear();
            if (active === flow) active = undefined;
        }, 10000);
        flow.cleanupTimer.unref?.();
    };

    /** @param {any} flow */
    const expire = function(flow) {
        if (active !== flow || TERMINAL_STATES.has(flow.state)) return;
        adapter.cancelAuthorization();
        update(flow, 'expired', {error: {code: 'TELEGRAM_AUTHORIZATION_EXPIRED'}});
    };

    /** @param {string} ownerKey @returns {Promise<object>} */
    const start = async function(ownerKey) {
        if (typeof ownerKey !== 'string' || ownerKey.length === 0) throw error('PERSON_SESSION_REQUIRED', 'A Person session is required.');
        if (active) {
            adapter.cancelAuthorization();
            update(active, 'cancelled', {error: {code: 'TELEGRAM_AUTHORIZATION_REPLACED'}});
        }
        const flow = {
            id: ++sequence,
            ownerKey,
            state: 'starting',
            qrRevision: 0,
            link: undefined,
            identity: undefined,
            error: undefined,
            listeners: new Set(),
            cleanupTimer: undefined,
            ttlTimer: undefined,
        };
        active = flow;
        flow.ttlTimer = setTimeout(() => expire(flow), (config.authorizationTtlSeconds ?? 300) * 1000);
        flow.ttlTimer.unref?.();
        try {
            await adapter.startQrAuthorization({onState: async (value) => {
                const source = /** @type {Record<string, unknown>} */ (value);
                if (source.state === 'qr_ready') update(flow, 'qr_ready', {link: source.link});
                else if (source.state === 'password_required') update(flow, 'password_required');
                else if (source.state === 'ready') update(flow, 'ready', {identity: source.identity});
                else update(flow, 'failed', {error: source.error});
            }});
        } catch (cause) {
            update(flow, 'failed', {error: cause});
        }
        return snapshot(flow);
    };

    /** @param {string} ownerKey @returns {object} */
    const get = function(ownerKey) {
        if (active && active.ownerKey === ownerKey) return snapshot(active);
        return Object.freeze({state: 'idle', qrRevision: 0});
    };

    /** @param {string} ownerKey @param {(value: object) => void} listener @returns {() => void} */
    const subscribe = function(ownerKey, listener) {
        if (active && active.ownerKey !== ownerKey) throw error('TELEGRAM_AUTHORIZATION_BUSY', 'Another Person session owns the active Telegram authorization flow.');
        const flow = active;
        if (!flow) {
            listener(Object.freeze({state: 'idle', qrRevision: 0}));
            return () => {};
        }
        flow.listeners.add(listener);
        listener(snapshot(flow));
        return () => flow.listeners.delete(listener);
    };

    /** @param {string} ownerKey @returns {Promise<Buffer>} */
    const qr = async function(ownerKey) {
        if (!active || active.ownerKey !== ownerKey || active.state !== 'qr_ready' || typeof active.link !== 'string') throw error('TELEGRAM_QR_NOT_READY', 'A current Telegram QR image is not available.');
        return /** @type {Buffer} */ (await qrEncoder.toBuffer(active.link, {type: 'png', width: 320, margin: 1, errorCorrectionLevel: 'M'}));
    };

    /** @param {string} ownerKey @param {string} password @returns {Promise<object>} */
    const submitPassword = async function(ownerKey, password) {
        if (!active || active.ownerKey !== ownerKey || active.state !== 'password_required') throw error('TELEGRAM_PASSWORD_NOT_EXPECTED', 'Telegram is not waiting for a 2FA password.');
        if (typeof password !== 'string' || password.length === 0 || password.length > MAX_PASSWORD_LENGTH) throw error('TELEGRAM_PASSWORD_INVALID', 'The 2FA password is invalid.');
        const result = await adapter.submitAuthorizationPassword(password);
        publish(active);
        return Object.freeze({accepted: result.accepted, ...(result.accepted ? {} : {error: {code: safeCode(result.error)}})});
    };

    /** @param {string} ownerKey @returns {void} */
    const cancel = function(ownerKey) {
        if (!active || active.ownerKey !== ownerKey) return;
        adapter.cancelAuthorization();
        update(active, 'cancelled', {error: {code: 'TELEGRAM_AUTHORIZATION_CANCELLED'}});
    };

    /** @returns {void} */
    const shutdown = function() {
        if (active) {
            adapter.cancelAuthorization();
            update(active, 'cancelled', {error: {code: 'TELEGRAM_AUTHORIZATION_SHUTDOWN'}});
        }
        if (active?.ttlTimer) clearTimeout(active.ttlTimer);
        log.info('Telegram authorization service stopped', {active: Boolean(active)});
    };

    return Object.freeze({start, get, subscribe, qr, submitPassword, cancel, shutdown});
}

export const __deps__ = Object.freeze({
    default: Object.freeze({
        adapter: 'Pde_Desk_Telegram_Adapter_Tdlib$',
        qrEncoder: 'npm:qrcode',
        config: 'Pde_Desk_Telegram_Config$',
        logger: 'TeqFw_Log_Provider$',
    }),
});
