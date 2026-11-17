// @ts-check
import {isSupportedDeliveryType} from './CodeDelivery.mjs';
import {safeErrorSummary} from './diagnostics.mjs';

/** @typedef {{type: string, nextType: string, timeout: number, beginning?: string}} CodeChallenge */
/** @typedef {'qr' | 'phone'} LoginMethod */

/**
 * Restore an existing session, or authorize with QR by default and phone as an alternative.
 * @param {import('@mtcute/web').TelegramClient} client
 * @param {{phone: string}} config
 * @param {{ask: (step: string, initial?: string, signal?: AbortSignal) => Promise<string>, status: (message: string) => void, feedback: (message: string) => void, connected: (user: any) => void, allowInteractive?: boolean, codeChallenge?: (challenge: CodeChallenge, resend: () => Promise<void>, requestNew: () => Promise<void>) => void, codeWorking?: (working: boolean) => void, codeInvalidated?: (requestNew: () => Promise<void>) => void, challengeUnsupported?: (message: string) => void, rateLimited?: (seconds: number) => void, setMethodSwitch?: (callback: (() => void) | null) => void, qrStarted?: () => void, qrCode?: (url: string, expires: Date) => Promise<void> | void, qrScanned?: () => void, qrCleared?: () => void, qrPassword?: () => void}} ui
 * @param {AbortSignal} [signal]
 * @param {(stage: string, details?: Record<string, string | number | boolean | undefined>, level?: 'info'|'warn'|'error') => void} [diagnostic]
 */
export async function authorize(client, config, ui, signal, diagnostic = () => {}) {
    ui.status('Restoring browser session…');
    signal?.throwIfAborted();

    let user;
    let needsPassword = false;
    try {
        user = await client.getMe();
    } catch (error) {
        const code = errorCode(error);
        if (code === 'SESSION_PASSWORD_NEEDED') needsPassword = true;
        else if (code === 'SESSION_REVOKED' || code === 'USER_DEACTIVATED' || code === 'USER_DEACTIVATED_BAN') {
            await client.logOut?.().catch(() => {});
        } else if (code !== 'AUTH_KEY_UNREGISTERED') {
            throw error;
        }
    }
    if (user) {
        signal?.throwIfAborted();
        await client.notifyLoggedIn(user.raw);
        signal?.throwIfAborted();
        ui.status('Retrieving current Telegram user…');
        ui.connected(user);
        diagnostic('auth: authorized', {phase: 'session_restore'});
        return;
    }
    if (ui.allowInteractive === false && !needsPassword) throw Object.assign(new Error('No authorized Telegram session is available.'), {text: 'AUTH_KEY_UNREGISTERED'});

    /** @type {LoginMethod} */ let method = 'qr';
    while (!user && !needsPassword) {
        const currentMethod = method;
        const attempt = new AbortController();
        const onAbort = () => attempt.abort(signal?.reason);
        signal?.addEventListener('abort', onAbort, {once: true});
        const switchTo = /** @type {LoginMethod} */ (currentMethod === 'qr' ? 'phone' : 'qr');
        ui.setMethodSwitch?.(() => attempt.abort(Object.assign(new Error('Login method changed.'), {text: 'AUTH_METHOD_SWITCHED'})));
        try {
            attempt.signal.throwIfAborted();
            if (currentMethod === 'qr') {
                diagnostic('auth: qr_started', {phase: 'qr_token_exchange'});
                ui.qrStarted?.();
                ui.status('Prepare to scan this QR code with Telegram on your phone.');
                let rendering = Promise.resolve();
                const phase = {value: 'qr_token_exchange'};
                const restoreCalls = instrumentQrCalls(client, phase, diagnostic);
                try {
                    user = await client.signInQr({
                        onUrlUpdated(url, expires) {
                            diagnostic('auth: qr_token_issued', {phase: 'qr_token_exchange'});
                            rendering = Promise.resolve(ui.qrCode?.(url, expires));
                            void rendering.catch(() => {
                                if (!attempt.signal.aborted) attempt.abort(Object.assign(new Error('QR rendering failed.'), {text: 'QR_RENDER_FAILED'}));
                            });
                        },
                        onQrScanned: () => {
                            phase.value = 'qr_session_finalization';
                            diagnostic('auth: qr_scanned', {phase: 'qr_session_finalization'});
                            ui.qrScanned?.();
                        },
                        password: async () => {
                            phase.value = 'qr_password_challenge';
                            diagnostic('auth: qr_password_requested', {phase: phase.value});
                            ui.qrPassword?.();
                            const password = await ask(ui, 'password', undefined, attempt.signal);
                            diagnostic('auth: qr_password_submitted', {phase: 'qr_password_verification'});
                            phase.value = 'qr_password_verification';
                            return password;
                        },
                        invalidPasswordCallback: () => {
                            diagnostic('auth: qr_password_rejected', {phase: 'qr_password_verification', category: 'telegram_password_invalid'}, 'warn');
                            ui.feedback('Telegram rejected that two-step verification password. Check the cloud password and enter it again; the QR session is still active.');
                        },
                        abortSignal: attempt.signal,
                    });
                    await rendering;
                    diagnostic('auth: qr_completed', {phase: 'session_finalization'});
                } catch (error) {
                    if (errorCode(attempt.signal.reason) !== 'AUTH_METHOD_SWITCHED' && !attempt.signal.aborted) {
                        const summary = safeErrorSummary(error);
                        diagnostic('auth: qr_failed', {phase: phase.value, category: summary.code, errorClass: summary.errorClass}, 'error');
                        ui.feedback(qrFailureMessage(error, phase.value));
                    }
                    throw error;
                } finally {
                    restoreCalls();
                }
            } else {
                ({user, needsPassword} = await authorizeByPhone(client, config, ui, attempt.signal));
            }
        } catch (error) {
            if (errorCode(attempt.signal.reason) === 'AUTH_METHOD_SWITCHED') {
                method = switchTo;
                continue;
            }
            if (errorCode(attempt.signal.reason) === 'QR_RENDER_FAILED') ui.feedback(errorMessage(attempt.signal.reason));
            throw attempt.signal.aborted && attempt.signal.reason instanceof Error && errorCode(attempt.signal.reason) === 'QR_RENDER_FAILED'
                ? attempt.signal.reason : error;
        } finally {
            signal?.removeEventListener('abort', onAbort);
            ui.setMethodSwitch?.(null);
            if (currentMethod === 'qr') ui.qrCleared?.();
        }
    }

    if (needsPassword) {
        for (;;) {
            const password = await ask(ui, 'password', undefined, signal);
            signal?.throwIfAborted();
            try {
                user = await client.checkPassword({password, abortSignal: signal});
                break;
            } catch (error) {
                if (errorCode(error) !== 'PASSWORD_HASH_INVALID') throw error;
                ui.feedback('Incorrect two-step verification password. Try again.');
            }
        }
    }

    signal?.throwIfAborted();
    ui.status('Retrieving current Telegram user…');
    ui.connected(user ?? await client.getMe());
    diagnostic('auth: authorized', {phase: method === 'qr' ? 'qr_session_finalization' : 'phone_session_finalization'});
}

/** @param {import('@mtcute/web').TelegramClient} client @param {{value: string}} phase @param {(stage: string, details?: Record<string, string | number | boolean | undefined>, level?: 'info'|'warn'|'error') => void} diagnostic */
function instrumentQrCalls(client, phase, diagnostic) {
    const publicClient = /** @type {any} */ (client);
    const target = publicClient._client ?? publicClient;
    const originalCall = target.call;
    const originalSrp = target.computeSrpParams;
    const callWasOwn = Object.hasOwn(target, 'call');
    const srpWasOwn = Object.hasOwn(target, 'computeSrpParams');
    const call = async function(query, ...args) {
        const method = query?._;
        const phases = {
            'auth.exportLoginToken': 'qr_token_exchange',
            'auth.importLoginToken': 'qr_token_exchange',
            'account.getPassword': 'qr_password_challenge',
            'auth.checkPassword': 'qr_password_verification',
            'users.getUsers': 'session_finalization',
        };
        const current = phases[method];
        if (current) phase.value = current;
        try {return await originalCall.call(this, query, ...args);}
        catch (error) {
            if (current) {
                const summary = safeErrorSummary(error);
                diagnostic('auth: qr_phase_failed', {phase: current, category: summary.code, errorClass: summary.errorClass}, 'error');
            }
            throw error;
        }
    };
    const srp = async function(...args) {
        phase.value = 'qr_password_verification';
        try {return await originalSrp.apply(this, args);}
        catch (error) {
            const summary = safeErrorSummary(error);
            diagnostic('auth: qr_phase_failed', {phase: 'qr_password_verification', category: summary.code, errorClass: summary.errorClass}, 'error');
            throw error;
        }
    };
    target.call = call;
    if (typeof originalSrp === 'function') target.computeSrpParams = srp;
    return () => {
        if (target.call === call) {
            if (callWasOwn) target.call = originalCall;
            else delete target.call;
        }
        if (target.computeSrpParams === srp) {
            if (srpWasOwn) target.computeSrpParams = originalSrp;
            else delete target.computeSrpParams;
        }
    };
}

/** @param {unknown} error @param {string} phase */
function qrFailureMessage(error, phase) {
    const message = errorMessage(error);
    if (!message.startsWith('Authorization or connection failed.')) return message;
    if (phase === 'qr_password_challenge') return 'Telegram could not load the two-step verification challenge. Try QR login again or switch to phone login.';
    if (phase === 'qr_password_verification') return 'Telegram could not verify the two-step verification password. Check the cloud password and enter it again.';
    if (phase === 'session_finalization' || phase === 'qr_session_finalization') return 'Telegram could not finalize the scanned QR authorization. Retry the connection and review its diagnostic phase.';
    return 'Telegram QR authorization failed. Keep this page open and scan the current QR code, or switch to phone login.';
}

/** @param {import('@mtcute/web').TelegramClient} client @param {{phone: string}} config @param {Parameters<typeof authorize>[2]} ui @param {AbortSignal} signal */
async function authorizeByPhone(client, config, ui, signal) {
    const phone = (await ask(ui, 'phone', config.phone, signal)).trim();
    signal.throwIfAborted();
    /** @type {import('@mtcute/web').SentCode | undefined} */ let sentCode;
    let needsPassword = false;
    try {
        const response = await client.sendCode({phone, abortSignal: signal});
        if ('phoneCodeHash' in response) sentCode = response;
        else return {user: response, needsPassword: false};
    } catch (error) {
        if (errorCode(error) === 'SESSION_PASSWORD_NEEDED') needsPassword = true;
        else {
            if (floodWait(error) !== null) ui.feedback(errorMessage(error));
            throw error;
        }
    }

    if (sentCode) {
        assertSupportedChallenge(sentCode, ui);
        let resendPending = false;
        /** @param {import('@mtcute/web').SentCode} next */
        const showChallenge = next => {
            if (next.type === 'email_required' || !isSupportedDeliveryType(next.type)) {
                const error = unsupportedChallengeError(next.type);
                sentCode = undefined;
                ui.challengeUnsupported?.(errorMessage(error));
                return false;
            }
            sentCode = next;
            /** @type {CodeChallenge} */ const metadata = {type: next.type, nextType: next.nextType, timeout: next.timeout};
            if (typeof next.beginning === 'string') metadata.beginning = next.beginning;
            ui.codeChallenge?.(metadata, resend, requestNew);
            return true;
        };
        const rateLimit = error => {
            const seconds = floodWait(error);
            if (seconds !== null) ui.rateLimited?.(seconds);
            ui.feedback(errorMessage(error));
        };
        const resend = async () => {
            if (resendPending || !sentCode || sentCode.nextType === 'none') return;
            resendPending = true;
            ui.codeWorking?.(true);
            try {
                const next = await client.resendCode({phone, phoneCodeHash: sentCode.phoneCodeHash, abortSignal: signal});
                signal.throwIfAborted();
                if (!showChallenge(next)) return;
                ui.feedback('Telegram accepted a request for a code using the next reported delivery method.');
            } catch (error) {
                if (signal.aborted) return;
                rateLimit(error);
            } finally {
                resendPending = false;
                ui.codeWorking?.(false);
            }
        };
        const requestNew = async () => {
            if (resendPending) return;
            resendPending = true;
            ui.codeWorking?.(true);
            try {
                const next = await client.sendCode({phone, abortSignal: signal});
                signal.throwIfAborted();
                if (!('phoneCodeHash' in next)) {
                    ui.connected(next);
                    return;
                }
                if (!showChallenge(next)) return;
                ui.feedback('Telegram accepted a request for a new code.');
            } catch (error) {
                if (signal.aborted) return;
                rateLimit(error);
            } finally {
                resendPending = false;
                ui.codeWorking?.(false);
            }
        };
        showChallenge(sentCode);
        ui.status('Enter the code for the delivery method shown below. Telegram accepted the request; delivery is not confirmed.');

        for (;;) {
            const code = (await ask(ui, 'code', undefined, signal)).trim();
            signal.throwIfAborted();
            try {
                if (!sentCode) throw Object.assign(new Error('Telegram challenge is no longer valid.'), {text: 'PHONE_CODE_HASH_INVALID'});
                const user = await client.signIn({phone, phoneCodeHash: sentCode.phoneCodeHash, phoneCode: code, abortSignal: signal});
                return {user, needsPassword: false};
            } catch (error) {
                const code = errorCode(error);
                if (code === 'SESSION_PASSWORD_NEEDED') {needsPassword = true; break;}
                if (code === 'PHONE_CODE_INVALID') {
                    ui.feedback('That code is incorrect. Try again with the current Telegram challenge.');
                    continue;
                }
                if (code === 'PHONE_CODE_EXPIRED') {
                    ui.feedback('That code has expired. Keep this form open and request another code when Telegram permits it.');
                    continue;
                }
                if (code === 'PHONE_CODE_HASH_INVALID' || code === 'PHONE_CODE_HASH_EMPTY') {
                    sentCode = undefined;
                    ui.feedback('This Telegram challenge is no longer valid. Request a new code before entering another code.');
                    ui.codeInvalidated?.(requestNew);
                    continue;
                }
                if (floodWait(error) !== null) {
                    rateLimit(error);
                    continue;
                }
                throw error;
            }
        }
    }
    return {user: undefined, needsPassword};
}

/** @param {Parameters<typeof authorize>[2]} ui @param {string} step @param {string | undefined} initial @param {AbortSignal | undefined} signal */
function ask(ui, step, initial, signal) {
    signal?.throwIfAborted();
    const pending = ui.ask(step, initial, signal);
    if (!signal) return pending;
    return new Promise((resolve, reject) => {
        const onAbort = () => {signal.removeEventListener('abort', onAbort); reject(signal.reason ?? new Error('Authorization cancelled.'));};
        signal.addEventListener('abort', onAbort, {once: true});
        pending.then(value => {signal.removeEventListener('abort', onAbort); resolve(value);}, error => {signal.removeEventListener('abort', onAbort); reject(error);});
    });
}

/** @param {import('@mtcute/web').SentCode} sentCode @param {Parameters<typeof authorize>[2]} ui */
function assertSupportedChallenge(sentCode, ui) {
    if (sentCode.type === 'email_required' || !isSupportedDeliveryType(sentCode.type)) {
        const error = unsupportedChallengeError(sentCode.type);
        ui.feedback(errorMessage(error));
        throw error;
    }
}

/** @param {string} type */
function unsupportedChallengeError(type) {
    if (type === 'email_required') return Object.assign(new Error('Telegram email login setup is unsupported.'), {text: 'EMAIL_SETUP_REQUIRED'});
    return Object.assign(new Error('Telegram selected an unsupported code delivery method.'), {text: 'UNSUPPORTED_CODE_DELIVERY'});
}

/** @param {unknown} error @returns {string | undefined} */
function errorCode(error) {
    return error && typeof error === 'object' && 'text' in error && typeof error.text === 'string' ? error.text : undefined;
}

/** @param {unknown} error @returns {number | null} */
function floodWait(error) {
    const code = errorCode(error);
    const match = code?.match(/^FLOOD_WAIT_(\d+)$/);
    return match ? Number(match[1]) : null;
}

/** @param {unknown} error @returns {string} */
export function errorMessage(error) {
    const code = errorCode(error);
    const messages = {
        EMAIL_SETUP_REQUIRED: 'Telegram email login setup is unsupported.',
        UNSUPPORTED_CODE_DELIVERY: 'Telegram selected a code delivery method this setup does not support. No code entry was requested.',
        AUTH_METHOD_SWITCHED: 'Login method changed.',
        QR_RENDER_FAILED: 'The Telegram QR code could not be rendered in this browser.',
        PHONE_NUMBER_INVALID: 'Telegram rejected the phone number.',
        PHONE_NUMBER_BANNED: 'Telegram has banned this phone number.',
        API_ID_INVALID: 'Telegram rejected the application credentials.',
        AUTH_RESTART: 'Telegram requires restarting authorization. Reload to retry.',
        SESSION_REVOKED: 'The session was revoked. Reload to authorize again.',
        PASSWORD_HASH_INVALID: 'Incorrect two-step verification password.',
        PHONE_CODE_INVALID: 'That Telegram code is incorrect. Try the current challenge again.',
        PHONE_CODE_EXPIRED: 'That Telegram code expired. Request a new code when permitted.',
        PHONE_CODE_HASH_INVALID: 'The Telegram challenge is no longer valid. Request a new code.',
        PHONE_CODE_HASH_EMPTY: 'The Telegram challenge is no longer valid. Request a new code.',
        PHONE_NUMBER_UNOCCUPIED: 'This setup requires an existing Telegram account.',
    };
    if (typeof code === 'string' && Object.hasOwn(messages, code)) return messages[/** @type {keyof typeof messages} */ (code)];
    const wait = floodWait(error);
    if (wait !== null) return `Telegram rate limit reached. Wait ${wait} seconds before requesting another code.`;
    if (code === 'AUTH_TOKEN_EXPIRED') return 'The Telegram QR authorization challenge expired. Keep this page open and scan the refreshed QR code.';
    if (code === 'AUTH_TOKEN_INVALID') return 'Telegram rejected the QR authorization challenge. Start a new QR login and scan its current code.';
    if (code?.startsWith('FLOOD_WAIT_')) return `Telegram rate limit reached. Wait ${wait ?? 'the indicated time'} before trying again.`;
    return 'Authorization or connection failed. Telegram may require an unsupported account challenge. Check connectivity and try again.';
}
