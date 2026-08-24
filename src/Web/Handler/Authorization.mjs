// @ts-check

/**
 * @namespace Pde_Desk_Telegram_Web_Handler_Authorization
 * @description Serves the protected Owner-only Telegram QR authorization API.
 */

const PREFIX = '/api/v1/desk/telegram/authorization';
const MAX_BODY_SIZE = 4096;
const ROUTES = new Set([PREFIX, PREFIX + '/events', PREFIX + '/qr', PREFIX + '/password', PREFIX + '/cancel']);

/** @param {any} response @param {number} status @param {unknown} value */
function json(response, status, value) {
    if (response.headersSent) return;
    response.writeHead(status, {'cache-control': 'no-store', 'content-type': 'application/json; charset=utf-8', 'x-content-type-options': 'nosniff'});
    response.end(JSON.stringify(value));
}

/** @param {any} request @returns {Promise<Record<string, unknown>|undefined>} */
function body(request) {
    if (!String(request.headers?.['content-type'] ?? '').startsWith('application/json')) return Promise.resolve(undefined);
    return new Promise((resolve) => {
        const chunks = [];
        let size = 0;
        let ended = false;
        /** @param {Record<string, unknown>|undefined} value @returns {void} */
        const finish = (value) => { if (!ended) { ended = true; resolve(value); } };
        request.on('data', (chunk) => { size += chunk.length; if (size <= MAX_BODY_SIZE) chunks.push(chunk); else finish(undefined); });
        request.once('error', () => finish(undefined));
        request.once('end', () => {
            if (size > MAX_BODY_SIZE) return finish(undefined);
            try {
                const value = JSON.parse(Buffer.concat(chunks).toString('utf8'));
                finish(value && typeof value === 'object' && !Array.isArray(value) ? value : undefined);
            } catch { finish(undefined); }
        });
    });
}

/** @param {any} response @param {any} service @param {any} ownerGuard @param {string} ownerKey */
function sse(response, service, ownerGuard, ownerKey) {
    response.writeHead(200, {'cache-control': 'no-store', 'content-type': 'text/event-stream; charset=utf-8', 'x-content-type-options': 'nosniff'});
    let closed = false;
    /** @type {() => void} */
    let unsubscribe = () => {};
    let heartbeat;
    /** @returns {void} */
    const close = () => { if (closed) return; closed = true; if (heartbeat) clearInterval(heartbeat); unsubscribe(); if (!response.writableEnded) response.end(); };
    /** @param {any} value @returns {void} */
    const send = (value) => {
        if (closed) return;
        response.write('event: state\ndata: ' + JSON.stringify(value) + '\n\n');
        if (['ready', 'failed', 'expired', 'cancelled'].includes(value.state)) close();
    };
    unsubscribe = service.subscribe(ownerKey, send);
    heartbeat = setInterval(async () => {
        if (closed) return;
        try {
            if (!await ownerGuard.isActive(ownerKey)) { service.cancel(ownerKey); close(); return; }
            if (!closed) response.write(': heartbeat\n\n');
        } catch {
            close();
        }
    }, 15000);
    response.once('close', close);
}

export default class AuthorizationHandler {
    /** @param {object} deps @param {TeqFw_Web_Back_Dto_Info__Factory} deps.dtoInfoFactory @param {TeqFw_Web_Back_Enum_Stage} deps.STAGE @param {Pde_Desk_Telegram_Service_Authorization} deps.authorization @param {Pde_Runtime_Web_OwnerGuard} deps.ownerGuard */
    constructor({dtoInfoFactory, STAGE, authorization, ownerGuard}) {
        this.info = dtoInfoFactory.create({name: 'Pde_Desk_Telegram_Web_Handler_Authorization', stage: STAGE.PROCESS, before: ['TeqFw_Web_Back_Handler_Static']});
        /** @param {TeqFw_Web_Back_Pipeline_RequestContext} context @returns {Promise<void>} */
        this.handle = async function(context) {
            const url = new URL(context.request.url ?? '/', 'http://localhost');
            const pathname = url.pathname;
            const ownerKey = /** @type {string|undefined} */ (context.data.ownerSessionKey);
            if (!ownerKey || !ROUTES.has(pathname)) return;
            if (pathname === PREFIX && context.request.method === 'POST') {
                json(context.response, 200, await authorization.start(ownerKey));
                context.completed = true;
                return;
            }
            if (pathname === PREFIX + '/events' && context.request.method === 'GET') {
                sse(context.response, authorization, ownerGuard, ownerKey);
                context.completed = true;
                return;
            }
            if (pathname === PREFIX + '/qr' && (context.request.method === 'GET' || context.request.method === 'HEAD')) {
                try {
                    const image = await authorization.qr(ownerKey);
                    const response = /** @type {any} */ (context.response);
                    response.writeHead(200, {'cache-control': 'no-store', 'content-type': 'image/png', 'content-length': image.length, 'x-content-type-options': 'nosniff'});
                    if (context.request.method === 'HEAD') response.end(); else response.end(image);
                } catch (cause) { json(context.response, 409, {error: safeCode(cause)}); }
                context.completed = true;
                return;
            }
            if (pathname === PREFIX + '/password' && context.request.method === 'POST') {
                const values = await body(context.request);
                try {
                    const result = await authorization.submitPassword(ownerKey, values?.password);
                    json(context.response, 200, result);
                } catch (cause) { json(context.response, 400, {error: safeCode(cause)}); }
                context.completed = true;
                return;
            }
            if (pathname === PREFIX + '/cancel' && context.request.method === 'POST') {
                authorization.cancel(ownerKey);
                json(context.response, 200, authorization.get(ownerKey));
                context.completed = true;
                return;
            }
            json(context.response, 405, {error: 'method_not_allowed'});
            context.completed = true;
        };
        /** @returns {object} */
        this.getRegistrationInfo = function() { return this.info; };
    }
}

/** @param {unknown} value @returns {string} */
function safeCode(value) {
    const source = value && typeof value === 'object' ? /** @type {Record<string, unknown>} */ (value) : {};
    return typeof source.code === 'string' && /^[A-Z0-9_]+$/.test(source.code) ? source.code : 'TELEGRAM_AUTHORIZATION_FAILED';
}

export const __deps__ = Object.freeze({default: Object.freeze({dtoInfoFactory: 'TeqFw_Web_Back_Dto_Info__Factory$', STAGE: 'TeqFw_Web_Back_Enum_Stage$', authorization: 'Pde_Desk_Telegram_Service_Authorization$', ownerGuard: 'Pde_Runtime_Web_OwnerGuard$'})});
