/** @namespace Pde_Desk_Telegram_Web_app_connect
 * @description Creates Telegram browser connections from injected helpers.
 */
// @ts-check

/** @typedef {{remote?:boolean,user?:any,close: () => Promise<void>, logout: () => Promise<void>}} Connection */

/** @param {{authorize:any,createAttemptId:()=>string,createDiagnostic:any,safeCode:any,safeErrorSummary:any,telegramClientProvider:{resolve:()=>Promise<any>},ownerHandoffTimeoutMs?:number}} deps @returns {(options:any)=>Promise<Connection>} */
export default function Connect({authorize, createAttemptId, createDiagnostic, safeCode, safeErrorSummary, telegramClientProvider, installationId, ownerHandoffTimeoutMs=30_000}) {
return async function connect({session, config, ui, locks = globalThis.navigator?.locks, signal, silent = false, createClient = (config, diagnostic) => browserClient(config, diagnostic, telegramClientProvider, safeErrorSummary, installationId),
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
    /** @type {(error: Error) => void} */ let rejectAbort;
    const aborted = new Promise((resolve,reject) => {rejectAbort=reject;});
    void aborted.catch(()=>{});
    let attached = false;
    const cancel = () => {
        log('connect: cancelled', {category: 'cancelled'}, 'warn');
        controller.abort();
        if (attached) {session.detach({deferRelease: true}); attached = false;}
        release(); rejectCancelled(failure('cancelled')); rejectAbort(failure('cancelled'));
    };
    signal?.addEventListener('abort', cancel, {once: true});
    log('lock: requesting');
    let handoffTimer;
    /** @type {(() => void)|undefined} */ let abortHandoffWait;
    const queueForHandoff=Boolean(session.consumeOwnerHandoff?.());
    const handoffController=queueForHandoff?new AbortController():null;
    if(handoffController){
        abortHandoffWait=()=>handoffController.abort();
        controller.signal.addEventListener('abort',abortHandoffWait,{once:true});
        handoffTimer=setTimeout(()=>handoffController.abort(),ownerHandoffTimeoutMs);
    }
    const clearHandoffWait=()=>{
        if(handoffTimer)clearTimeout(handoffTimer);
        if(abortHandoffWait)controller.signal.removeEventListener('abort',abortHandoffWait);
    };
    const lockOptions=handoffController?{signal:handoffController.signal}:{ifAvailable:true};
    const task = locks.request('pde-telegram-desk', lockOptions, async lock => {
        clearHandoffWait();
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
                if (attached) {session.detach({deferRelease: true}); attached = false;}
                release(); rejectCancelled(failure('cancelled'));
                try {await task;} catch (error) {logError('connect: close_failed', error, 'connection_closed'); throw failure();}
                log('connect: closed', {category: 'connection_closed'});
            };
            const logout=async()=>{
                if (closing || !client || !attached) throw failure();
                closing = true;
                session.detach({deferRelease: true}); attached = false;
                try {await Promise.race([client.logOut(), aborted]);}
                catch(error) {
                    const value=/** @type {{code?:unknown,text?:unknown}} */ (error);
                    if (value?.code !== 401 || !['AUTH_KEY_UNREGISTERED','SESSION_REVOKED'].includes(String(value?.text))) throw failure('execution_failed');
                    log('disconnect: already_invalid');
                }
                finally {await close();}
            };
            session.setRemoteActions?.({close,logout});
            resolveReady(Object.freeze({remote:false,close,logout}));
            await stopped;
        } finally {
            if (attached) {session.detach({deferRelease: true}); attached = false;}
            try {await client?.destroy();}
            finally {
                session.releaseOwner?.();
            }
        }
    });
    void task.catch(error => {
        clearHandoffWait();
        if (!controller.signal.aborted) logError('connect: failed', error,
            safeErrorSummary(error).code === 'unknown' ? 'unknown' : undefined);
        rejectReady(failure(controller.signal.aborted ? 'cancelled' : 'unavailable'));
    })
        .finally(() => signal?.removeEventListener('abort', cancel));
    return ready;
}

/** @param {{apiId: number, apiHash: string}} config @param {((stage: string, details?: Record<string, string | number | boolean | undefined>, level?: 'info'|'warn'|'error') => void)|undefined} diagnostic @param {{resolve:()=>Promise<any>}} telegramClientProvider @param {any} safeErrorSummary @returns {Promise<import('@mtcute/web').TelegramClient>} */
async function browserClient(config, diagnostic, telegramClientProvider, safeErrorSummary, installationId) {
    if (!globalThis.crypto?.subtle || !globalThis.indexedDB) throw Object.assign(new Error('Browser APIs unavailable.'), {code: 'browser_api_unavailable'});
    if (!Number.isSafeInteger(config.apiId) || config.apiId <= 0 || !/^[a-f0-9]{32}$/i.test(config.apiHash))
        throw Object.assign(new Error('Application configuration invalid.'), {code: 'invalid_credentials'});
    diagnostic?.('mtcute: importing');
    let TelegramClient;
    try {TelegramClient = await telegramClientProvider.resolve();} catch (error) {
        diagnostic?.('mtcute: import_failed', {category:'module_import_failed',errorClass:safeErrorSummary(error).errorClass}, 'error');
        throw Object.assign(new Error('Telegram browser module could not be loaded.'), {code:'module_import_failed'});
    }
    diagnostic?.('mtcute: imported');
    try {
        return /** @type {import('@mtcute/web').TelegramClient} */ (/** @type {unknown} */ (createMtcuteClient(TelegramClient, config, deviceModel(globalThis.location.hostname, await installationId()))));
    } catch (error) {
        diagnostic?.('client: construction_failed', {category: 'client_construction_failed', errorClass: safeErrorSummary(error).errorClass}, 'error');
        throw Object.assign(new Error('Telegram browser client could not be constructed.'), {code: 'client_construction_failed'});
    }
}

}

/** @param {string} hostname @param {string} id */
export function deviceModel(hostname, id) {return `${hostname} ${id}`;}

/** @param {new (params: object) => {withParams(params: {maxRetryCount:number,floodSleepThreshold:number}):unknown}} TelegramClient @param {{apiId:number,apiHash:string}} config @param {string} [hostname] */
export function createMtcuteClient(TelegramClient, config, hostname = globalThis.location.hostname) {
    return new TelegramClient({apiId: config.apiId, apiHash: config.apiHash,
        storage: 'pde-telegram-desk', updates: false, logLevel: 0,
        initConnectionOptions: {deviceModel: hostname}})
        .withParams({maxRetryCount:2, floodSleepThreshold:0});
}

export const __deps__ = Object.freeze({default:Object.freeze({
    installationId:'Pde_Desk_Telegram_Web_app_preferences__installationId',
    authorize:'Pde_Desk_Telegram_Web_app_authorization$',
    createAttemptId:'Pde_Desk_Telegram_Web_app_diagnostics__createAttemptId',
    createDiagnostic:'Pde_Desk_Telegram_Web_app_diagnostics__createDiagnostic',
    safeCode:'Pde_Desk_Telegram_Web_app_diagnostics__safeCode',
    safeErrorSummary:'Pde_Desk_Telegram_Web_app_diagnostics__safeErrorSummary',
    telegramClientProvider:'~npm:@mtcute/web__TelegramClient',
})});
