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
let pending = false;

async function perform(action) {
    if (pending) return;
    pending = true;
    for (const button of document.querySelectorAll('button')) button.disabled = true;
    try { await action(); }
    catch (error) { status.textContent = error instanceof Error ? error.message : 'Request failed.'; }
    finally {
        pending = false;
        for (const button of document.querySelectorAll('button')) button.disabled = false;
    }
}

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
    const previousPasswordState = !form.hidden;
    qrPanel.hidden = value.state !== 'qr_ready';
    if (qrPanel.hidden) {
        qr.removeAttribute('src');
        lastRevision = 0;
    }
    form.hidden = value.state !== 'password_required';
    if (form.hidden) password.value = '';
    else if (!previousPasswordState) password.focus();
    cancel.hidden = !['starting', 'qr_ready', 'password_required'].includes(value.state);
    start.hidden = ['starting', 'qr_ready', 'password_required'].includes(value.state);
    identity.hidden = value.state !== 'ready';
    start.textContent = value.state === 'ready' ? 'Reconnect Telegram' : 'Start QR authorization';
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

start.addEventListener('click', () => perform(async () => {
    status.textContent = 'Starting Telegram authorization…';
    await csrf();
    const value = await post('/api/v1/desk/telegram/authorization');
    show(value);
    if (['starting', 'qr_ready', 'password_required'].includes(value.state)) connect();
}));

cancel.addEventListener('click', () => perform(async () => {
    show(await post('/api/v1/desk/telegram/authorization/cancel'));
}).then(() => { if (!start.hidden) start.focus(); }));

form.addEventListener('submit', (event) => {
    event.preventDefault();
    if (pending) return;
    const value = password.value;
    password.value = '';
    void perform(async () => {
        status.textContent = 'Checking password…';
        const result = await post('/api/v1/desk/telegram/authorization/password', {password: value});
        if (!result.accepted) {
            status.textContent = 'The 2FA password was rejected; try again.';
            password.focus();
        }
    });
});

window.addEventListener('pagehide', () => eventSource?.close());
