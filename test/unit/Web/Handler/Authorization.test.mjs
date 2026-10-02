import assert from 'node:assert/strict';
import {test} from 'node:test';
import Authorization from '../../../../src/Web/Handler/Authorization.mjs';

function fixture() {
    const calls = [];
    const authorization = /** @type {Pde_Desk_Telegram_Service_Authorization} */ (/** @type {unknown} */ ({
        async start(key) { calls.push(key); return {state: 'ready'}; },
        async qr() { throw new Error('private provider failure'); },
    }));
    const handler = new Authorization({
        dtoInfoFactory: /** @type {any} */ ({create: (value) => value}),
        STAGE: /** @type {any} */ ({PROCESS: 'PROCESS'}),
        authorization,
        logger: /** @type {any} */ ({forSource: () => ({info() {}, warn() {}})}),
    });
    const response = {headersSent: false, status: 0, body: '', writeHead(status) { this.status = status; }, end(body) { this.body = body; }};
    const context = /** @type {TeqFw_Web_Back_Pipeline_RequestContext} */ (/** @type {unknown} */ ({
        request: {url: '/api/v1/desk/telegram/authorization', method: 'POST'}, response, data: {}, completed: false,
    }));
    return {handler, calls, response, context};
}

test('authorization requires a guard-supplied session and forwards its opaque key', async () => {
    const {handler, calls, response, context} = fixture();
    assert.deepEqual(handler.getRegistrationInfo().after, ['Pde_Runtime_Web_Handler_DeskGuard']);
    await handler.handle(context);
    assert.deepEqual(calls, []);
    assert.equal(context.completed, false);
    context.data.ownerSessionKey = 'opaque-session';
    await handler.handle(context);
    assert.deepEqual(calls, ['opaque-session']);
    assert.equal(response.status, 200);
    assert.deepEqual(JSON.parse(response.body), {state: 'ready'});
    assert.equal(context.completed, true);
});

test('QR failure exposes a bounded code without provider exception details', async () => {
    const {handler, response, context} = fixture();
    context.data.ownerSessionKey = 'opaque-session';
    context.request.url = '/api/v1/desk/telegram/authorization/qr';
    context.request.method = 'GET';
    await handler.handle(context);
    assert.equal(response.status, 409);
    assert.deepEqual(JSON.parse(response.body), {error: 'TELEGRAM_AUTHORIZATION_FAILED'});
});
