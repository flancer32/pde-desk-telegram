// @ts-check

/**
 * @namespace Pde_Desk_Telegram_Web_Handler_Delegation
 * @description Completes the bounded Telegram message-send Permission configuration.
 */

const PATH = '/api/v1/desk/telegram/delegations/messages-send';
const CAPABILITY = 'telegram.messages.send';
const MAX_BODY_SIZE = 16384;

/** @param {any} response @param {number} status @param {unknown} value @returns {void} */
function json(response, status, value) { response.writeHead(status, {'cache-control': 'no-store', 'content-type': 'application/json; charset=utf-8', 'x-content-type-options': 'nosniff'}); response.end(JSON.stringify(value)); }

/** @param {any} request @returns {Promise<Record<string, unknown>|undefined>} */
function body(request) {
    if (!String(request.headers?.['content-type'] ?? '').toLowerCase().startsWith('application/json')) return Promise.resolve(undefined);
    return new Promise((resolve) => {
        const chunks = []; let size = 0; let finished = false;
        /** @param {Record<string, unknown>|undefined} value @returns {void} */
        const finish = (value) => { if (!finished) { finished = true; resolve(value); } };
        request.on('data', (chunk) => { size += chunk.length; if (size <= MAX_BODY_SIZE) chunks.push(chunk); else finish(undefined); });
        request.once('error', () => finish(undefined));
        request.once('end', () => { if (size > MAX_BODY_SIZE) return finish(undefined); try { const value = JSON.parse(Buffer.concat(chunks).toString('utf8')); finish(value && typeof value === 'object' && !Array.isArray(value) ? value : undefined); } catch { finish(undefined); } });
    });
}

export default class DelegationHandler {
    /**
     * @param {object} deps
     * @param {TeqFw_Web_Back_Dto_Info__Factory} deps.dtoInfoFactory
     * @param {TeqFw_Web_Back_Enum_Stage} deps.STAGE
     * @param {Pde_Desk_Telegram_Api_Desk} deps.desk
     * @param {any} deps.configuration
     */
    constructor({dtoInfoFactory, STAGE, desk, configuration}) {
        this.info = dtoInfoFactory.create({name: 'Pde_Desk_Telegram_Web_Handler_Delegation', stage: STAGE.PROCESS, after: ['Pde_Runtime_Web_Handler_DeskGuard'], before: ['TeqFw_Web_Back_Handler_Static']});
        /** @param {TeqFw_Web_Back_Pipeline_RequestContext} context @returns {Promise<void>} */
        this.handle = async function(context) {
            const url = new URL(context.request.url ?? '/', 'http://localhost');
            if (url.pathname !== PATH) return;
            const values = context.request.method === 'POST' ? await body(context.request) : undefined;
            const configurationSession = url.searchParams.get('configurationSession') ?? values?.configurationSession;
            const personSessionKey = /** @type {string|undefined} */ (context.data.ownerSessionKey);
            if (!personSessionKey || typeof configurationSession !== 'string' || !configuration.isAvailable({configurationSession, personSessionKey, capabilityId: CAPABILITY})) { json(context.response, 409, {error: 'configuration_session_invalid'}); context.completed = true; return; }
            if (context.request.method === 'GET') {
                const outcome = await desk.execute('telegram.chat.list', {limit: 100});
                const chats = outcome.status === 'success' && outcome.result && typeof outcome.result === 'object' ? /** @type {{chats?: unknown}} */ (outcome.result).chats : undefined;
                json(context.response, Array.isArray(chats) ? 200 : 409, Array.isArray(chats) ? {chats} : {error: 'telegram_chats_unavailable'});
            } else if (context.request.method === 'POST') {
                try { json(context.response, 201, {delegation: await configuration.complete({configurationSession, personSessionKey, capabilityId: CAPABILITY, permission: {chatIds: values?.chatIds}})}); }
                catch { json(context.response, 400, {error: 'invalid_delegation_configuration'}); }
            } else json(context.response, 405, {error: 'method_not_allowed'});
            context.completed = true;
        };
        /** @returns {TeqFw_Web_Back_Dto_Info} */
        this.getRegistrationInfo = function() { return this.info; };
    }
}

export const __deps__ = Object.freeze({default: Object.freeze({dtoInfoFactory: 'TeqFw_Web_Back_Dto_Info__Factory$', STAGE: 'TeqFw_Web_Back_Enum_Stage$', desk: 'Pde_Desk_Telegram_Api_Desk$', configuration: 'Pde_Runtime_Security_DelegationConfiguration$'})});
