// @ts-check

const SAFE_CODES = new Set([
    'unavailable', 'execution_failed', 'local_cleanup_incomplete', 'verification_rpc_rejected', 'verification_transport', 'verification_timeout',
    'verification_owner_unavailable', 'verification_unsupported', 'verification_current_missing', 'verification_current_ambiguous', 'verification_unknown',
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
const SAFE_SUBPHASES = new Set([
    'qr_session_finalization', 'qr_token_exchange', 'qr_password_challenge', 'qr_password_verification',
    'session_restore', 'session_finalization', 'phone_session_finalization', 'shared_resource_owner', 'pagehide',
]);
const SAFE_CHALLENGES = new Set(['phone', 'code', 'password']);
const SAFE_MODES = new Set(['session_restore', 'interactive']);
const SAFE_VIEWS = new Set(['standalone', 'embedded']);
const SAFE_SESSIONS = new Set(['attached']);
const SAFE_CSP_DIRECTIVES = new Set(['script-src', 'script-src-elem', 'script-src-attr', 'connect-src', 'default-src', 'worker-src', 'other']);
const SAFE_CSP_RESOURCES = new Set(['webassembly', 'script', 'network', 'other']);
let sequence = 0;
const MAX_DIAGNOSTICS = 100;
/** @type {Array<Record<string, string | number | boolean>>} */
const diagnosticRecords = [];
const diagnosticListeners = new Set();

export function readDiagnostics() {
    return Object.freeze([...diagnosticRecords]);
}

/** @param {(records:readonly object[])=>void} listener @returns {()=>void} */
export function onDiagnosticsChange(listener) {
    diagnosticListeners.add(listener);
    return () => diagnosticListeners.delete(listener);
}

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

/** @param {string} attempt @param {number} startedAt @param {{info?: Function, warn?: Function, error?: Function}|undefined} [logger] */
export function createDiagnostic(attempt, startedAt = now(), logger) {
    /** @param {string} stage @param {Record<string, string | number | boolean | undefined>} [details] @param {'info'|'warn'|'error'} [level] */
    return (stage, details = {}, level = 'info') => {
        const method = logger?.[level];
        const record = {
            stage: 'telegram.resource',
            outcome: diagnosticOutcome(stage, level),
            phase: stage,
            diagnosticId: attempt,
            elapsedMs: Math.max(0, Math.round(now() - startedAt)),
            ...(typeof details.phase === 'string' && SAFE_SUBPHASES.has(details.phase) ? {subphase: details.phase} : {}),
            ...(Number.isSafeInteger(details.retryAfterSeconds) && details.retryAfterSeconds > 0 ? {retryAfterSeconds: details.retryAfterSeconds} : {}),
            ...(typeof details.available === 'boolean' ? {available: details.available} : {}),
            ...(typeof details.challenge === 'string' && SAFE_CHALLENGES.has(details.challenge) ? {challenge: details.challenge} : {}),
            ...(typeof details.mode === 'string' && SAFE_MODES.has(details.mode) ? {mode: details.mode} : {}),
            ...(typeof details.view === 'string' && SAFE_VIEWS.has(details.view) ? {view: details.view} : {}),
            ...(typeof details.session === 'string' && SAFE_SESSIONS.has(details.session) ? {session: details.session} : {}),
            ...(typeof details.directive === 'string' && SAFE_CSP_DIRECTIVES.has(details.directive) ? {directive: details.directive} : {}),
            ...(typeof details.resource === 'string' && SAFE_CSP_RESOURCES.has(details.resource) ? {resource: details.resource} : {}),
            ...(typeof details.blockedOrigin === 'string' ? safeOriginField(details.blockedOrigin) : {}),
            ...(typeof details.category === 'string' ? {reason: safeCode(details.category)} : {}),
            ...(typeof details.errorClass === 'string' && ERROR_CLASSES.has(details.errorClass) ? {errorName: details.errorClass} : {}),
        };
        const entry = Object.freeze({...record, level});
        diagnosticRecords.push(entry);
        if (diagnosticRecords.length > MAX_DIAGNOSTICS) diagnosticRecords.shift();
        const snapshot = Object.freeze([...diagnosticRecords]);
        for (const listener of diagnosticListeners) {
            try {listener(snapshot);} catch {}
        }
        if (typeof method === 'function') {
            try {method.call(logger, `[TelegramDesk] ${stage}`, record);} catch {}
        }
    };
}

/** @param {string} value @returns {{blockedOrigin: string}|{}} */
function safeOriginField(value) {
    try {
        const url = new URL(value);
        if (url.origin !== value || !['http:', 'https:', 'ws:', 'wss:'].includes(url.protocol) || url.username || url.password) return {};
        return {blockedOrigin: url.origin};
    } catch { return {}; }
}

/** @param {string} stage @param {'info'|'warn'|'error'} level */
function diagnosticOutcome(stage, level) {
    if (stage.endsWith('_failed') || stage.endsWith(': failed') || stage === 'auth: qr_failed' || stage === 'csp: violation') return 'failed';
    if (stage.endsWith('_unavailable') || stage === 'lock: unavailable') return 'unavailable';
    if (stage.endsWith('_rejected')) return 'rejected';
    if (stage === 'credentials: invalid') return 'refused';
    if (stage === 'credentials: valid') return 'accepted';
    if (stage.includes('cancelled')) return 'cancelled';
    if (stage.endsWith(': closed') || stage === 'resource: teardown') return 'closed';
    if (stage.endsWith(': refused')) return 'refused';
    if (stage.endsWith(': established') || stage.endsWith(': attached') || stage.endsWith(': joined') || stage === 'resource: ready' ||
        stage.endsWith(': connection_ready') || stage === 'auth: authorized') return 'connected';
    if (stage.endsWith(': initialized')) return 'initialized';
    if (stage.endsWith(': mounted') || stage.endsWith(': starting') || stage.endsWith(': initializing') ||
        stage.endsWith(': mounting') || stage.endsWith(': checking') || stage.endsWith(': requesting') ||
        stage.endsWith(': creating') || stage.endsWith(': importing') || stage.endsWith(': started')) return 'started';
    if (stage.endsWith(': acquired') || stage.endsWith(': accepted')) return 'accepted';
    if (stage.endsWith(': created') || stage.endsWith(': completed') || stage.endsWith(': imported') ||
        stage.endsWith(': resource_data_removed') || stage.endsWith(': signed_out')) return 'success';
    if (stage.endsWith(': failed')) return 'failed';
    if (stage.includes('requested') || stage.includes('submitted') || stage.includes('issued') ||
        stage.endsWith(': qr_scanned') || stage.endsWith(': connection_paused')) return 'received';
    return level === 'error' ? 'failed' : level === 'warn' ? 'unavailable' : 'received';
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
