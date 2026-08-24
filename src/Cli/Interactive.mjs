// @ts-check

/**
 * @namespace Pde_Desk_Telegram_Cli_Interactive
 * @description Trusted terminal interaction for Telegram authorization.
 */

/**
 * @param {object} deps
 * @param {TeqFw_Cli_Adapter_Io} deps.io
 * @param {object} deps.processModule
 * @param {object} deps.readlineModule
 * @returns {object}
 */
export default function Interactive({io, processModule, readlineModule}) {
    const process = processModule.default;
    const readline = readlineModule.default ?? readlineModule;

    /**
     * @param {string} prompt
     * @returns {Promise<string>}
     */
    const readLine = function(prompt) {
        const input = process.stdin;
        const output = process.stdout;
        const reader = readline.createInterface({input, output});
        return new Promise(function(resolve, reject) {
            reader.question(prompt, function(answer) {
                reader.close();
                resolve(answer);
            });
            reader.once('SIGINT', function() {
                reader.close();
                reject(Object.assign(new Error('Interactive authorization was interrupted.'), {code: 'TELEGRAM_AUTHORIZATION_INTERRUPTED'}));
            });
        });
    };

    /**
     * @param {string} prompt
     * @returns {Promise<string>}
     */
    const readPassword = function(prompt) {
        const input = process.stdin;
        if (!input.isTTY || typeof input.setRawMode !== 'function') return readLine(prompt);
        io.write(prompt);
        return new Promise(function(resolve, reject) {
            let value = '';
            /**
             * @param {unknown} chunk
             * @returns {void}
             */
            const onData = function(chunk) {
                const text = String(chunk);
                if (text === '\u0003') {
                    cleanup();
                    reject(Object.assign(new Error('Interactive authorization was interrupted.'), {code: 'TELEGRAM_AUTHORIZATION_INTERRUPTED'}));
                    return;
                }
                if (text === '\r' || text === '\n') {
                    cleanup();
                    io.write('\n');
                    resolve(value);
                    return;
                }
                if (text === '\u007f') {
                    value = value.slice(0, -1);
                    return;
                }
                value += text;
            };
            /**
             * @returns {void}
             */
            const cleanup = function() {
                input.off('data', onData);
                input.setRawMode(false);
                input.pause();
            };
            input.setRawMode(true);
            input.resume();
            input.on('data', onData);
        });
    };

    /**
     * @returns {Promise<'qr'|'phone'>}
     */
    const chooseMethod = async function() {
        io.write('\nTelegram authorization\n\nChoose authentication method:\n  1. QR login\n  2. Phone number\n\n');
        const answer = await readLine('Method [1]: ');
        return answer.trim() === '2' ? 'phone' : 'qr';
    };

    /**
     * @param {string} link
     * @param {Record<string, boolean>=} details
     * @returns {Promise<void>}
     */
    const showQrLoginLink = async function(link, details = {}) {
        if (details.replaced) io.write('\nThe previous temporary login link is expired.\n');
        io.write('\nTelegram QR authorization requested.\n\nTemporary login link:\n\n');
        io.write(`${link}\n\nConvert this link to a QR code locally and scan it with:\nTelegram → Settings → Devices → Link Desktop Device\n\nWaiting for confirmation...\n`);
    };

    return Object.freeze({
        chooseMethod,
        showQrLoginLink,
        requestPhoneNumber: () => readLine('Phone number: '),
        requestAuthenticationCode: () => readLine('Authentication code: '),
        requestPassword: (details) => readPassword(`${details.retry ? 'Invalid password. ' : ''}2FA password${details.passwordHint ? ` (${details.passwordHint})` : ''}: `),
        requestEmailAddress: () => readLine('Email address: '),
        requestEmailCode: () => readLine('Email verification code: '),
        requestRegistration: async function() {
            const firstName = await readLine('First name: ');
            const lastName = await readLine('Last name (optional): ');
            return JSON.stringify({firstName, lastName});
        },
    });
}

export const __deps__ = Object.freeze({
    default: Object.freeze({
        io: 'TeqFw_Cli_Adapter_Io$',
        processModule: 'node:process',
        readlineModule: 'node:readline',
    }),
});
