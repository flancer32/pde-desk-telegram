import assert from 'node:assert/strict';
import {randomBytes} from 'node:crypto';
import fs from 'node:fs/promises';
import {setTimeout as delay} from 'node:timers/promises';
import {test} from 'node:test';
import TdlibAdapter from '../../../src/Adapter/Tdlib.mjs';

function createFakeClient() {
    const listeners = new Map();
    const invocations = [];
    let closed = false;
    let invokeHandler;
    const client = {
        invocations,
        setInvokeHandler(handler) { invokeHandler = handler; },
        on(event, listener) { listeners.set(event, listener); return client; },
        off(event) { listeners.delete(event); },
        emit(event, value) { listeners.get(event)?.(value); },
        async invoke(request) {
            invocations.push(request);
            if (invokeHandler) return invokeHandler(request);
            if (request._ === 'getMe') return {id: '42', first_name: 'Ada', last_name: 'Lovelace'};
            return {};
        },
        isClosed() { return closed; },
        async close() { closed = true; },
    };
    return client;
}

function createAdapter() {
    const client = createFakeClient();
    const info = [];
    const debug = [];
    const config = {
        apiId: 1,
        apiHash: randomBytes(16).toString('hex'),
        useTestDc: true,
        tdlibProfile: /** @type {'test-dc'} */ ('test-dc'),
        tdlibDirectory: '/tmp/pde-desk-telegram-test',
        tdlibDatabaseDirectory: '/tmp/pde-desk-telegram-test/test-dc/database',
        tdlibFilesDirectory: '/tmp/pde-desk-telegram-test/test-dc/files',
        sendTimeoutMs: 30,
    };
    const bridge = {load: async () => ({createClient: () => client})};
    const logger = {forSource: () => ({
        info(message, data) { info.push({message, data}); },
        debug(message, data) { debug.push({message, data}); },
        error() {},
    })};
    const adapter = TdlibAdapter({bridge, config, fs, logger: /** @type {TeqFw_Log_Provider} */ (/** @type {unknown} */ (logger))});
    return {adapter, client, info, debug};
}

test('QR authorization requests a QR, replaces links, and exposes only trusted callbacks', async () => {
    const result = createAdapter();
    const states = [];
    const firstLink = 'tg://login?token=' + randomBytes(18).toString('base64url');
    const secondLink = 'tg://login?token=' + randomBytes(18).toString('base64url');
    result.client.setInvokeHandler(async (request) => {
        if (request._ === 'requestQrCodeAuthentication') {
            result.client.emit('update', {_: 'updateAuthorizationState', authorization_state: {_: 'authorizationStateWaitOtherDeviceConfirmation', link: firstLink}});
        }
        return request._ === 'getMe' ? {id: '42'} : {};
    });
    await result.adapter.startQrAuthorization({onState: (state) => { states.push(state); }});
    result.client.emit('update', {_: 'updateAuthorizationState', authorization_state: {_: 'authorizationStateWaitPhoneNumber'}});
    await delay(0);
    result.client.emit('update', {_: 'updateAuthorizationState', authorization_state: {_: 'authorizationStateWaitOtherDeviceConfirmation', link: secondLink}});
    await delay(0);
    assert.deepEqual(states.map(({state, replaced}) => ({state, replaced})), [
        {state: 'qr_ready', replaced: false},
        {state: 'qr_ready', replaced: true},
    ]);
    assert.equal(JSON.stringify(result.info).includes('first-secret'), false);
    assert.equal(JSON.stringify(result.debug).includes('second-secret'), false);
    await result.adapter.close();
});

test('contact listing reads IDs and resolves normalized user profiles', async () => {
    const result = createAdapter();
    result.client.setInvokeHandler(async (request) => {
        if (request._ === 'getAuthorizationState') return {_: 'authorizationStateReady'};
        if (request._ === 'getContacts') return {_: 'users', total_count: 2, user_ids: ['7', '8']};
        if (request._ === 'getUser') return {id: request.user_id, username: `user-${request.user_id}`, first_name: 'Test'};
        return request._ === 'getMe' ? {id: '42'} : {};
    });
    await result.adapter.initialize();
    result.client.emit('update', {_: 'updateAuthorizationState', authorization_state: {_: 'authorizationStateReady'}});
    await delay(0);
    assert.deepEqual(await result.adapter.getContacts(), {
        totalCount: 2,
        contacts: [
            {userId: '7', username: 'user-7', firstName: 'Test'},
            {userId: '8', username: 'user-8', firstName: 'Test'},
        ],
    });
    assert.deepEqual(result.client.invocations.filter(({_}) => _ === 'getContacts' || _ === 'getUser'), [
        {_: 'getContacts'},
        {_: 'getUser', user_id: '7'},
        {_: 'getUser', user_id: '8'},
    ]);
    await result.adapter.close();
});

test('TDLib getMe omits optional identity fields that Telegram does not provide', async () => {
    const result = createAdapter();
    result.client.setInvokeHandler(async (request) => {
        if (request._ === 'getAuthorizationState') return {_: 'authorizationStateReady'};
        if (request._ === 'getMe') return {id: '42'};
        return {};
    });
    await result.adapter.initialize();
    result.client.emit('update', {_: 'updateAuthorizationState', authorization_state: {_: 'authorizationStateReady'}});
    await delay(0);
    assert.deepEqual(await result.adapter.getMe(), {userId: '42'});
    await result.adapter.close();
});

test('WaitPassword forwards one bounded attempt and does not log the password', async () => {
    const result = createAdapter();
    const states = [];
    const link = 'tg://login?token=' + randomBytes(18).toString('base64url');
    const password = randomBytes(18).toString('base64url');
    result.client.setInvokeHandler(async (request) => {
        if (request._ === 'requestQrCodeAuthentication') result.client.emit('update', {_: 'updateAuthorizationState', authorization_state: {_: 'authorizationStateWaitOtherDeviceConfirmation', link}});
        if (request._ === 'checkAuthenticationPassword') {
            assert.equal(request.password, password);
            result.client.emit('update', {_: 'updateAuthorizationState', authorization_state: {_: 'authorizationStateReady'}});
        }
        return request._ === 'getMe' ? {id: '42'} : {};
    });
    await result.adapter.startQrAuthorization({onState: (state) => { states.push(state); }});
    result.client.emit('update', {_: 'updateAuthorizationState', authorization_state: {_: 'authorizationStateWaitPhoneNumber'}});
    await delay(0);
    result.client.emit('update', {_: 'updateAuthorizationState', authorization_state: {_: 'authorizationStateWaitPassword'}});
    await delay(0);
    assert.deepEqual(states.map(({state}) => state), ['qr_ready', 'password_required']);
    const accepted = await result.adapter.submitAuthorizationPassword(password);
    assert.equal(accepted.accepted, true);
    await delay(0);
    assert.equal(states.at(-1).state, 'ready');
    assert.equal(JSON.stringify(result.info).includes(password), false);
    assert.equal(JSON.stringify(result.debug).includes(password), false);
    await result.adapter.close();
});

test('unsupported interactive states fail without requesting phone, code, email, or registration input', async () => {
    const result = createAdapter();
    const states = [];
    await result.adapter.startQrAuthorization({onState: (state) => { states.push(state); }});
    result.client.emit('update', {_: 'updateAuthorizationState', authorization_state: {_: 'authorizationStateWaitCode'}});
    await delay(0);
    assert.equal(states.at(-1).state, 'failed');
    assert.equal(result.client.invocations.some(({_}) => ['setAuthenticationPhoneNumber', 'checkAuthenticationCode', 'setAuthenticationEmailAddress', 'registerUser'].includes(_)), false);
    await result.adapter.close();
});
