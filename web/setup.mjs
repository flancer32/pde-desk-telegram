// @ts-check
import {connect} from './connect.mjs';
import {preferences} from './preferences.mjs';

/**
 * Mount trusted local Telegram setup independently of PDE enrollment. Container is the Resource composition
 * boundary and resolves the same private Session singleton used by the Adapter.
 * @param {object} options
 * @param {HTMLElement} options.root
 * @param {{get: (token: string) => Promise<unknown>}} options.container
 * @param {typeof connect} [options.open]
 * @returns {Promise<{close: () => Promise<void>}>}
 */
export async function createSetup({root, container, open = connect}) {
    const saved = preferences();
    /** @type {{info: Function, warn: Function} | null} */ let logger = null;
    try {
        const provider = /** @type {{forSource: Function}} */ (await container.get('TeqFw_Log_Provider$'));
        logger = provider.forSource('Pde_Desk_Telegram_Browser_Setup');
    } catch {}
    /** @param {string} event @param {string} reason @param {boolean} [warning] */
    const record = (event, reason, warning = false) => {
        try {logger?.[warning ? 'warn' : 'info']('Telegram connection lifecycle.', {event, reason});} catch {}
    };
    const session = /** @type {Pde_Desk_Telegram_Session} */ (await container.get('Pde_Desk_Telegram_Session$'));
    const doc = root.ownerDocument;
    const view = doc.defaultView;
    root.innerHTML = `<section aria-label="Telegram account setup">
        <h2>Connect or restore Telegram</h2>
        <h3 data-tg-step>1 · Application credentials</h3>
        <p>Your Telegram session stays in this browser storage context. Trusted scripts running in that context can access its local data.</p>
        <p data-tg-status role="status" aria-live="polite">Not connected.</p>
        <form data-tg-config>
            <label for="tg-api-id">Telegram application API ID</label>
            <input id="tg-api-id" name="apiId" type="number" min="1" step="1" required autocomplete="off">
            <label for="tg-api-hash">Telegram application API hash</label>
            <input id="tg-api-hash" name="apiHash" type="password" pattern="[a-fA-F0-9]{32}" required autocomplete="off" spellcheck="false">
            <p class="note">Saved connection intent restores in this browser when possible. Close connection disables restoration without logging out of Telegram. Sign out also requests Telegram revocation.</p>
            <details><summary>Where to get API ID and hash</summary><p>Open <a href="https://my.telegram.org" target="_blank" rel="noopener noreferrer">my.telegram.org</a> and use your application API ID and hash. These credentials are used locally and are not sent to the PDE server.</p></details>
            <button>Connect Telegram</button>
        </form>
        <button type="button" data-tg-reconnect hidden>Reconnect saved Telegram account</button>
        <form data-tg-challenge hidden>
            <label for="tg-value" data-tg-label>Phone number</label>
            <input id="tg-value" name="value" type="tel" required autocomplete="tel" spellcheck="false" autocapitalize="off" enterkeyhint="done">
            <button>Continue</button>
        </form>
        <p data-tg-feedback role="alert"></p>
        <details data-tg-account hidden><summary>Account details</summary><dl data-tg-identity hidden></dl></details>
        <button type="button" data-tg-close hidden>Cancel connection</button>
        <details data-tg-actions hidden><summary>Sign out of Telegram</summary><form data-tg-logout hidden>
            <label><input name="confirm" type="checkbox" required> Revoke this browser's Telegram authorization. Office attachment, Gate Trust, and Consumer Access remain separate.</label>
            <button class="danger">Log out of Telegram</button>
        </form></details>
        <details><summary>Remove Telegram data from this browser</summary><p>This removes saved application credentials and the local Telegram session and chat cache. It does not change Desk installation, Office attachment, Gate Trust, or Consumer Access.</p><button type="button" data-tg-clear>Remove local Telegram data</button></details>
    </section>`;
    const configForm = /** @type {HTMLFormElement} */ (root.querySelector('[data-tg-config]'));
    const challenge = /** @type {HTMLFormElement} */ (root.querySelector('[data-tg-challenge]'));
    const logoutForm = /** @type {HTMLFormElement} */ (root.querySelector('[data-tg-logout]'));
    const valueInput = /** @type {HTMLInputElement} */ (root.querySelector('#tg-value'));
    const status = /** @type {HTMLElement} */ (root.querySelector('[data-tg-status]'));
    const feedback = /** @type {HTMLElement} */ (root.querySelector('[data-tg-feedback]'));
    const identity = /** @type {HTMLElement} */ (root.querySelector('[data-tg-identity]'));
    const closeButton = /** @type {HTMLButtonElement} */ (root.querySelector('[data-tg-close]'));
    const clearButton = /** @type {HTMLButtonElement} */ (root.querySelector('[data-tg-clear]'));
    const reconnectButton = /** @type {HTMLButtonElement} */ (root.querySelector('[data-tg-reconnect]'));
    /** @type {AbortController | null} */ let controller = null;
    /** @type {Awaited<ReturnType<typeof connect>> | null} */ let connection = null;
    /** @type {Promise<void> | null} */ let work = null;
    /** @type {((value: string) => void) | null} */ let accept = null;
    /** @type {((reason: Error) => void) | null} */ let reject = null;
    let step = '', closed = false;
    let suspended = false, stopping = false;
    /** @type {Promise<void> | null} */ let teardown = null;
    const cancelRetry = () => {};
    const clear = () => {valueInput.value = ''; challenge.hidden = true; configForm.reset();};
    const endChallenge = () => {
        accept = null; const pending = reject; reject = null;
        clear(); pending?.(new Error('Local setup cancelled.'));
    };
    const cancelled = () => {endChallenge(); controller?.abort();};
    const stepTitle = /** @type {HTMLElement} */ (root.querySelector('[data-tg-step]'));
    const accountDetails = /** @type {HTMLDetailsElement} */ (root.querySelector('[data-tg-account]'));
    const accountActions = /** @type {HTMLDetailsElement} */ (root.querySelector('[data-tg-actions]'));
    const idle = () => {
        controller = null; connection = null; clear(); configForm.hidden = false; reconnectButton.hidden = true;
        stepTitle.textContent = '1 · Application credentials'; accountDetails.hidden = true; accountActions.hidden = true; accountActions.open = false;
        logoutForm.hidden = true; closeButton.hidden = true; identity.hidden = true;
    };
    const ui = {
        /** @param {string} next @param {string} [initial] @returns {Promise<string>} */
        ask(next, initial = '') {
            controller?.signal.throwIfAborted();
            valueInput.value = ''; step = next;
            stepTitle.textContent = next === 'phone' ? '2 · Phone number' : next === 'code' ? '3 · Verification code' : '4 · Two-step verification';
            const label = /** @type {HTMLLabelElement} */ (root.querySelector('[data-tg-label]'));
            label.textContent = next === 'phone' ? 'Phone number' : next === 'code' ? 'Telegram code' : '2FA password';
            valueInput.id = next === 'password' ? 'current-password' : 'tg-value';
            label.htmlFor = valueInput.id;
            valueInput.type = next === 'phone' ? 'tel' : 'password';
            valueInput.inputMode = next === 'password' ? 'text' : next === 'phone' ? 'tel' : 'numeric';
            valueInput.autocomplete = next === 'phone' ? 'tel' : next === 'code' ? 'one-time-code' : 'current-password';
            valueInput.value = initial; challenge.hidden = false; valueInput.focus();
            return new Promise((resolve, fail) => {accept = resolve; reject = fail;});
        },
        /** @param {string} message */ status(message) {status.textContent = message;},
        /** @param {string} message */ feedback(message) {feedback.textContent = message;},
        /** @param {unknown} user */ connected(user) {
            clear(); identity.replaceChildren();
            const record = /** @type {{id?: unknown, firstName?: unknown, lastName?: unknown, username?: unknown}} */ (user);
            for (const [label, value] of [['ID', record.id], ['First name', record.firstName], ['Last name', record.lastName], ['Username', record.username]]) {
                if (typeof value !== 'string' && typeof value !== 'number') continue;
                const dt = doc.createElement('dt'), dd = doc.createElement('dd');
                dt.textContent = String(label); dd.textContent = String(value).slice(0, 256); identity.append(dt, dd);
            }
            identity.hidden = false; accountDetails.hidden = false; stepTitle.textContent = 'Account connected';
        },
    };
    const onChallenge = (/** @type {Event} */ event) => {
        event.preventDefault();
        if (!accept || !challenge.reportValidity()) return;
        const value = step === 'password' ? valueInput.value : valueInput.value.trim();
        if (!value) return;
        const done = accept; accept = null; reject = null; valueInput.value = ''; challenge.hidden = true;
        feedback.textContent = ''; status.textContent = 'Checking Telegram authorization…'; done(value);
    };
    const onConfig = (/** @type {Event} */ event) => {
        event.preventDefault(); if (closed || work || controller || !configForm.reportValidity()) return;
        const data = new FormData(configForm);
        const config = {apiId: Number(data.get('apiId')), apiHash: String(data.get('apiHash')), phone: ''};
        start(config);
    };
    /** @param {{apiId: number, apiHash: string, phone: string}} config @param {boolean} [restoring] */
    const start = (config, restoring = false) => {
        if (closed || suspended || stopping || work || controller) return;
        cancelRetry();
        record('telegram.connection_starting', restoring ? 'restoring' : 'requested');
        clear(); configForm.hidden = true; feedback.textContent = ''; controller = new AbortController();
        closeButton.hidden = false; closeButton.textContent = 'Cancel connection';
        work = (async () => {
            try {
                connection = await open({session, config, ui, signal: controller?.signal, silent:restoring});
                if (controller?.signal.aborted) return;
                try {await saved.save(config);} catch {feedback.textContent = 'Connected for this page only: local storage is unavailable. Automatic restoration cannot be saved.';}
                record('telegram.connection_ready', 'authorized');
                status.textContent = 'Connected to Telegram.'; closeButton.textContent = 'Close connection'; logoutForm.hidden = false; accountActions.hidden = false;
            } catch (error) {
                const wasCancelled = controller?.signal.aborted;
                record('telegram.connection_failed', wasCancelled ? 'cancelled' : 'unavailable', !wasCancelled);
                idle(); status.textContent = wasCancelled ? 'Connection cancelled.' : 'Telegram connection unavailable. Check application credentials, connectivity or account challenges, then try again.';
            } finally {
                work = null;
            }
        })();
    };
    const restore = async () => {
        if (closed || suspended || stopping || work || controller) return;
        try {
            const config = await saved.load();
            if (config) start(config, true);
            else reconnectButton.hidden=!(await saved.loadCredentials());
        }
        catch {feedback.textContent = 'Saved Telegram connection unavailable. Local storage requires review.';}
    };
    const onReconnect = () => {
        if(closed||work||controller||stopping) return;
        void saved.loadCredentials().then(config=>{
            if(config) start(config,false);
            else status.textContent='No saved Telegram application credentials are available. Enter them below to reconnect.';
        }).catch(()=>{status.textContent='Saved Telegram credentials are unavailable in this browser.';});
    };
    const stop = async (message = 'Connection closed. Saved Telegram settings are retained.') => {
        cancelled(); await work;
        try {await connection?.close();} finally {idle(); status.textContent = message;}
    };
    const onClose = () => {
        if (stopping) return;
        stopping = true; cancelRetry();
        if (!connection) cancelled();
        void (async () => {
            try {
                await work;
                await saved.disableRestoration();
                await stop('Automatic reconnect disabled. Telegram authorization remains stored locally until sign out or data removal.');
                reconnectButton.hidden=!(await saved.loadCredentials());
                record('telegram.connection_stopped', 'explicit_close');
            } catch {feedback.textContent = 'Automatic restoration could not be disabled. Retry Close connection before leaving this browser.'; closeButton.hidden = false;}
            finally {stopping = false;}
        })();
    };
    const onLogout = (/** @type {Event} */ event) => {
        event.preventDefault(); if (!connection || work || stopping || !logoutForm.reportValidity()) return;
        const current = connection; logoutForm.hidden = true; closeButton.hidden = true;
        work = (async () => {
            try {cancelRetry(); await saved.clear(); await current.logout(); record('telegram.signed_out', 'explicit_logout'); idle(); status.textContent = 'Logged out of Telegram.';}
            catch {status.textContent = 'Telegram logout could not be confirmed. Retry or check Active Sessions in Telegram.'; logoutForm.hidden = false; closeButton.hidden = false;}
            finally {work = null;}
        })();
    };
    const onClear = () => {
        if (closed||stopping||work) return;
        if (!view?.confirm('Remove Telegram credentials, authorization, and cached chat data from this browser?')) return;
        stopping=true; clearButton.disabled=true;
        void (async()=>{
            try {
                if (!connection) cancelled();
                await work;
                await stop();
                await saved.clearResourceData();
                record('telegram.resource_data_removed','explicit_request');
                status.textContent='Telegram data was removed from this browser.';
            } catch {
                status.textContent='Telegram data removal could not be confirmed. Check browser storage and try again.';
                clearButton.disabled=false;
            } finally {stopping=false;}
        })();
    };
    const pagehide = () => {suspended = true; record('telegram.connection_paused', 'pagehide'); cancelRetry(); clear(); teardown = stop().catch(() => {});};
    const resume = () => {suspended = false; void (async () => {await teardown; await work; await restore();})();};
    configForm.addEventListener('submit', onConfig); challenge.addEventListener('submit', onChallenge);
    closeButton.addEventListener('click', onClose); logoutForm.addEventListener('submit', onLogout);
    clearButton.addEventListener('click', onClear);
    reconnectButton.addEventListener('click',onReconnect);
    view?.addEventListener('pagehide', pagehide);
    view?.addEventListener('pageshow', resume);
    view?.addEventListener('online', resume);
    await restore();
    return {async close() {
        closed = true; cancelRetry(); view?.removeEventListener('pagehide', pagehide);
        view?.removeEventListener('pageshow', resume); view?.removeEventListener('online', resume);
        configForm.removeEventListener('submit', onConfig); challenge.removeEventListener('submit', onChallenge);
        closeButton.removeEventListener('click', onClose); logoutForm.removeEventListener('submit', onLogout);
        clearButton.removeEventListener('click', onClear);
        reconnectButton.removeEventListener('click',onReconnect);
        await stop(); root.replaceChildren();
    }};
}
