const status = document.querySelector('#status');
const start = document.querySelector('#start');
const cancel = document.querySelector('#cancel');
const qrPanel = document.querySelector('#qr-panel');
const qr = document.querySelector('#qr');
const form = document.querySelector('#password-form');
const password = document.querySelector('#password');
const identity = document.querySelector('#identity');
let csrfToken;
let eventSource;
let lastRevision = 0;

async function csrf() {
    const response = await fetch('/api/v1/control/session', {credentials: 'same-origin', cache: 'no-store'});
    if (!response.ok) throw new Error('Person session is unavailable. Sign in to Dashboard and try again.');
    csrfToken = (await response.json()).csrfToken;
}

async function post(path, value) {
    const response = await fetch(path, {
        method: 'POST',
        credentials: 'same-origin',
        cache: 'no-store',
        headers: {'content-type': 'application/json', 'x-pde-csrf': csrfToken},
        body: JSON.stringify(value ?? {}),
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(typeof result.error === 'string' ? result.error : 'Request failed.');
    return result;
}

function show(value) {
    status.textContent = value.state === 'qr_ready'
        ? 'Scan the QR code in Telegram.'
        : value.state === 'password_required'
            ? 'Enter the Telegram 2FA password.'
            : value.state === 'ready'
                ? 'Telegram is authorized.'
                : value.state === 'failed'
                    ? 'Telegram authorization failed.'
                    : value.state === 'expired'
                        ? 'Telegram authorization expired.'
                        : value.state === 'cancelled'
                            ? 'Telegram authorization cancelled.'
                            : 'Telegram authorization is starting.';
    qrPanel.hidden = value.state !== 'qr_ready';
    form.hidden = value.state !== 'password_required';
    cancel.hidden = !['starting', 'qr_ready', 'password_required'].includes(value.state);
    start.hidden = ['starting', 'qr_ready', 'password_required'].includes(value.state);
    identity.hidden = value.state !== 'ready';
    if (value.state === 'ready') {
        identity.textContent = 'Authorized account: ' + [value.identity?.firstName, value.identity?.lastName].filter(Boolean).join(' ') + (value.identity?.username ? ' (@' + value.identity.username + ')' : '');
    }
    if (value.state === 'qr_ready' && value.qrRevision !== lastRevision) {
        lastRevision = value.qrRevision;
        qr.src = '/api/v1/desk/telegram/authorization/qr?revision=' + encodeURIComponent(String(lastRevision));
    }
    if (['ready', 'failed', 'expired', 'cancelled'].includes(value.state)) {
        eventSource?.close();
        eventSource = undefined;
    }
}

function connect() {
    eventSource?.close();
    eventSource = new EventSource('/api/v1/desk/telegram/authorization/events', {withCredentials: true});
    eventSource.addEventListener('state', (event) => {
        try { show(JSON.parse(event.data)); } catch { status.textContent = 'Invalid authorization state received.'; }
    });
    eventSource.onerror = () => { status.textContent = 'Authorization connection interrupted; reconnecting…'; };
}

start.addEventListener('click', async () => {
    try { await csrf(); show(await post('/api/v1/desk/telegram/authorization')); connect(); }
    catch (error) { status.textContent = error instanceof Error ? error.message : 'Request failed.'; }
});

cancel.addEventListener('click', async () => {
    try { show(await post('/api/v1/desk/telegram/authorization/cancel')); }
    catch (error) { status.textContent = error instanceof Error ? error.message : 'Request failed.'; }
});

form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const value = password.value;
    password.value = '';
    try {
        const result = await post('/api/v1/desk/telegram/authorization/password', {password: value});
        if (!result.accepted) status.textContent = 'The 2FA password was rejected; try again.';
    } catch (error) { status.textContent = error instanceof Error ? error.message : 'Request failed.'; }
});
