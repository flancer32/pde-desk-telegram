// @ts-check
import {authorize} from './authorization.mjs';
import {createAttemptId, createDiagnostic, safeCode, safeErrorSummary} from './diagnostics.mjs';

/** @typedef {{remote?:boolean,user?:any,close: () => Promise<void>, logout: () => Promise<void>}} Connection */
/**
 * Own the client and origin lock until teardown. Cancellation also works during interactive login.
 * @param {object} options
 * @param {Pde_Desk_Telegram_Session} options.session
 * @param {{apiId: number, apiHash: string, phone: string}|undefined} options.config
 * @param {Parameters<typeof authorize>[2]} options.ui
 * @param {LockManager} [options.locks]
 * @param {AbortSignal} [options.signal]
 * @param {boolean} [options.silent] Do not prompt for new credentials during restoration.
 * @param {(config: {apiId: number, apiHash: string}, diagnostic?: (stage: string, details?: Record<string, string | number | boolean | undefined>, level?: 'info'|'warn'|'error') => void) => Promise<import('@mtcute/web').TelegramClient>} [options.createClient]
 * @param {(stage: string, details?: Record<string, string | number | boolean | undefined>, level?: 'info'|'warn'|'error') => void} [options.diagnostic]
 * @param {string} [options.attempt]
 * @returns {Promise<Connection>}
 */
export async function connect({session, config, ui, locks = globalThis.navigator?.locks, signal, silent = false, createClient = browserClient,
    diagnostic, attempt = createAttemptId()}) {
    const log = diagnostic ?? createDiagnostic(attempt);
    /** @param {string} [code] */
    const failure = (code = 'unavailable') => Object.assign(new Error('Telegram browser setup unavailable.'), {code: safeCode(code)});
    const logError = (stage, error, code = undefined) => {
        const summary = safeErrorSummary(error);
        const fallback = stage === 'auth: failed' ? 'authorization_failed'
            : stage === 'connect: failed' ? 'connection_failed' : 'unknown';
        log(stage, {category: code ?? (summary.code === 'unknown' ? fallback : summary.code), errorClass: summary.errorClass}, 'error');
    };
    log('lock: checking', {available: Boolean(locks)});
    await session.discoverOwner?.();
    if (session.isRemote?.()) {
        const joined=await session.joinConnection();
        ui.connected(joined.user);
        log('session: joined', {phase:'shared_resource_owner'});
        return joined;
    }
    if (!locks) { log('lock: unavailable', {category: 'lock_unavailable'}, 'warn'); throw failure(); }
    if (session.isReady()) { log('lock: refused', {category: 'session_already_attached'}, 'warn'); throw failure(); }
    if (signal?.aborted) { log('connect: cancelled', {category: 'cancelled'}, 'warn'); throw failure('cancelled'); }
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
        log('connect: cancelled', {category: 'cancelled'}, 'warn');
        controller.abort();
        if (attached) {session.detach(); attached = false;}
        release(); rejectCancelled(failure('cancelled'));
    };
    signal?.addEventListener('abort', cancel, {once: true});
    log('lock: requesting');
    const task = locks.request('pde-telegram-desk', {ifAvailable: true}, async lock => {
        if (!lock) {
            log('lock: unavailable', {category: 'lock_unavailable'}, 'warn');
            if (typeof session.waitForOwner === 'function') {
                await session.waitForOwner(controller.signal);
                if (session.isRemote?.()) {const joined=await session.joinConnection();ui.connected(joined.user);resolveReady(joined);return;}
            }
            throw failure();
        }
        log('lock: acquired');
        session.claimOwner?.();
        /** @type {import('@mtcute/web').TelegramClient | undefined} */ let client;
        try {
            if (controller.signal.aborted) throw failure('cancelled');
            if (!config) throw failure('invalid_credentials');
            log('client: creating');
            try {client = await createClient(config, log);} catch (error) {
                logError('client: creation_failed', error, safeErrorSummary(error).code === 'unknown' ? 'client_construction_failed' : undefined);
                throw failure();
            }
            log('client: created');
            controller.signal.throwIfAborted();
            // Racing the whole flow covers library calls and any pending human input.
            const callbacks = {
                ...ui,
                allowInteractive: !silent,
                ask: async (step, initial, challengeSignal) => {
                    log('auth: challenge_requested', {challenge: step});
                    if (silent) throw failure('telegram_challenge_unsupported');
                    return ui.ask(step, initial, challengeSignal);
                },
            };
            log('auth: starting', {mode: silent ? 'session_restore' : 'interactive'});
            try {await Promise.race([authorize(client, config, callbacks, controller.signal, log), cancelled]);} catch (error) {
                logError('auth: failed', error, controller.signal.aborted ? 'cancelled' : undefined);
                throw failure(controller.signal.aborted ? 'cancelled' : 'unavailable');
            }
            controller.signal.throwIfAborted();
            try {session.attach(client); attached = true;} catch (error) {
                logError('session: attach_failed', error, 'session_attach_failed');
                throw failure();
            }
            log('session: attached', {phase: 'session_finalization'});
            log('connect: established', {session: 'attached'});
            let closing = false;
            /** @returns {Promise<void>} */
            const close = async () => {
                closing = true;
                if (attached) {session.detach(); attached = false;}
                release(); rejectCancelled(failure('cancelled'));
                try {await task;} catch (error) {logError('connect: close_failed', error, 'connection_closed'); throw failure();}
                log('connect: closed', {category: 'connection_closed'});
            };
            const logout=async()=>{
                if (closing || !client || !attached) throw failure();
                closing = true;
                session.detach(); attached = false;
                try {await Promise.race([client.logOut(), cancelled]);} catch {throw failure('execution_failed');}
                finally {await close();}
            };
            session.setRemoteActions?.({close,logout});
            resolveReady(Object.freeze({remote:false,close,logout}));
            await stopped;
        } finally {
            if (attached) {session.detach(); attached = false;} else session.releaseOwner?.();
            await client?.destroy();
        }
    });
    void task.catch(error => {
        if (!controller.signal.aborted) logError('connect: failed', error,
            safeErrorSummary(error).code === 'unknown' ? 'unknown' : undefined);
        rejectReady(failure(controller.signal.aborted ? 'cancelled' : 'unavailable'));
    })
        .finally(() => signal?.removeEventListener('abort', cancel));
    return ready;
}

/** @param {{apiId: number, apiHash: string}} config @param {(stage: string, details?: Record<string, string | number | boolean | undefined>, level?: 'info'|'warn'|'error') => void} [diagnostic] @returns {Promise<import('@mtcute/web').TelegramClient>} */
async function browserClient(config, diagnostic) {
    if (!globalThis.crypto?.subtle || !globalThis.indexedDB) throw Object.assign(new Error('Browser APIs unavailable.'), {code: 'browser_api_unavailable'});
    if (!Number.isSafeInteger(config.apiId) || config.apiId <= 0 || !/^[a-f0-9]{32}$/i.test(config.apiHash))
        throw Object.assign(new Error('Application configuration invalid.'), {code: 'invalid_credentials'});
    const bundle=import.meta.url.startsWith('file:')?'../vendor/Mtcute.mjs':'/own/vendor/Mtcute.mjs';
    diagnostic?.('mtcute: importing');
    let TelegramClient;
    try {({TelegramClient} = await import(bundle));} catch (error) {
        diagnostic?.('mtcute: import_failed', {category: 'module_import_failed', errorClass: safeErrorSummary(error).errorClass}, 'error');
        throw Object.assign(new Error('Telegram browser module could not be loaded.'), {code: 'module_import_failed'});
    }
    diagnostic?.('mtcute: imported');
    try {
        return /** @type {import('@mtcute/web').TelegramClient} */ (/** @type {unknown} */ (createMtcuteClient(TelegramClient, config)));
    } catch (error) {
        diagnostic?.('client: construction_failed', {category: 'client_construction_failed', errorClass: safeErrorSummary(error).errorClass}, 'error');
        throw Object.assign(new Error('Telegram browser client could not be constructed.'), {code: 'client_construction_failed'});
    }
}

/** @param {new (params: object) => {withParams(params: {maxRetryCount:number,floodSleepThreshold:number}):unknown}} TelegramClient @param {{apiId:number,apiHash:string}} config */
export function createMtcuteClient(TelegramClient, config) {
    return new TelegramClient({apiId: config.apiId, apiHash: config.apiHash,
        storage: 'pde-telegram-desk', disableUpdates: true, logLevel: 0})
        .withParams({maxRetryCount:2, floodSleepThreshold:0});
}
