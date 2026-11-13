// @ts-check
import {isSupportedDeliveryType} from './CodeDelivery.mjs';

/** @typedef {{type: string, nextType: string, timeout: number, beginning?: string}} CodeChallenge */

/**
 * Restore an existing session, or run the interactive login flow using the current SentCode state.
 * @param {import('@mtcute/web').TelegramClient} client
 * @param {{phone: string}} config
 * @param {{ask: (step: string, initial?: string) => Promise<string>, status: (message: string) => void, feedback: (message: string) => void, connected: (user: any) => void, codeChallenge?: (challenge: CodeChallenge, resend: () => Promise<void>, requestNew: () => Promise<void>) => void, codeWorking?: (working: boolean) => void, codeInvalidated?: (requestNew: () => Promise<void>) => void, challengeUnsupported?: (message: string) => void, rateLimited?: (seconds: number) => void}} ui
 * @param {AbortSignal} [signal]
 */
export async function authorize(client, config, ui, signal) {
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
        ui.status('Retrieving current Telegram user…');
        ui.connected(user);
        return;
    }

    let phone;
    /** @type {import('@mtcute/web').SentCode | undefined} */ let sentCode;
    if (!needsPassword) {
        phone = (await ui.ask('phone', config.phone)).trim();
        signal?.throwIfAborted();
        try {
            const response = await client.sendCode({phone, abortSignal: signal});
            if ('phoneCodeHash' in response) sentCode = response;
            else {
                ui.status('Retrieving current Telegram user…');
                ui.connected(response);
                return;
            }
        } catch (error) {
            if (errorCode(error) === 'SESSION_PASSWORD_NEEDED') needsPassword = true;
            else {
                if (floodWait(error) !== null) ui.feedback(errorMessage(error));
                throw error;
            }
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
                signal?.throwIfAborted();
                if (!showChallenge(next)) return;
                ui.feedback('Telegram accepted a request for a code using the next reported delivery method.');
            } catch (error) {
                if (signal?.aborted) return;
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
                signal?.throwIfAborted();
                if (!('phoneCodeHash' in next)) {
                    ui.connected(next);
                    return;
                }
                if (!showChallenge(next)) return;
                ui.feedback('Telegram accepted a request for a new code.');
            } catch (error) {
                if (signal?.aborted) return;
                rateLimit(error);
            } finally {
                resendPending = false;
                ui.codeWorking?.(false);
            }
        };
        showChallenge(sentCode);
        ui.status('Enter the code for the delivery method shown below. Telegram accepted the request; delivery is not confirmed.');

        for (;;) {
            const code = (await ui.ask('code')).trim();
            signal?.throwIfAborted();
            try {
                if (!sentCode) throw Object.assign(new Error('Telegram challenge is no longer valid.'), {text: 'PHONE_CODE_HASH_INVALID'});
                user = await client.signIn({phone, phoneCodeHash: sentCode.phoneCodeHash, phoneCode: code, abortSignal: signal});
                break;
            } catch (error) {
                const code = errorCode(error);
                if (code === 'SESSION_PASSWORD_NEEDED') { needsPassword = true; break; }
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

    if (needsPassword) {
        for (;;) {
            const password = await ui.ask('password');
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
        EMAIL_SETUP_REQUIRED: 'Telegram requires email login setup. This setup does not implement that challenge.',
        UNSUPPORTED_CODE_DELIVERY: 'Telegram selected a code delivery method this setup does not support. No code entry was requested.',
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
    return 'Authorization or connection failed. Telegram may require an unsupported account challenge. Check connectivity and try again.';
}
