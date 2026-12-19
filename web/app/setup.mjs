/** @namespace Pde_Desk_Telegram_Web_app_setup
 * @description Composes the Telegram browser setup flow from injected dependencies.
 */
// @ts-check

/** @typedef {{remote?:boolean,user?:any,close:()=>Promise<void>,logout:()=>Promise<void>}} Connection */


/** Normalize provider and Resource identities for the account presentation. @param {any} record */
export function accountIdentity(record) {
    record = record && typeof record === 'object' ? record : {};
    const firstLast = [record.firstName, record.lastName].filter(value => typeof value === 'string' && value.trim()).join(' ').trim();
    const name = firstLast || (typeof record.name === 'string' ? record.name.trim() : '') || (typeof record.displayName === 'string' ? record.displayName.trim() : '');
    const rawId = typeof record.id === 'number' && Number.isSafeInteger(record.id) && record.id > 0 ? String(record.id) : typeof record.id === 'string' ? record.id : '';
    const match = /^(?:user:)?([1-9][0-9]*)$/.exec(rawId);
    const username = typeof record.username === 'string' && record.username.trim() ? '@' + record.username.replace(/^@/, '').slice(0,128) : record.username === null || record.username === '' ? 'Not set' : 'Not available';
    return {name: name || 'Not available', username, id: match ? match[1] : 'Not available'};
}

const timeModule = import.meta.url.startsWith('file:') ? '@flancer32/pde-desk-app-web/format-time' : '/pde/desk/formatTime.mjs';
export const {formatTime} = await import(timeModule);

/** @param {{session:any,countdownSeconds:any,deliveryDescription:any,resendAvailability:any,createAttemptId:()=>string,createDiagnostic:any,safeCspDirective:any,safeCspResource:any,safeErrorSummary:any,qrCodeProvider:{resolve:()=>Promise<any>}}} deps @returns {(options:{root:HTMLElement,logger?:any,runtime:any})=>Promise<{close:()=>Promise<void>}>} */
export default function Setup({session, countdownSeconds, deliveryDescription, resendAvailability, createAttemptId, createDiagnostic, safeCspDirective, safeCspResource, safeErrorSummary, qrCodeProvider, installationId}) {
return async function createSetup({root, logger, runtime}) {
    if (!runtime) throw Error('Telegram Resource Runtime is unavailable.');
    const startup = createDiagnostic('setup', undefined, logger);
    startup('setup: initializing');
    const doc = root.ownerDocument;
    const view = doc.defaultView;
    /** @type {ReturnType<typeof createDiagnostic> | null} */ let activeDiagnostic = null;
    const onCspViolation = (/** @type {SecurityPolicyViolationEvent} */ event) => {
        if (!activeDiagnostic) return;
        const directive = safeCspDirective(event.effectiveDirective || event.violatedDirective || '');
        const blocked = safeCspResource(event.blockedURI || '');
        const resource = blocked === 'webassembly' ? 'webassembly'
            : directive.startsWith('script-') ? 'script'
                : directive === 'connect-src' ? 'network' : 'other';
        activeDiagnostic('csp: violation', {directive, resource, blockedOrigin: blocked}, 'warn');
    };
    view?.addEventListener('securitypolicyviolation', onCspViolation);
    root.innerHTML = `<section aria-label="Telegram account setup">
        <h2>Desk in this browser</h2><p>When you connect Telegram, the connection belongs to this browser’s storage context. Opening the same site elsewhere does not automatically transfer it.</p><p>Browser installation code: <strong data-tg-installation-id>Loading</strong>. This is a matching hint, not a unique session identifier; compare other session details too. Existing Telegram sessions may show different information. <a href="/help/security/revoke">How to end a Telegram session</a></p><h3 data-tg-progress-heading hidden>Connecting Telegram</h3><p data-tg-status role="status" aria-live="polite"></p>
        <section data-tg-connect-panel class="telegram-connect-panel"><h3>Connect Telegram</h3><p>Set up and verify Telegram directly with Telegram. You do not need a PDE account, Office or invitation for this step. Connecting Telegram does not authorize AI. <a href="/help/connect">See the numbered setup guide</a>.</p>
        <div data-tg-disclosure><p>Get your API credentials from <a href="https://my.telegram.org/" target="_blank" rel="noopener noreferrer">my.telegram.org</a>. <a href="https://core.telegram.org/api/obtaining_api_id" target="_blank" rel="noopener noreferrer">How to get API credentials</a></p></div>
        <p data-tg-step hidden></p>
        <div data-tg-saved hidden><p data-tg-saved-reason>Saved settings are available in this browser. Reconnect to restore your Telegram session.</p><button type="button" data-tg-reconnect>Reconnect Telegram</button><button type="button" data-tg-change-credentials>Use different credentials</button></div>
        <form data-tg-config>
            <label for="tg-api-id">Telegram application API ID</label>
            <input id="tg-api-id" name="apiId" type="number" min="1" step="1" required autocomplete="off">
            <label for="tg-api-hash">Telegram application API hash</label>
            <input id="tg-api-hash" name="apiHash" type="password" pattern="[a-fA-F0-9]{32}" required autocomplete="off" spellcheck="false">

            <p class="telegram-trust-note">Trust this browser and this site's code: your Telegram session is saved here. Connecting does not give AI access. Revoke the session in Telegram Settings → Devices. <a href="/help/security/revoke">How to end this session</a></p>
            <button>Connect Telegram</button>
        </form></section>
        <section data-tg-qr hidden aria-label="Telegram QR login">
            <h3>Scan QR code</h3>
            <p>Open <a href="https://telegram.org/apps" target="_blank" rel="noopener noreferrer">Telegram on your phone</a> → Settings → Devices → Link Desktop Device, then scan this code.</p>
            <canvas data-tg-qr-canvas width="256" height="256" aria-label="Telegram login QR code" hidden></canvas>
            <p data-tg-qr-status role="status" aria-live="polite"></p>
            <p data-tg-qr-validity aria-live="polite" hidden></p>
            <button type="button" data-tg-switch-phone hidden>Login via phone number</button>
        </section>
        <h3 data-tg-challenge-heading hidden></h3><p data-tg-challenge-instruction hidden></p>
        <p data-tg-delivery role="status" aria-live="polite" hidden></p>
        <form data-tg-challenge hidden>
            <label for="tg-value" data-tg-label>Phone number</label>
            <input id="tg-value" name="value" type="tel" required autocomplete="tel" spellcheck="false" autocapitalize="off" enterkeyhint="done">
            <button data-tg-continue>Continue</button>
            <button type="button" data-tg-resend disabled>Resend code</button>
            <button type="button" data-tg-new-code hidden>Request a new code</button>
        </form>
        <button type="button" data-tg-switch-qr hidden>Login via QR code</button>
        <button type="button" data-tg-cancel hidden>Cancel</button>
        <p data-tg-feedback role="alert"></p>
        <section data-tg-account class="telegram-card" hidden>
            <div class="telegram-account-header"><h3 data-tg-account-summary>Connected account</h3><span data-tg-verification role="status" aria-live="polite">Not checked</span></div>
            <dl data-tg-identity class="telegram-fields"></dl>
            <div class="telegram-session-heading"><h4>Session details</h4><div class="telegram-check"><span data-tg-checked hidden></span><button type="button" data-tg-verify hidden>Refresh verification</button></div></div>
            <dl data-tg-session class="telegram-fields"></dl><details data-tg-technical hidden><summary>Technical details</summary><dl data-tg-technical-fields class="telegram-fields"></dl></details><p>Match these details in Telegram under Settings → Devices. <a href="/help/security/revoke">How to end this session</a></p>
        </section>
        <section data-tg-management><div data-tg-connection-controls hidden>
            <p>Disconnect Telegram to end this Desk’s Telegram session. AI permissions and past actions are unchanged.</p>
            <form data-tg-logout hidden><button class="danger">Disconnect Telegram</button></form>
        </div>
        <div data-tg-recovery hidden><p data-tg-recovery-description></p><button type="button" data-tg-clear>Remove local Telegram data</button></div>
        </section>
        <section data-tg-ai class="telegram-card" hidden><h4>AI access</h4><p><a href="/pde/access">Manage AI access</a> · <a href="/pde/activity">Activity</a></p></section>
        <p><a href="/help/connect" target="_blank" rel="noopener noreferrer">Connection help</a> · <a href="/help/troubleshooting" target="_blank" rel="noopener noreferrer">Troubleshooting</a></p>
    </section>`;
    startup('setup: mounted');
    const verifyButton = /** @type {HTMLButtonElement} */ (root.querySelector('[data-tg-verify]'));
    const verification = /** @type {HTMLElement} */ (root.querySelector('[data-tg-verification]'));
    const aiSection = /** @type {HTMLElement} */ (root.querySelector('[data-tg-ai]'));
    const checkedAt = /** @type {HTMLElement} */ (root.querySelector('[data-tg-checked]'));
    const technical = /** @type {HTMLElement} */ (root.querySelector('[data-tg-technical]'));
    const technicalFields = /** @type {HTMLElement} */ (root.querySelector('[data-tg-technical-fields]'));
    const installationIdElement = root.querySelector('[data-tg-installation-id]');
    void installationId().then(id => {installationIdElement.textContent = id;}, () => {installationIdElement.textContent = 'Unavailable';});
    const sessionDetails = /** @type {HTMLElement} */ (root.querySelector('[data-tg-session]'));
    let verificationGeneration = 0, connectedEpisode=false, verifyInFlight=false, autoQueued=false;
    let lastSessionKey=null;
    const invalidateVerification = () => {verificationGeneration++; verification.textContent='Not checked'; verifyButton.hidden=true; checkedAt.hidden=true; technical.hidden=true; technicalFields.replaceChildren(); sessionDetails.replaceChildren();};
    const connectPanel = /** @type {HTMLElement} */ (root.querySelector('[data-tg-connect-panel]'));
    const connectionControls = /** @type {HTMLElement} */ (root.querySelector('[data-tg-connection-controls]'));
    const management = /** @type {HTMLElement} */ (root.querySelector('[data-tg-management]'));
    const disclosure = /** @type {HTMLElement} */ (root.querySelector('[data-tg-disclosure]'));
    const configForm = /** @type {HTMLFormElement} */ (root.querySelector('[data-tg-config]'));
    const challengeHeading = /** @type {HTMLElement} */ (root.querySelector('[data-tg-challenge-heading]'));
    const challengeInstruction = /** @type {HTMLElement} */ (root.querySelector('[data-tg-challenge-instruction]'));
    const challenge = /** @type {HTMLFormElement} */ (root.querySelector('[data-tg-challenge]'));
    const logoutForm = /** @type {HTMLFormElement} */ (root.querySelector('[data-tg-logout]'));
    const valueInput = /** @type {HTMLInputElement} */ (root.querySelector('#tg-value'));
    const continueButton = /** @type {HTMLButtonElement} */ (root.querySelector('[data-tg-continue]'));
    const delivery = /** @type {HTMLElement} */ (root.querySelector('[data-tg-delivery]'));
    const progressHeading = /** @type {HTMLElement} */ (root.querySelector('[data-tg-progress-heading]'));
    const status = /** @type {HTMLElement} */ (root.querySelector('[data-tg-status]'));
    const feedback = /** @type {HTMLElement} */ (root.querySelector('[data-tg-feedback]'));
    const identity = /** @type {HTMLElement} */ (root.querySelector('[data-tg-identity]'));
    const cancelButton = /** @type {HTMLButtonElement} */ (root.querySelector('[data-tg-cancel]'));
    const recovery = /** @type {HTMLElement} */ (root.querySelector('[data-tg-recovery]'));
    const recoveryDescription = /** @type {HTMLElement} */ (root.querySelector('[data-tg-recovery-description]'));
    let cleanupPending = false;
    const clearButton = /** @type {HTMLButtonElement} */ (root.querySelector('[data-tg-clear]'));
    const savedReason = /** @type {HTMLElement} */ (root.querySelector('[data-tg-saved-reason]'));
    const savedPanel = /** @type {HTMLElement} */ (root.querySelector('[data-tg-saved]'));
    const changeCredentials = /** @type {HTMLButtonElement} */ (root.querySelector('[data-tg-change-credentials]'));
    const reconnectButton = /** @type {HTMLButtonElement} */ (root.querySelector('[data-tg-reconnect]'));
    const resendButton = /** @type {HTMLButtonElement} */ (root.querySelector('[data-tg-resend]'));
    const newCodeButton = /** @type {HTMLButtonElement} */ (root.querySelector('[data-tg-new-code]'));
    const qrPanel = /** @type {HTMLElement} */ (root.querySelector('[data-tg-qr]'));
    const qrCanvas = /** @type {HTMLCanvasElement} */ (root.querySelector('[data-tg-qr-canvas]'));
    const qrStatus = /** @type {HTMLElement} */ (root.querySelector('[data-tg-qr-status]'));
    const qrValidity = /** @type {HTMLElement} */ (root.querySelector('[data-tg-qr-validity]'));
    const switchPhoneButton = /** @type {HTMLButtonElement} */ (root.querySelector('[data-tg-switch-phone]'));
    const switchQrButton = /** @type {HTMLButtonElement} */ (root.querySelector('[data-tg-switch-qr]'));
    /** @type {AbortController | null} */ let controller = null;
    /** @type {Connection | null} */ let connection = null;
    /** @type {Promise<void> | null} */ let work = null;
    /** @type {((value: string) => void) | null} */ let accept = null;
    /** @type {((reason: Error) => void) | null} */ let reject = null;
    let step = '', closed = false;
    let restoreGeneration = 0;
    /** @type {(() => Promise<void>) | null} */ let resendCode = null;
    /** @type {(() => Promise<void>) | null} */ let requestNewCode = null;
    /** @type {number | null} */ let codeDeadline = null;
    /** @type {ReturnType<typeof setInterval> | undefined} */ let codeTimer;
    let codeWorking = false;
    let resendAvailable = false;
    let rateLimitDeadline = 0;
    /** @type {(() => void) | null} */ let switchMethod = null;
    /** @type {number | null} */ let qrExpiry = null;
    let qrRendered = 0, qrScanned = false;
    /** @type {ReturnType<typeof setInterval> | undefined} */ let qrTimer;
    let qrDraw = Promise.resolve();
    let stopping = false;
    const cancelRetry = () => {};
    const clear = () => {
        valueInput.value = ''; challenge.hidden = true; challengeHeading.hidden = true; challengeInstruction.hidden = true; configForm.reset(); delivery.hidden = true;
            resendCode = null; requestNewCode = null; codeDeadline = null; codeWorking = false; resendAvailable = false; rateLimitDeadline = 0;
        clearQr(); switchQrButton.hidden = true;
        if (codeTimer !== undefined) clearInterval(codeTimer);
        codeTimer = undefined; resendButton.disabled = true; resendButton.hidden = false; newCodeButton.hidden = true;
        continueButton.disabled = false; newCodeButton.disabled = false;
    };
    const endChallenge = () => {
        accept = null; const pending = reject; reject = null;
        clear(); pending?.(new Error('Local setup cancelled.'));
    };
    const cancelled = () => {endChallenge(); controller?.abort();};
    const stepTitle = /** @type {HTMLElement} */ (root.querySelector('[data-tg-step]'));
    const setupHeading = /** @type {HTMLElement} */ (root.querySelector('[data-tg-connect-panel] h3'));
    const accountDetails = /** @type {HTMLDetailsElement} */ (root.querySelector('[data-tg-account]'));
    const accountSummary = /** @type {HTMLElement} */ (root.querySelector('[data-tg-account-summary]'));
    const idle = () => {
        setupHeading.after(status); progressHeading.hidden=true; connectedEpisode=false; autoQueued=false; invalidateVerification(); connectPanel.hidden = false; connectionControls.hidden = true; management.className = ''; aiSection.hidden = true; disclosure.hidden = false; controller = null; connection = null; clear(); configForm.hidden = false; reconnectButton.hidden = false; savedPanel.hidden = true;
        setupHeading.hidden = false; stepTitle.hidden = true; stepTitle.textContent = 'Application credentials'; accountDetails.hidden = true;
        logoutForm.hidden = true; cancelButton.hidden = true; identity.hidden = true;
    };
    const ui = {
        /** @param {string} next @param {string} [initial] @param {AbortSignal} [signal] @returns {Promise<string>} */
        ask(next, initial = '', signal = undefined) {
            controller?.signal.throwIfAborted();
            if (next !== 'code') {
                resendButton.hidden = true; newCodeButton.hidden = true;
                delivery.hidden = true;
                resendCode = null; requestNewCode = null;
                if (codeTimer !== undefined) clearInterval(codeTimer);
                codeTimer = undefined;
            }
            switchPhoneButton.hidden = next === 'password' || !switchMethod || qrPanel.hidden;
            switchQrButton.hidden = next === 'password' || !switchMethod || !qrPanel.hidden;
            progressHeading.hidden = true; status.textContent = '';
            valueInput.value = ''; step = next;
            challengeHeading.textContent = next === 'phone' ? 'Enter phone number' : next === 'code' ? 'Enter verification code' : 'Two-step verification';
            challengeInstruction.textContent = next === 'phone' ? 'Enter the phone number associated with your Telegram account.' : next === 'code' ? 'Enter the code sent by Telegram.' : 'Enter your Telegram two-step verification password.';
            challengeHeading.hidden = false; challengeInstruction.hidden = false;
            stepTitle.textContent = next === 'phone' ? '2 · Phone number' : next === 'code' ? '3 · Verification code' : 'Two-step verification';
            const label = /** @type {HTMLLabelElement} */ (root.querySelector('[data-tg-label]'));
            label.textContent = next === 'phone' ? 'Phone number' : next === 'code' ? 'Telegram code' : '2FA password';
            valueInput.id = next === 'password' ? 'current-password' : 'tg-value';
            label.htmlFor = valueInput.id;
            valueInput.type = next === 'phone' ? 'tel' : 'password';
            valueInput.inputMode = next === 'password' ? 'text' : next === 'phone' ? 'tel' : 'numeric';
            valueInput.autocomplete = next === 'phone' ? 'tel' : next === 'code' ? 'one-time-code' : 'current-password';
            valueInput.value = initial; challenge.hidden = false; valueInput.focus();
            return new Promise((resolve, fail) => {
                let settled = false;
                const onAbort = () => {
                    if (settled) return;
                    settled = true;
                    accept = null; reject = null; challenge.hidden = true;
                    signal?.removeEventListener('abort', onAbort); fail(signal?.reason ?? new Error('Authorization cancelled.'));
                };
                accept = value => {if (settled) return; settled = true; signal?.removeEventListener('abort', onAbort); resolve(value);};
                reject = error => {if (settled) return; settled = true; signal?.removeEventListener('abort', onAbort); fail(error);};
                signal?.addEventListener('abort', onAbort, {once: true});
            });
        },
        /** @param {(() => void)|null} callback */
        setMethodSwitch(callback) {
            switchMethod = callback;
            const visible = Boolean(callback);
            switchPhoneButton.hidden = !visible || qrPanel.hidden || step === 'password';
            switchQrButton.hidden = !visible || !qrPanel.hidden || step === 'password';
        },
        qrStarted() {progressHeading.hidden = true; status.textContent = ''; qrPanel.hidden = false; challenge.hidden = true; challengeHeading.hidden = true; challengeInstruction.hidden = true; qrStatus.textContent = 'Preparing a secure QR code…'; switchPhoneButton.hidden = !switchMethod; switchQrButton.hidden = true;},
        /** @param {string} url @param {Date} expires */
        async qrCode(url, expires) {
            const revision = ++qrRendered;
            qrExpiry = expires.getTime(); qrValidity.hidden = false; updateQrValidity();
            qrCanvas.hidden = true; clearQrCanvas();
            const drawing = qrDraw.then(async () => {
                if (revision !== qrRendered) return;
                const renderQrCode = await qrCodeProvider.resolve();
                await renderQrCode(qrCanvas, url);
                if (revision !== qrRendered) {clearQrCanvas(); return;}
                qrCanvas.hidden = false;
                qrStatus.textContent = qrScanned ? 'Telegram detected the QR scan and is completing authentication…' : '';
                updateQrValidity();
                if (qrTimer !== undefined) clearInterval(qrTimer);
                qrTimer = setInterval(updateQrValidity, 1000);
            });
            qrDraw = drawing.catch(() => {});
            return drawing;
        },
        qrScanned() {clearQr(); progressHeading.hidden = false; qrScanned = true; status.textContent = 'Telegram detected the QR scan and is completing authentication…';},
        qrPassword() {clearQr(); status.textContent = 'Telegram requires your two-step verification password.';},
        qrCleared: clearQr,
        /** @param {string} message */ status(message) {status.textContent = message;},
        /** @param {string} message */ feedback(message) {feedback.textContent = message;},
        /** @param {{type: string, nextType: string, timeout: number, beginning?: string}} metadata @param {() => Promise<void>} resend @param {() => Promise<void>} requestNew */
        codeChallenge(metadata, resend, requestNew) {
            resendCode = resend; requestNewCode = requestNew; codeDeadline = Date.now() + Math.max(0, metadata.timeout) * 1000;
            resendAvailable = metadata.nextType !== 'none'; newCodeButton.hidden = true; resendButton.hidden = false;
            delivery.textContent = deliveryDescription(metadata);
            delivery.hidden = false;
            updateResend();
            if (codeTimer !== undefined) clearInterval(codeTimer);
            codeTimer = setInterval(updateResend, 250);
        },
        /** @param {boolean} working */ codeWorking(working) {codeWorking = working; updateResend();},
        /** @param {() => Promise<void>} requestNew */ codeInvalidated(requestNew) {
            resendCode = null; requestNewCode = requestNew; resendAvailable = false; resendButton.hidden = true;
            newCodeButton.hidden = false; newCodeButton.disabled = codeWorking;
        },
        /** @param {string} message */ challengeUnsupported(message) {feedback.textContent = message; endChallenge();},
        /** @param {number} seconds */ rateLimited(seconds) {
            if (seconds > 0) rateLimitDeadline = Math.max(rateLimitDeadline, Date.now() + seconds * 1000);
            updateResend();
        },
        /** @param {unknown} user */ connected(user) {
            clear(); progressHeading.hidden = true; status.textContent = ''; configForm.hidden = true; savedPanel.hidden = true; recovery.hidden = true; identity.replaceChildren();
            setupHeading.hidden = true; stepTitle.hidden = true; disclosure.hidden = true; connectPanel.hidden = true; connectionControls.hidden = false; management.className = 'telegram-management'; aiSection.hidden = false;
            const normalized = accountIdentity(user);
            accountSummary.textContent = 'Telegram account';
            for (const [label, value] of [['Name', normalized.name], ['Username', normalized.username], ['Telegram user ID', normalized.id]]) {
                const dt = doc.createElement('dt'), dd = doc.createElement('dd');
                dt.textContent = label; dd.textContent = value.slice(0,256); identity.append(dt,dd);
            }
            identity.hidden = false; accountDetails.hidden = false; stepTitle.textContent = 'Account connected';
        },
    };
    function clearQr() {
        qrRendered++; qrExpiry = null; qrScanned = false;
        if (qrTimer !== undefined) clearInterval(qrTimer);
        qrTimer = undefined; qrCanvas.hidden = true;
        clearQrCanvas();
        qrStatus.textContent = ''; qrValidity.textContent = ''; qrValidity.hidden = true; qrPanel.hidden = true;
        switchPhoneButton.hidden = true;
    }
    function updateQrValidity() {
        if (qrExpiry === null) return;
        const remaining = Math.max(0, Math.ceil((qrExpiry - Date.now()) / 1000));
        qrValidity.textContent = remaining ? `QR code expires in ${remaining} seconds.` : 'QR code expired. Waiting for Telegram to provide a fresh code…';
        if (!remaining) {
            qrCanvas.hidden = true;
            clearQrCanvas();
            if (qrTimer !== undefined) clearInterval(qrTimer);
            qrTimer = undefined;
        }
    }
    function clearQrCanvas() {
        const context = qrCanvas.getContext('2d');
        if (context) context.clearRect(0, 0, qrCanvas.width, qrCanvas.height);
    }
    const updateResend = () => {
        const now = Date.now();
        const remaining = countdownSeconds({deadline: codeDeadline, now});
        const rateRemaining = countdownSeconds({deadline: rateLimitDeadline || null, now});
        resendButton.disabled = !resendAvailability({remaining, rateRemaining, nextAvailable: resendAvailable, callbackAvailable: Boolean(resendCode), working: codeWorking});
        resendButton.textContent = remaining > 0 ? `Resend code (${remaining}s)` : 'Resend code';
        newCodeButton.disabled = codeWorking || rateRemaining > 0;
        newCodeButton.textContent = rateRemaining > 0 ? `Request a new code (${rateRemaining}s)` : 'Request a new code';
        continueButton.disabled = codeWorking;
    };
    const onChallenge = (/** @type {Event} */ event) => {
        event.preventDefault();
        if (!accept || !challenge.reportValidity()) return;
        const value = step === 'password' ? valueInput.value : valueInput.value.trim();
        if (!value) return;
        const done = accept; accept = null; reject = null; valueInput.value = ''; challenge.hidden = true;
        feedback.textContent = ''; challengeHeading.hidden = true; challengeInstruction.hidden = true; progressHeading.hidden = false; status.textContent = 'Checking Telegram authorization…'; done(value);
    };
    const onResend = () => {if (!resendButton.disabled) void resendCode?.();};
    const onRequestNewCode = () => {if (!newCodeButton.disabled) void requestNewCode?.();};
    const onSwitchMethod = () => {if (!qrPanel.hidden) clearQr(); switchMethod?.();};
    const onConfig = (/** @type {Event} */ event) => {
        event.preventDefault(); if (closed || work || controller) return;
        const attempt = createAttemptId();
        const diagnose = createDiagnostic(attempt, undefined, logger);
        diagnose('form: submitted');
        if (!configForm.reportValidity()) {
            diagnose('credentials: invalid', {category: 'invalid_credentials'}, 'warn');
            return;
        }
        const data = new FormData(configForm);
        const config = {apiId: Number(data.get('apiId')), apiHash: String(data.get('apiHash')), phone: ''};
        if (!Number.isSafeInteger(config.apiId) || config.apiId <= 0 || !/^[a-f0-9]{32}$/i.test(config.apiHash)) {
            diagnose('credentials: invalid', {category: 'invalid_credentials'}, 'warn');
            return;
        }
        diagnose('credentials: valid');
        start(config, false, attempt, diagnose);
    };
    /** @param {{apiId: number, apiHash: string, phone: string}|undefined} config @param {boolean} [restoring] @param {string} [attempt] @param {ReturnType<typeof createDiagnostic>} [diagnose] */
    const start = (config, restoring = false, attempt = createAttemptId(), diagnose = createDiagnostic(attempt, undefined, logger)) => {
        if (closed || stopping || work || controller) return;
        const generation=++restoreGeneration;
        cancelRetry();
        activeDiagnostic = diagnose;
        diagnose('connect: started', {mode: restoring ? 'session_restore' : 'interactive'});
        clear(); connectPanel.hidden = true; configForm.hidden = true; disclosure.hidden = true; savedPanel.hidden = true; feedback.textContent = ''; controller = new AbortController();
        recovery.hidden=true; progressHeading.after(status); progressHeading.hidden=false; status.textContent = 'Preparing connection…';
        cancelButton.hidden = false;
        work = (async () => {
            try {
                connection = await runtime.connectInteractive({config, ui, signal:controller?.signal, attempt, logger, diagnostic:diagnose});
                if (closed || generation!==restoreGeneration || controller?.signal.aborted) return;
                const connected = connection;
                if (!connected) throw Error('Telegram connection is unavailable.');
                diagnose('setup: connection_ready');
                recovery.hidden=true; status.textContent = '';
                cancelButton.hidden = true;
                logoutForm.hidden = false;
                beginEpisode();
            } catch (error) {
                if (closed || generation!==restoreGeneration) return;
                const wasCancelled = controller?.signal.aborted;
                const summary = safeErrorSummary(error);
                diagnose('setup: connection_failed', {category: wasCancelled ? 'cancelled' : summary.code, errorClass: summary.errorClass}, wasCancelled ? 'warn' : 'error');
                idle(); status.textContent = wasCancelled ? 'Connection cancelled.' : 'Telegram connection unavailable. Check application credentials, connectivity or account challenges, then try again.';
                const saved = await runtime.loadCredentials();
                if (closed || generation !== restoreGeneration) return;
                savedPanel.hidden = !saved; configForm.hidden = Boolean(saved); disclosure.hidden = Boolean(saved); setupHeading.textContent = saved ? 'Reconnect Telegram' : 'Connect Telegram';
                recovery.hidden = wasCancelled;
                if (!wasCancelled) recoveryDescription.textContent = 'If you cannot reconnect or disconnect, you can remove local Telegram data. Check Settings → Devices in Telegram to confirm the session has ended.';
            } finally {
                activeDiagnostic = null;
                work = null;
            }
        })();
    };
    const restore = async () => {
        if (closed || stopping || work || controller) return;
        const generation = ++restoreGeneration;
        try {
            await runtime.ready;
            if (closed || generation !== restoreGeneration) return;
            if (runtime.getState?.().status === 'ready') {
                connection = await runtime.getConnection();
                if (closed || generation !== restoreGeneration) return;
                if (!connection) throw Object.assign(Error('Telegram connection is unavailable.'), {code:'unavailable'});
                const user = connection.user ?? await session.readIdentity();
                if (closed || generation !== restoreGeneration) return;
                ui.connected(user);
                status.textContent = '';
                logoutForm.hidden = false;
                beginEpisode();
                return;
            }
            const state=runtime.getState();
            if(state.status==='failed') savedReason.textContent='The saved Telegram connection could not be restored. Reconnect using your saved settings.';
            const credentials=await runtime.loadCredentials();
            if (closed || generation !== restoreGeneration) return;
            savedPanel.hidden=!credentials; configForm.hidden=Boolean(credentials); disclosure.hidden=Boolean(credentials); setupHeading.textContent = credentials ? 'Reconnect Telegram' : 'Connect Telegram';
            recovery.hidden = state.status !== 'failed';
            if(state.status==='failed') {
                recovery.hidden=false;
                recoveryDescription.textContent='If you cannot disconnect, you can remove local Telegram data. This does not confirm that Telegram ended the session; check Settings → Devices in Telegram.';
                clearButton.textContent='Remove local Telegram data';
            }
        }
        catch (error) {
            if (closed || generation !== restoreGeneration) return;
            const summary = safeErrorSummary(error);
            startup('setup: restoration_failed', {category: summary.code, errorClass: summary.errorClass}, 'warn');
            feedback.textContent = 'Saved Telegram connection unavailable. Local storage requires review.';
        }
    };
    changeCredentials.addEventListener('click', () => {setupHeading.textContent = 'Connect Telegram'; savedPanel.hidden = true; configForm.hidden = false; disclosure.hidden = false;});
    const onReconnect = () => {
        if(closed||work||controller||stopping) return;
        void runtime.loadCredentials().then((/** @type {{apiId:number,apiHash:string,phone:string}|null} */ config)=>{
            if(config) start(config,false);
            else status.textContent='No saved Telegram application credentials are available. Enter them below to reconnect.';
        }).catch((/** @type {unknown} */ error)=>{
            const summary = safeErrorSummary(error);
            startup('setup: saved_credentials_unavailable', {category: summary.code, errorClass: summary.errorClass}, 'warn');
            status.textContent='Saved Telegram credentials are unavailable in this browser.';
        });
    };
    const stop = async (message = 'Connection closed. Saved Telegram settings are retained.') => {
        cancelled(); await work;
        const current=connection;connection=null;
        try {if(current)await runtime.closeConnection();} finally {idle(); status.textContent = message;}
    };
    const onCancel = () => {
        if (stopping || !work && !controller) return;
        stopping = true;
        cancelRetry();
        cancelled();
        void (async()=>{
            try {
                await work;
                idle();
                status.textContent = 'Connection cancelled.';
                savedPanel.hidden = !(await runtime.loadCredentials()); configForm.hidden = !savedPanel.hidden; disclosure.hidden = !savedPanel.hidden; setupHeading.textContent = savedPanel.hidden ? 'Connect Telegram' : 'Reconnect Telegram';
            } catch(error) {
                const summary=safeErrorSummary(error);
                startup('setup: cancellation_failed',{category:summary.code,errorClass:summary.errorClass},'warn');
                status.textContent='Connection cancellation could not be confirmed.';
            } finally {stopping=false;}
        })();
    };
    const onLogout = (/** @type {Event} */ event) => {
        event.preventDefault(); if (!connection || work || stopping || !logoutForm.reportValidity()) return;
        if (!view?.confirm('This attempts to end this Desk’s Telegram session and removes saved Telegram credentials and local Telegram data from this browser. Connecting again requires setup and authorization. Office and AI permissions stay unchanged.')) return;
        logoutForm.hidden = true; status.textContent = 'Disconnecting Telegram…';
        work = (async () => {
            try {
                cancelRetry(); const outcome=await runtime.logout(); idle();
                const generation=verificationGeneration;
                cleanupPending=!outcome.cleaned || outcome.durableStop===false;
                recovery.hidden=!cleanupPending;
                recoveryDescription.textContent='Local Telegram data could not be fully removed. Close other Desk or Office tabs and retry.';
                clearButton.textContent='Retry local cleanup';
                status.textContent=outcome.durableStop===false ? 'Local shutdown could not be preserved. Close other Desk views and retry cleanup; check Settings → Devices in Telegram.' : outcome.cleaned ? 'Local Telegram data was removed. Local shutdown was requested; another Desk view may still be active. Telegram session termination is not confirmed; check Settings → Devices in Telegram.' : 'Local shutdown was requested, but another Desk view may still be active. Telegram session termination is not confirmed; check Settings → Devices in Telegram. Local cleanup is incomplete; close other Desk views and retry.';
                void outcome.confirmation.then(confirmed=>{
                    if(!confirmed || closed || generation!==verificationGeneration || outcome.durableStop===false)return;
                    status.textContent=outcome.cleaned ? 'Telegram disconnected and local Telegram data removed.' : 'Telegram ended the session, but local cleanup is incomplete.';
                });
            } catch (error) {
                const summary = safeErrorSummary(error);
                startup('setup: logout_failed', {category: summary.code, errorClass: summary.errorClass}, 'error');
                idle(); cleanupPending=true; recovery.hidden=false;
                recoveryDescription.textContent='Local cleanup could not be completed. Close other Desk or Office tabs and retry.';
                clearButton.textContent='Retry local cleanup';
                status.textContent='Telegram disconnection could not be confirmed and local cleanup is incomplete. Check Settings → Devices in Telegram.';
            }
            finally {work = null;}
        })();
    };
    if (['starting','restoring'].includes(runtime.getState?.().status)) {
        recovery.hidden=false;
        recoveryDescription.textContent='If connection is taking too long, you can remove local Telegram data. This does not confirm that Telegram ended the session; check Settings → Devices in Telegram.';
    }
    const onClear = () => {
        if (closed||stopping||(work&&!controller)) return;
        if (!cleanupPending && !view?.confirm('Remove local Telegram data from this browser? This does not confirm that Telegram ended the session.')) return;
        stopping=true; clearButton.disabled=true; restoreGeneration++;
        void (async()=>{
            try {
                if (!connection) cancelled();
                await runtime.removeData();
                idle(); recovery.hidden=true; cleanupPending=false;
                activeDiagnostic?.('setup: resource_data_removed');
                status.textContent='Telegram data was removed from this browser.';
            } catch (error) {
                const summary = safeErrorSummary(error);
                startup('setup: data_removal_failed', {category: summary.code, errorClass: summary.errorClass}, 'error');
                status.textContent='Telegram data removal could not be confirmed. Check browser storage and try again.';
                clearButton.disabled=false;
            } finally {stopping=false;clearButton.disabled=false;}
        })();
    };
    /** @param {{ready:boolean;owner:boolean}} state */
    const onSessionChange = state => {
        const resourceState=runtime.getState?.();
        if(resourceState?.status!=='ready'&&connection&&!work&&!stopping&&!closed){
            const wasRemote=connection.remote;connection=null;idle();status.textContent='Telegram connection closed in another view.';
            if(wasRemote)void runtime.restore().then(()=>restore());
            return;
        }
        if(resourceState?.status==='ready'&&state.ready&&!state.owner&&!connection&&!work&&!stopping&&!closed)void runtime.restore().then(()=>restore());
    };
    const unsubscribeSession=session.onChange?.((/** @type {{ready:boolean,owner:boolean,ownerId?:string|null}} */ state)=>{
        const key=state.ready ? `${state.ownerId ?? ''}:${state.owner}` : null;
        if (connectedEpisode && (!state.ready || key !== lastSessionKey)) {connectedEpisode=false;autoQueued=false;invalidateVerification();}
        lastSessionKey=key; onSessionChange(state);
        if (state.ready && runtime.getState?.().status==='ready' && !connectedEpisode && !work && !stopping && !closed) void restore();
    });
    /** @param {{status:string}} state */
    const onRuntimeChange = state => {
        if (closed || stopping || work || controller) return;
        if (state.status === 'ready') void restore();
    };
    const unsubscribeRuntime=runtime.onChange?.(onRuntimeChange);
    function beginEpisode() {
        if(connectedEpisode || closed) return;
        connectedEpisode=true;
        const state=session.getCoordinationState?.();
        lastSessionKey=state?.ready ? `${state.ownerId ?? ''}:${state.owner}` : lastSessionKey;
        if(verifyInFlight) {autoQueued=true;return;}
        void onVerify();
    }
    async function onVerify() {
        if(verifyInFlight || closed || !connectedEpisode)return;
        verifyInFlight=true;
        const generation=++verificationGeneration;
        const attempt=createAttemptId();
        const log=createDiagnostic(attempt,undefined,{info:(...args)=>{console.info(...args);logger?.info?.(...args);},error:(...args)=>{console.error(...args);logger?.error?.(...args);}});
        log('verification: started');
        log(session.getCoordinationState?.().owner ? 'verification: local_owner' : 'verification: remote_owner');
        sessionDetails.replaceChildren(); technicalFields.replaceChildren(); technical.hidden=true; checkedAt.hidden=true; verification.textContent='Checking session…'; verifyButton.hidden=true; verifyButton.disabled=true;
        try {
            const result=await session.verifySession(attempt,stage=>log(`verification: ${stage}`));
            if (generation!==verificationGeneration || closed) {log('verification: discarded',{category:'verification_owner_unavailable'},'warn');return;}
            log('verification: completed');
            verification.textContent='Verified'; verifyButton.textContent='Refresh verification'; verifyButton.hidden=false;
            checkedAt.textContent=`Checked at: ${formatTime(result.verifiedAt)}`; checkedAt.hidden=false;

            const addRows=(target,entries)=>{for(const [label,value] of entries){if(value===undefined||value===null||value==='')continue;const dt=doc.createElement('dt'),dd=doc.createElement('dd');dt.textContent=label;dd.textContent=String(value);target.append(dt,dd);}};
            const date=value=>typeof value==='number' && Number.isFinite(value) && value>0 ? formatTime(value*1000) : null;
            addRows(sessionDetails,[['Application',result.appName],['Platform',result.platform],['Created',date(result.dateCreated)],['Last active',date(result.dateActive)],['IP address',result.ip]]);
            addRows(technicalFields,[['Device string',result.deviceModel],['Application version',result.appVersion],['System version',result.systemVersion]]);
            technical.hidden=!(result.deviceModel||result.appVersion||result.systemVersion);
        } catch (error) {const summary=safeErrorSummary(error);log('verification: failed',{category:summary.code,errorClass:summary.errorClass},'error');if(generation===verificationGeneration&&!closed){verification.textContent='Could not verify. Check your connection or Telegram Settings → Devices.';verifyButton.textContent='Retry verification';verifyButton.hidden=false;}}
        finally {verifyInFlight=false;verifyButton.disabled=false;if(autoQueued && connectedEpisode && !closed){autoQueued=false;void onVerify();}}
    }
    verifyButton.addEventListener('click',onVerify);
    configForm.addEventListener('submit', onConfig); challenge.addEventListener('submit', onChallenge);
    cancelButton.addEventListener('click', onCancel); logoutForm.addEventListener('submit', onLogout);
    clearButton.addEventListener('click', onClear);
    reconnectButton.addEventListener('click',onReconnect);
    resendButton.addEventListener('click', onResend);
    newCodeButton.addEventListener('click', onRequestNewCode);
    switchPhoneButton.addEventListener('click', onSwitchMethod); switchQrButton.addEventListener('click', onSwitchMethod);
    await restore();
    return {async close() {
        closed = true; invalidateVerification(); verifyButton.removeEventListener('click',onVerify); cancelRetry();
        restoreGeneration++;
        if(controller)controller.abort();
        unsubscribeSession?.();
        unsubscribeRuntime?.();
        view?.removeEventListener('securitypolicyviolation', onCspViolation);
        configForm.removeEventListener('submit', onConfig); challenge.removeEventListener('submit', onChallenge);
        cancelButton.removeEventListener('click', onCancel); logoutForm.removeEventListener('submit', onLogout);
        clearButton.removeEventListener('click', onClear);
        reconnectButton.removeEventListener('click',onReconnect);
        resendButton.removeEventListener('click', onResend); newCodeButton.removeEventListener('click', onRequestNewCode);
        switchPhoneButton.removeEventListener('click', onSwitchMethod); switchQrButton.removeEventListener('click', onSwitchMethod);
        await work; startup('setup: closed'); root.replaceChildren();
    }};
}
}

export const __deps__ = Object.freeze({default:Object.freeze({
    installationId:'Pde_Desk_Telegram_Web_app_preferences__installationId',
    session:'Pde_Desk_Telegram_Session$',
    countdownSeconds:'Pde_Desk_Telegram_Web_app_CodeDelivery__countdownSeconds',
    deliveryDescription:'Pde_Desk_Telegram_Web_app_CodeDelivery__deliveryDescription',
    resendAvailability:'Pde_Desk_Telegram_Web_app_CodeDelivery__resendAvailability',
    createAttemptId:'Pde_Desk_Telegram_Web_app_diagnostics__createAttemptId',
    createDiagnostic:'Pde_Desk_Telegram_Web_app_diagnostics__createDiagnostic',
    safeCspDirective:'Pde_Desk_Telegram_Web_app_diagnostics__safeCspDirective',
    safeCspResource:'Pde_Desk_Telegram_Web_app_diagnostics__safeCspResource',
    safeErrorSummary:'Pde_Desk_Telegram_Web_app_diagnostics__safeErrorSummary',
    qrCodeProvider:'~Pde_Desk_Telegram_Vendor_QrCode__renderQrCode',
})});
