// @ts-check
import {authorize} from './authorization.mjs';

/** @typedef {{close: () => Promise<void>, logout: () => Promise<void>}} Connection */
/**
 * Own the client and origin lock until teardown. Cancellation also works during interactive login.
 * @param {object} options
 * @param {Pde_Desk_Telegram_Session} options.session
 * @param {{apiId: number, apiHash: string, phone: string}} options.config
 * @param {Parameters<typeof authorize>[2]} options.ui
 * @param {LockManager} [options.locks]
 * @param {AbortSignal} [options.signal]
 * @param {boolean} [options.silent] Do not prompt for new credentials during restoration.
 * @param {(config: {apiId: number, apiHash: string}) => Promise<import('@mtcute/web').TelegramClient>} [options.createClient]
 * @returns {Promise<Connection>}
 */
export async function connect({session, config, ui, locks = globalThis.navigator?.locks, signal, silent = false, createClient = browserClient}) {
    /** @param {string} [code] */
    const failure = (code = 'unavailable') => Object.assign(new Error('Telegram browser setup unavailable.'), {code});
    if (!locks || session.isReady()) throw failure();
    if (signal?.aborted) throw failure('cancelled');
    /** @type {(value: Connection) => void} */ let resolveReady;
    /** @type {(error: Error) => void} */ let rejectReady;
    const ready = new Promise((resolve, reject) => {resolveReady = resolve; rejectReady = reject;});
    /** @type {() => void} */ let release;
    const stopped = new Promise(resolve => {release = () => resolve(undefined);});
    const controller = new AbortController();
    /** @type {(error: Error) => void} */ let rejectCancelled;
    const cancelled = new Promise((resolve, reject) => {rejectCancelled = reject;});
    void cancelled.catch(() => {});
    let attached = false;
    const cancel = () => {
        controller.abort();
        if (attached) {session.detach(); attached = false;}
        release(); rejectCancelled(failure('cancelled'));
    };
    signal?.addEventListener('abort', cancel, {once: true});
    const task = locks.request('pde-telegram-desk', {ifAvailable: true}, async lock => {
        if (!lock) throw failure();
        /** @type {import('@mtcute/web').TelegramClient | undefined} */ let client;
        try {
            if (controller.signal.aborted) throw failure('cancelled');
            client = await createClient(config);
            controller.signal.throwIfAborted();
            // Racing the whole flow covers library calls and any pending human input.
            const callbacks = silent ? {...ui,ask:async()=>{throw failure('unavailable');}} : ui;
            await Promise.race([authorize(client, config, callbacks, controller.signal), cancelled]);
            controller.signal.throwIfAborted();
            session.attach(client); attached = true;
            let closing = false;
            /** @returns {Promise<void>} */
            const close = async () => {
                closing = true;
                if (attached) {session.detach(); attached = false;}
                release(); rejectCancelled(failure('cancelled'));
                try {await task;} catch {throw failure();}
            };
            resolveReady(Object.freeze({close, async logout() {
                if (closing || !client || !attached) throw failure();
                closing = true;
                session.detach(); attached = false;
                try {await Promise.race([client.logOut(), cancelled]);} catch {throw failure('execution_failed');}
                finally {await close();}
            }}));
            await stopped;
        } finally {
            if (attached) {session.detach(); attached = false;}
            await client?.destroy();
        }
    });
    void task.catch(() => rejectReady(failure(controller.signal.aborted ? 'cancelled' : 'unavailable')))
        .finally(() => signal?.removeEventListener('abort', cancel));
    return ready;
}

/** @param {{apiId: number, apiHash: string}} config @returns {Promise<import('@mtcute/web').TelegramClient>} */
async function browserClient(config) {
    if (!globalThis.crypto?.subtle || !globalThis.indexedDB) throw new Error('Browser APIs unavailable.');
    if (!Number.isSafeInteger(config.apiId) || config.apiId <= 0 || !/^[a-f0-9]{32}$/i.test(config.apiHash))
        throw new Error('Application configuration invalid.');
    const bundle='./Mtcute.mjs';
    const {TelegramClient} = await import(bundle);
    return /** @type {import('@mtcute/web').TelegramClient} */ (/** @type {unknown} */ (new TelegramClient({apiId: config.apiId, apiHash: config.apiHash,
        storage: 'pde-telegram-desk', disableUpdates: true, logLevel: 0})));
}
