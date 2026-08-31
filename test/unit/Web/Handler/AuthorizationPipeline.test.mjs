// @ts-nocheck

import assert from 'node:assert/strict';
import {test} from 'node:test';
import PipelineEngine from '@teqfw/web/src/Back/PipelineEngine.mjs';
import Kahn from '@teqfw/web/src/Back/Helper/Order/Kahn.mjs';
import AuthorizationHandler from '../../../../src/Web/Handler/Authorization.mjs';
import DelegationHandler from '../../../../src/Web/Handler/Delegation.mjs';

function response() {
    return {
        headersSent: false,
        writableEnded: false,
        setHeader() {},
        writeHead(status, headers = {}) { this.status = status; this.headers = headers; this.headersSent = true; },
        write() {},
        end(value = '') { this.body = value; this.writableEnded = true; },
        once() {},
    };
}

function pipeline() {
    const STAGE = {INIT: 'INIT', PROCESS: 'PROCESS', FINALIZE: 'FINALIZE'};
    return new PipelineEngine({
        dtoRequestContextFactory: {create: () => ({})},
        logger: {forSource: () => ({error() {}})},
        respond: {isWritable: (item) => !item.writableEnded, code500_InternalServerError() {}},
        helpOrder: new Kahn(),
        STAGE,
    });
}

test('Telegram authorization handler runs only after the Runtime Owner guard', async () => {
    const calls = [];
    const service = {
        subscribe(ownerKey, callback) {
            calls.push(['desk', ownerKey]);
            callback({state: 'ready'});
            return () => {};
        },
    };
    const handler = new AuthorizationHandler({
        dtoInfoFactory: {create: (value) => value},
        STAGE: {PROCESS: 'PROCESS'},
        authorization: service,
        logger: {forSource: () => ({info() {}, warn() {}})},
    });
    const ownerGuard = {
        getRegistrationInfo() {
            return {name: 'Pde_Runtime_Web_Handler_OwnerGuard', stage: 'PROCESS'};
        },
        async handle(context) {
            calls.push(['guard']);
            context.data.ownerSessionKey = 'opaque-owner-key';
        },
    };
    const item = pipeline();
    item.addHandler(handler);
    item.addHandler(ownerGuard);
    item.lockHandlers();

    await item.onEventRequest({url: '/api/v1/desk/telegram/authorization/events', method: 'GET'}, response());

    assert.deepEqual(calls, [['guard'], ['desk', 'opaque-owner-key']]);
});

test('bounded Telegram editor receives only an opaque session and completes after the Runtime guard', async () => {
    const completed = [];
    const handler = new DelegationHandler({
        dtoInfoFactory: {create: (value) => value}, STAGE: {PROCESS: 'PROCESS'},
        desk: {execute: async () => ({status: 'success', result: {chats: [{chatId: '42', type: 'private', title: 'Ada'}]}})},
        configuration: {
            isAvailable: ({configurationSession, personSessionKey, capabilityId}) => configurationSession === 'opaque' && personSessionKey === 'person' && capabilityId === 'telegram.messages.send',
            complete: async (value) => { completed.push(value); return {id: 'delegation'}; },
        },
    });
    const ownerGuard = {
        getRegistrationInfo() { return {name: 'Pde_Runtime_Web_Handler_OwnerGuard', stage: 'PROCESS'}; },
        async handle(context) { context.data.ownerSessionKey = 'person'; },
    };
    const item = pipeline(); item.addHandler(handler); item.addHandler(ownerGuard); item.lockHandlers();
    const listed = response();
    await item.onEventRequest({url: '/api/v1/desk/telegram/delegations/messages-send?configurationSession=opaque', method: 'GET'}, listed);
    assert.equal(listed.status, 200);
    assert.deepEqual(JSON.parse(listed.body), {chats: [{chatId: '42', type: 'private', title: 'Ada'}]});

    const request = new (await import('node:events')).EventEmitter();
    request.url = '/api/v1/desk/telegram/delegations/messages-send'; request.method = 'POST'; request.headers = {'content-type': 'application/json'};
    const saved = response();
    const context = {request, response: saved, data: {ownerSessionKey: 'person'}};
    const handling = handler.handle(context);
    request.emit('data', Buffer.from(JSON.stringify({configurationSession: 'opaque', chatIds: ['42']}))); request.emit('end');
    await handling;
    assert.equal(saved.status, 201);
    assert.deepEqual(completed, [{configurationSession: 'opaque', personSessionKey: 'person', capabilityId: 'telegram.messages.send', permission: {chatIds: ['42']}}]);
});

test('an Owner guard completion prevents Telegram authorization handling', async () => {
    let subscriptions = 0;
    const handler = new AuthorizationHandler({
        dtoInfoFactory: {create: (value) => value},
        STAGE: {PROCESS: 'PROCESS'},
        authorization: {subscribe() { subscriptions += 1; return () => {}; }},
        logger: {forSource: () => ({info() {}, warn() {}})},
    });
    const ownerGuard = {
        getRegistrationInfo() {
            return {name: 'Pde_Runtime_Web_Handler_OwnerGuard', stage: 'PROCESS'};
        },
        async handle(context) {
            context.completed = true;
        },
    };
    const item = pipeline();
    item.addHandler(handler);
    item.addHandler(ownerGuard);
    item.lockHandlers();

    await item.onEventRequest({url: '/api/v1/desk/telegram/authorization/events', method: 'GET'}, response());

    assert.equal(subscriptions, 0);
});
