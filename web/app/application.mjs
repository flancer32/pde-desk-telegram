// @ts-check

/**
 * @namespace Pde_Desk_Telegram_Web_Application
 * @description Composes Telegram's Resource presentation and common Desk metadata.
 */
import {adapter, createSetup, resourceLifecycle, getResourceRuntime} from './resource.mjs';
import {readDiagnostics, onDiagnosticsChange} from './diagnostics.mjs';

export const adapters = Object.freeze([adapter]);
export const defaultExposition = Object.freeze(adapter.operations.map((/** @type {any} */ operation) => operation.code));
export const resourceName = 'Telegram Desk';
export const resourceVersion = '0.3.0';
export const resourceEntryPoint = '/telegram';

const operationLabels = Object.freeze({
    get_me: 'Read account identity',
    get_peer: 'Read a peer',
    find_peers: 'Find peers',
    list_dialogs: 'List chats',
    list_messages: 'List messages',
    get_messages: 'Get messages',
    search_messages: 'Search messages',
    send_text: 'Send text',
    edit_message: 'Edit a message',
    forward_messages: 'Forward text messages',
    mark_read: 'Mark history as read',
});
const operationGroups = Object.freeze(Object.fromEntries(defaultExposition.map((/** @type {string} */ code) => [
    code, ['send_text', 'edit_message', 'forward_messages', 'mark_read'].includes(code) ? 'write' : 'read',
])));
const operationEffects = Object.freeze({
    send_text: 'Sends a Telegram text message.',
    edit_message: 'Changes the text of a Telegram message.',
    forward_messages: 'Forwards inspected text-only messages.',
    mark_read: 'Marks Telegram history as read.',
});
const operationNotes = Object.freeze({
    get_me: 'Returns the connected Telegram account identity.',
    get_peer: 'Resolves one exact peer available to this Telegram account.',
    find_peers: 'Searches this account’s contacts and supported public usernames.',
    list_dialogs: 'Lists chats available to this account.',
    list_messages: 'Reads bounded message history for one peer.',
    get_messages: 'Reads selected messages from one peer.',
    search_messages: 'Searches Telegram messages; provider coverage is not exhaustive.',
    send_text: 'Can send a message to any peer available to this Telegram account.',
    edit_message: 'Can edit a message available to this Telegram account.',
    forward_messages: 'Can forward text-only messages available to this Telegram account.',
    mark_read: 'Can mark history as read for a peer available to this Telegram account.',
});
export const policyPresentation = Object.freeze({
    scopeDescription:'Allowed operations can access any chat available to this Telegram account; there is no per-chat restriction.',
    effectsDescription:'Write operations can send or edit text, forward text-only messages, and mark history as read.',
    reviewWarning:'Review account-wide access and write effects before saving.',
    operationLabels, operationGroups, operationEffects, operationNotes,
});
export {operationLabels, operationGroups, operationEffects, operationNotes};
export {resourceLifecycle};

/** @param {any} input @returns {any} */
function mountResourcePresentation(input) {
    const {document, container, logger} = input;
    if (!document?.createElement || !container?.append) throw Error('Telegram Resource presentation mount is unavailable');

    document.title = 'Telegram Account · Telegram Desk';
    const stylesheet = document.createElement('link');
    stylesheet.rel = 'stylesheet';
    stylesheet.href = '/own/assets/application.css';
    document.head.append(stylesheet);
    const icon = document.createElement('link');
    icon.rel = 'icon';
    icon.type = 'image/png';
    icon.href = '/own/assets/application-mark.png';
    document.head.append(icon);

    const resourceRoot = document.createElement('section');
    resourceRoot.className = 'telegram-resource';
    resourceRoot.setAttribute('aria-labelledby', 'telegram-resource-heading');
    const heading = document.createElement('h1');
    heading.id = 'telegram-resource-heading';
    heading.textContent = 'Telegram account';
    const description = document.createElement('p');
    description.textContent = 'Connect this browser’s Telegram account. An AI can use only the operations allowed by the separate saved Policy for its enrollment.';
    const state = document.createElement('p');
    state.className = 'telegram-resource-state';
    state.setAttribute('role', 'status');
    state.setAttribute('aria-live', 'polite');
    const setupRoot = document.createElement('div');
    setupRoot.className = 'telegram-account-setup';
    const help = document.createElement('p');
    const helpLink = document.createElement('a');
    helpLink.href = '/help/connect';
    helpLink.textContent = 'Read Telegram setup and connection help';
    help.append(helpLink);
    const diagnosticsPanel = document.createElement('details');
    diagnosticsPanel.className = 'telegram-diagnostics';
    const diagnosticsHeading = document.createElement('summary');
    diagnosticsHeading.textContent = 'Telegram diagnostics';
    const diagnosticsDescription = document.createElement('p');
    diagnosticsDescription.textContent = 'Recent Resource lifecycle and connection events from this browser document. Credentials, login input, messages and Telegram objects are not included.';
    const diagnosticsList = document.createElement('ol');
    diagnosticsList.setAttribute('aria-live', 'polite');
    diagnosticsPanel.append(diagnosticsHeading, diagnosticsDescription, diagnosticsList);
    resourceRoot.append(heading, description, state, setupRoot, help, diagnosticsPanel);
    container.append(resourceRoot);

    const runtime = input.runtime ?? getResourceRuntime();
    let stopped = false;
    let setupHandle = /** @type {{close:()=>Promise<void>}|null} */ (null);
    let unsubscribe = /** @type {(()=>void)|undefined} */ (undefined);
    const renderDiagnostics = (/** @type {readonly any[]} */ records = readDiagnostics()) => {
        diagnosticsList.replaceChildren();
        if (!records.length) {
            const empty = document.createElement('li');
            empty.textContent = 'No Telegram diagnostics recorded in this page yet.';
            diagnosticsList.append(empty);
            return;
        }
        for (const record of records.slice(-50)) {
            const item = document.createElement('li');
            item.dataset.level = record.level;
            item.textContent = [record.phase, record.outcome, record.reason, `${record.elapsedMs} ms`].filter(Boolean).join(' · ');
            diagnosticsList.append(item);
        }
    };
    /** @param {{status?:string}|null|undefined} value */
    const updateState = value => {
        if (stopped) return;
        switch (value?.status) {
            case 'ready': state.textContent = 'Telegram is ready.'; break;
            case 'not-configured':
            case 'failed': state.textContent = 'Telegram is not connected. Use the controls below to connect or retry.'; break;
            case 'starting':
            case 'restoring': state.textContent = 'Checking Telegram connection…'; break;
            default: state.textContent = 'Telegram status unavailable.';
        }
    };
    if (runtime) {
        unsubscribe = runtime.onChange?.(updateState);
        updateState(runtime.getState?.());
    } else {
        state.textContent = 'Telegram status unavailable.';
    }
    renderDiagnostics();
    const unsubscribeDiagnostics = onDiagnosticsChange(renderDiagnostics);
    const setupPromise = createSetup({root:setupRoot, logger:logger?.forSource?.('Pde_Desk_Telegram_Setup'), runtime});
    void setupPromise.then((/** @type {{close:()=>Promise<void>}} */ handle) => {
        setupHandle = handle;
        if (stopped) return handle.close();
    }).catch(() => {
        if (!stopped) state.textContent = 'Telegram setup could not be initialized in this browser context.';
    });

    return Object.freeze({
        async close() {
            if (stopped) return;
            stopped = true;
            unsubscribe?.();
            unsubscribeDiagnostics();
            const handle = setupHandle ?? await setupPromise.catch(() => null);
            await handle?.close();
            resourceRoot.remove();
        },
    });
}

export const resourcePresentation = Object.freeze({mount:mountResourcePresentation});

export const __deps__ = Object.freeze({resourceLifecycle:Object.freeze({start:'Pde_Desk_Telegram_Web_app_resourceRuntime$'})});
