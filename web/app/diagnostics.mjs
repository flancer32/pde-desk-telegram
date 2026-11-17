// @ts-check

const SAFE_CODES = new Set([
    'unavailable', 'execution_failed',
    'cancelled', 'lock_unavailable', 'session_already_attached', 'invalid_credentials', 'browser_api_unavailable',
    'module_import_failed', 'client_construction_failed', 'authorization_failed', 'telegram_api_id_invalid',
    'telegram_phone_invalid', 'telegram_phone_banned', 'telegram_code_invalid', 'telegram_code_expired',
    'telegram_password_invalid', 'telegram_rate_limited', 'telegram_session_revoked', 'telegram_challenge_unsupported',
    'telegram_qr_expired', 'telegram_qr_invalid', 'telegram_password_challenge_failed', 'telegram_password_verification_failed',
    'session_attach_failed', 'connection_closed', 'authorization_failed', 'connection_failed', 'unknown',
]);
const ERROR_CLASSES = new Set([
    'Error', 'TypeError', 'RangeError', 'ReferenceError', 'SyntaxError', 'DOMException', 'NotAllowedError', 'SecurityError',
    'InvalidStateError', 'AbortError', 'NetworkError', 'OperationError',
]);
let sequence = 0;

/** @returns {string} */
export function createAttemptId() {
    sequence += 1;
    return `tg-${Date.now().toString(36)}-${sequence.toString(36)}`;
}

/** @param {unknown} error */
export function safeErrorSummary(error) {
    let errorClass = 'unknown';
    let code = 'unknown';
    if (error instanceof Error || (error && typeof error === 'object')) {
        try {
            const name = /** @type {{name?: unknown}} */ (error).name;
            errorClass = typeof name === 'string' && ERROR_CLASSES.has(name) ? name : error instanceof Error ? 'Error' : 'unknown';
        } catch {
            errorClass = error instanceof Error ? 'Error' : 'unknown';
        }
    }
    if (error && typeof error === 'object') {
        try {
            const value = /** @type {{code?: unknown, text?: unknown}} */ (error);
            if (typeof value.code === 'string' && SAFE_CODES.has(value.code)) code = value.code;
            else if (typeof value.text === 'string') code = safeTelegramCode(value.text);
        } catch {}
    }
    return {errorClass, code};
}

/** @param {string} value */
function safeTelegramCode(value) {
    const codes = {
        API_ID_INVALID: 'telegram_api_id_invalid',
        PHONE_NUMBER_INVALID: 'telegram_phone_invalid',
        PHONE_NUMBER_BANNED: 'telegram_phone_banned',
        PHONE_CODE_INVALID: 'telegram_code_invalid',
        PHONE_CODE_EXPIRED: 'telegram_code_expired',
        PASSWORD_HASH_INVALID: 'telegram_password_invalid',
        AUTH_TOKEN_EXPIRED: 'telegram_qr_expired',
        AUTH_TOKEN_INVALID: 'telegram_qr_invalid',
        SRP_ID_INVALID: 'telegram_password_challenge_failed',
        SRP_PASSWORD_CHANGED: 'telegram_password_challenge_failed',
        PASSWORD_EMPTY: 'telegram_password_verification_failed',
        SESSION_REVOKED: 'telegram_session_revoked',
        EMAIL_SETUP_REQUIRED: 'telegram_challenge_unsupported',
    };
    if (Object.hasOwn(codes, value)) return codes[/** @type {keyof typeof codes} */ (value)];
    return /^FLOOD_WAIT_\d+$/.test(value) ? 'telegram_rate_limited' : 'unknown';
}

/** @param {string} attempt @param {number} startedAt @param {Console} [target] */
export function createDiagnostic(attempt, startedAt = now(), target = console) {
    /** @param {string} stage @param {Record<string, string | number | boolean | undefined>} [details] @param {'info'|'warn'|'error'} [level] */
    return (stage, details = {}, level = 'info') => {
        const record = {attempt, elapsedMs: Math.max(0, Math.round(now() - startedAt)), ...details};
        target[level](`[TelegramDesk] ${stage}`, record);
    };
}

/** @param {unknown} value */
export function safeCode(value) {
    return typeof value === 'string' && SAFE_CODES.has(value) ? value : 'unknown';
}

/** @param {string} value */
export function safeCspDirective(value) {
    const directive = value.trim().toLowerCase().split(/\s+/, 1)[0];
    return ['script-src', 'script-src-elem', 'script-src-attr', 'connect-src', 'default-src', 'worker-src'].includes(directive)
        ? directive : 'other';
}

/** @param {string} value */
export function safeCspResource(value) {
    const lower = value.toLowerCase();
    if (lower.includes('wasm')) return 'webassembly';
    if (lower === 'inline' || lower === 'eval' || lower === 'data' || lower === 'blob') return lower;
    try {
        const url = new URL(value);
        return url.origin;
    } catch { return 'unknown'; }
}

function now() {
    return globalThis.performance?.now?.() ?? Date.now();
}
