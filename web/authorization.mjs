// @ts-check
// Adapted from pde-poc-desk-tg-web e49e9c1d754820ebaafb7c5c19737c12239e1b21 (Apache-2.0).

/**
 * Run mtcute's interactive callbacks without exporting or persisting user input.
 * @param {{start: Function, getMe: Function}} client
 * @param {{phone: string}} config
 * @param {{ask: (step: string, initial?: string) => Promise<string>, status: (message: string) => void, feedback: (message: string) => void, connected: (user: any) => void}} ui
 * @param {AbortSignal} [signal]
 */
export async function authorize(client, config, ui, signal) {
    ui.status('Restoring browser session…');
    signal?.throwIfAborted();
    await client.start({
        abortSignal: signal,
        phone: () => ui.ask('phone', config.phone),
        code: () => ui.ask('code'),
        password: () => ui.ask('password'),
        codeSentCallback: (/** @type {{type: string}} */ sentCode) => {
            if (sentCode.type === 'email_required') throw Object.assign(new Error('Email setup required'), {text: 'EMAIL_SETUP_REQUIRED'});
            ui.status('Telegram code requested. Check your Telegram login delivery.');
        },
        invalidCodeCallback: (/** @type {string} */ kind) => ui.feedback(kind === 'password' ? 'Incorrect password. Try again.' : 'Invalid or expired code. Try again or reload to request a new code.'),
    });
    signal?.throwIfAborted();
    ui.status('Retrieving current Telegram user…');
    ui.connected(await client.getMe());
}

/** @param {unknown} error @returns {string} */
export function errorMessage(error) {
    const code = error && typeof error === 'object' && 'text' in error ? error.text : undefined;
    const messages = {
        EMAIL_SETUP_REQUIRED: 'Telegram requires email login setup. This setup does not implement that challenge.',
        PHONE_NUMBER_INVALID: 'Telegram rejected the phone number.',
        PHONE_NUMBER_BANNED: 'Telegram has banned this phone number.',
        API_ID_INVALID: 'Telegram rejected the application credentials.',
        AUTH_RESTART: 'Telegram requires restarting authorization. Reload to retry.',
        SESSION_REVOKED: 'The session was revoked. Reload to authorize again.',
        PASSWORD_HASH_INVALID: 'Incorrect 2FA password.',
        PHONE_CODE_INVALID: 'Incorrect Telegram code.',
        PHONE_CODE_EXPIRED: 'Telegram code expired. Reload to request a new code.',
        PHONE_NUMBER_UNOCCUPIED: 'This setup requires an existing Telegram account.',
    };
    if (typeof code === 'string' && Object.hasOwn(messages, code)) return messages[/** @type {keyof typeof messages} */ (code)];
    if (typeof code === 'string' && /^FLOOD_WAIT_\d+$/.test(code)) return 'Telegram rate limit reached. Wait before retrying.';
    return 'Authorization or connection failed. Telegram may require an unsupported account challenge. Check connectivity and reload to retry.';
}
