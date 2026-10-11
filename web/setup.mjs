// @ts-check
import {connect} from './connect.mjs';

/**
 * Mount trusted human setup independently of PRT implementations. Container is the host's composition
 * boundary and resolves the same private Session singleton used by the Adapter.
 * @param {object} options
 * @param {HTMLElement} options.root
 * @param {{get: (token: string) => Promise<unknown>}} options.container
 * @param {typeof connect} [options.open]
 * @returns {Promise<{close: () => Promise<void>}>}
 */
export async function createSetup({root, container, open = connect}) {
    const session = /** @type {Pde_Desk_Telegram_Session} */ (await container.get('Pde_Desk_Telegram_Session$'));
    const doc = root.ownerDocument;
    const view = doc.defaultView;
    root.innerHTML = `<section aria-label="Telegram account setup">
        <h2>Telegram account</h2>
        <p>Your Telegram session stays in this browser. Connecting an account does not expose it to a Hub.</p>
        <p data-tg-status role="status" aria-live="polite">Not connected.</p>
        <form data-tg-config>
            <label for="tg-api-id">Telegram application API ID</label>
            <input id="tg-api-id" name="apiId" type="number" min="1" step="1" required autocomplete="off">
            <label for="tg-api-hash">Telegram application API hash</label>
            <input id="tg-api-hash" name="apiHash" type="password" pattern="[a-fA-F0-9]{32}" required autocomplete="off" spellcheck="false">
            <p class="note">Use your application credentials from my.telegram.org. They are used locally and are not sent to the PDE server. Re-enter them after reloading to restore your saved session.</p>
            <button>Connect Telegram</button>
        </form>
        <form data-tg-challenge hidden>
            <label for="tg-value" data-tg-label>Phone number</label>
            <input id="tg-value" name="value" type="tel" required autocomplete="tel" spellcheck="false" autocapitalize="off" enterkeyhint="done">
            <button>Continue</button>
        </form>
        <p data-tg-feedback role="alert"></p>
        <dl data-tg-identity hidden></dl>
        <button type="button" data-tg-close hidden>Cancel connection</button>
        <form data-tg-logout hidden>
            <label><input name="confirm" type="checkbox" required> Revoke this browser's Telegram authorization. PRT identity and Hub bindings stay in place.</label>
            <button>Log out of Telegram</button>
        </form>
    </section>`;
    const configForm = /** @type {HTMLFormElement} */ (root.querySelector('[data-tg-config]'));
    const challenge = /** @type {HTMLFormElement} */ (root.querySelector('[data-tg-challenge]'));
    const logoutForm = /** @type {HTMLFormElement} */ (root.querySelector('[data-tg-logout]'));
    const valueInput = /** @type {HTMLInputElement} */ (root.querySelector('#tg-value'));
    const status = /** @type {HTMLElement} */ (root.querySelector('[data-tg-status]'));
    const feedback = /** @type {HTMLElement} */ (root.querySelector('[data-tg-feedback]'));
    const identity = /** @type {HTMLElement} */ (root.querySelector('[data-tg-identity]'));
    const closeButton = /** @type {HTMLButtonElement} */ (root.querySelector('[data-tg-close]'));
    /** @type {AbortController | null} */ let controller = null;
    /** @type {Awaited<ReturnType<typeof connect>> | null} */ let connection = null;
    /** @type {Promise<void> | null} */ let work = null;
    /** @type {((value: string) => void) | null} */ let accept = null;
    /** @type {((reason: Error) => void) | null} */ let reject = null;
    let step = '', closed = false;
    const clear = () => {valueInput.value = ''; challenge.hidden = true; configForm.reset();};
    const endChallenge = () => {
        accept = null; const pending = reject; reject = null;
        clear(); pending?.(new Error('Local setup cancelled.'));
    };
    const cancelled = () => {endChallenge(); controller?.abort();};
    const idle = () => {
        controller = null; connection = null; clear(); configForm.hidden = false;
        logoutForm.hidden = true; closeButton.hidden = true; identity.hidden = true;
    };
    const ui = {
        /** @param {string} next @param {string} [initial] @returns {Promise<string>} */
        ask(next, initial = '') {
            controller?.signal.throwIfAborted();
            valueInput.value = ''; step = next;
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
            identity.hidden = false;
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
        clear(); configForm.hidden = true; feedback.textContent = ''; controller = new AbortController();
        closeButton.hidden = false; closeButton.textContent = 'Cancel connection';
        work = (async () => {
            try {
                connection = await open({session, config, ui, signal: controller?.signal});
                status.textContent = 'Connected to Telegram.'; closeButton.textContent = 'Close connection'; logoutForm.hidden = false;
            } catch (error) {
                const wasCancelled = controller?.signal.aborted;
                idle(); status.textContent = wasCancelled ? 'Connection cancelled.' : 'Telegram connection unavailable. Check application credentials, connectivity or account challenges, then try again.';
            } finally {work = null;}
        })();
    };
    const stop = async () => {
        cancelled(); await work;
        try {await connection?.close();} finally {idle(); status.textContent = 'Connection closed. Saved Telegram session is retained.';}
    };
    const onClose = () => {void stop().catch(() => {status.textContent = 'Connection cleanup unavailable. Reload before trying again.';});};
    const onLogout = (/** @type {Event} */ event) => {
        event.preventDefault(); if (!connection || work || !logoutForm.reportValidity()) return;
        const current = connection; logoutForm.hidden = true; closeButton.hidden = true;
        work = (async () => {
            try {await current.logout(); idle(); status.textContent = 'Logged out of Telegram.';}
            catch {idle(); status.textContent = 'Telegram logout could not be confirmed. Check Active Sessions in Telegram before reconnecting.';}
            finally {work = null;}
        })();
    };
    const pagehide = () => {clear(); void stop().catch(() => {});};
    configForm.addEventListener('submit', onConfig); challenge.addEventListener('submit', onChallenge);
    closeButton.addEventListener('click', onClose); logoutForm.addEventListener('submit', onLogout);
    view?.addEventListener('pagehide', pagehide);
    return {async close() {
        closed = true; view?.removeEventListener('pagehide', pagehide);
        configForm.removeEventListener('submit', onConfig); challenge.removeEventListener('submit', onChallenge);
        closeButton.removeEventListener('click', onClose); logoutForm.removeEventListener('submit', onLogout);
        await stop(); root.replaceChildren();
    }};
}
