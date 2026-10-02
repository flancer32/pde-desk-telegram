import assert from 'node:assert/strict';
import {test} from 'node:test';
import Delegation from '../../../../src/Web/Handler/Delegation.mjs';

function fixture(available) {
    const calls = [];
    const handler = new Delegation({
        dtoInfoFactory: /** @type {any} */ ({create: (value) => value}),
        STAGE: /** @type {any} */ ({PROCESS: 'PROCESS'}),
        desk: /** @type {Pde_Desk_Telegram_Api_Desk} */ (/** @type {unknown} */ ({
            async execute(operation) { calls.push(operation); return {status: 'success', result: {chats: [{chatId: '42'}]}}; },
        })),
        configuration: {isAvailable(value) { calls.push(value); return available; }},
    });
    const response = {status: 0, body: '', writeHead(status) { this.status = status; }, end(body) { this.body = body; }};
    const context = /** @type {TeqFw_Web_Back_Pipeline_RequestContext} */ (/** @type {unknown} */ ({
        request: {url: '/api/v1/desk/telegram/delegations/messages-send?configurationSession=opaque-config', method: 'GET'},
        response, data: {ownerSessionKey: 'opaque-person'}, completed: false,
    }));
    return {handler, response, context, calls};
}

test('editor validates the configuration binding before requesting chats', async () => {
    const {handler, response, context, calls} = fixture(true);
    await handler.handle(context);
    assert.deepEqual(calls, [{configurationSession: 'opaque-config', personSessionKey: 'opaque-person', capabilityId: 'telegram.messages.send'}, 'telegram.chat.list']);
    assert.equal(response.status, 200);
    assert.deepEqual(JSON.parse(response.body), {chats: [{chatId: '42'}]});
    assert.equal(context.completed, true);
});

test('unavailable binding prevents desk invocation', async () => {
    const {handler, response, context, calls} = fixture(false);
    await handler.handle(context);
    assert.equal(calls.length, 1);
    assert.equal(response.status, 409);
    assert.deepEqual(JSON.parse(response.body), {error: 'configuration_session_invalid'});
});
