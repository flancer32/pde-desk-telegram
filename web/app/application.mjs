// @ts-check

/**
 * @namespace Pde_Desk_Telegram_Web_Application
 * @description Composes Telegram's Resource presentation with common Desk Web pages.
 */
import {adapter, session, createSetup, resourceLifecycle, getResourceRuntime} from './resource.mjs';

export const adapters = Object.freeze([adapter]);
export const defaultExposition = Object.freeze(adapter.operations.map(operation => operation.code));
export {resourceLifecycle};

/** @param {any} input @returns {any} */
function mountPresentation(input) {
    const {document, container, capabilities, mountPdePages, route, officeContext, ready, logger} = input;
    if (typeof ready !== 'function') throw Error('Desk loading readiness callback is unavailable');
    if (typeof mountPdePages !== 'function') throw Error('Common PDE page presenter is unavailable');

    document.title = 'Telegram Desk';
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
    const heading = document.createElement('h2');
    heading.id = 'telegram-resource-heading';
    heading.textContent = 'Telegram account';
    const description = document.createElement('p');
    description.textContent = 'Connect and manage the Telegram account used by this Resource. Telegram setup and session state are independent of Office attachment and AI access.';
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
    resourceRoot.append(heading, description, state, setupRoot, help);

    /** @returns {void} */
    const updateState = () => {
        try {
            state.textContent = session.getCoordinationState().ready
                ? 'Telegram is ready in this Resource session.'
                : 'Telegram is not connected. Use the controls below to connect or restore the saved account.';
        } catch {
            state.textContent = 'Telegram session status is unavailable.';
        }
    };
    const unsubscribe = session.onChange?.(updateState);
    updateState();

    const pages = mountPdePages({document, container, capabilities,
        resource:{name:'Telegram Desk', version:'0.3.0', operations:adapter.operations}, officeContext, resourceRoot});
    pages.render({route});
    ready();
    /** @type {{close:()=>Promise<void>}|null} */ let setupHandle=null;
    let presentationClosed=false;
    void createSetup({root:setupRoot, logger:logger?.forSource?.('Pde_Desk_Telegram_Setup'), runtime:getResourceRuntime()}).then(handle=>{
        setupHandle=handle;
        if(presentationClosed)void handle.close();
    }).catch(() => {
        state.textContent = 'Telegram setup could not be initialized in this browser context.';
    });

    return Object.freeze({...pages, render(change) {
        pages.render(change);
        if (change?.route === null) updateState();
    }, close() {presentationClosed=true;unsubscribe?.();pages.close?.();void setupHandle?.close();}});
}

export const presentation = Object.freeze({mount:mountPresentation});
