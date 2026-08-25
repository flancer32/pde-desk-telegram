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

test('chat operations normalize TDLib chats, search, and cursor-based history', async () => {
    const result = createAdapter();
    const chat = (id, type, title, order) => ({
        _: 'chat', id, type, title,
        positions: order === undefined ? [] : [{_: 'chatPosition', list: {_: 'chatListMain'}, order, is_pinned: false}],
    });
    const known = new Map([
        ['1', chat('1', {_: 'chatTypePrivate', user_id: '1'}, 'Ada', '10')],
        ['-2', chat('-2', {_: 'chatTypeBasicGroup', basic_group_id: '2'}, 'Study group', '20')],
        ['-3', chat('-3', {_: 'chatTypeSupergroup', supergroup_id: '3', is_channel: false}, 'Project', '30')],
        ['-1004', chat('-1004', {_: 'chatTypeSupergroup', supergroup_id: '4', is_channel: true}, 'News', '40')],
    ]);
    result.client.setInvokeHandler(async (request) => {
        if (request._ === 'loadChats') {
            for (const item of known.values()) result.client.emit('update', {_: 'updateNewChat', chat: item});
            return {_: 'ok'};
        }
        if (request._ === 'getChat') return known.get(String(request.chat_id));
        if (request._ === 'searchChats') return {_: 'chats', total_count: 2, chat_ids: ['1', '-1004']};
        if (request._ === 'getChatHistory') return {_: 'messages', total_count: 2, messages: [
            {_: 'message', id: '20', chat_id: request.chat_id, date: 1700000020, sender_id: {_: 'messageSenderChat', chat_id: '-1004'}, content: {_: 'messagePhoto'}},
            {_: 'message', id: '19', chat_id: request.chat_id, date: 1700000019, sender_id: {_: 'messageSenderUser', user_id: '7'}, content: {_: 'messageText', text: {text: 'older'}}},
        ]};
        if (request._ === 'getAuthorizationState') return {_: 'authorizationStateReady'};
        return request._ === 'getMe' ? {id: '42'} : {};
    });
    await result.adapter.initialize();
    result.client.emit('update', {_: 'updateAuthorizationState', authorization_state: {_: 'authorizationStateReady'}});
    await delay(0);

    assert.deepEqual(await result.adapter.listChats({limit: 4}), {chats: [
        {chatId: '-1004', type: 'channel', title: 'News'},
        {chatId: '-3', type: 'supergroup', title: 'Project'},
        {chatId: '-2', type: 'basicGroup', title: 'Study group'},
        {chatId: '1', type: 'private', title: 'Ada'},
    ]});
    assert.deepEqual(await result.adapter.getChat({chatId: '-2'}), {chatId: '-2', type: 'basicGroup', title: 'Study group'});
    assert.deepEqual(await result.adapter.searchChats({query: 'a', limit: 2}), {chats: [
        {chatId: '1', type: 'private', title: 'Ada'},
        {chatId: '-1004', type: 'channel', title: 'News'},
    ]});
    assert.deepEqual(await result.adapter.getChatHistory({chatId: '-1004', beforeMessageId: '21', limit: 2}), {
        chatId: '-1004',
        messages: [
            {chatId: '-1004', messageId: '20', date: 1700000020, senderChatId: '-1004', contentType: 'photo'},
            {chatId: '-1004', messageId: '19', date: 1700000019, senderUserId: '7', contentType: 'text', text: 'older'},
        ],
        nextBeforeMessageId: '19',
    });
    assert.deepEqual(result.client.invocations.filter(({_}) => _ === 'loadChats' || _ === 'searchChats' || _ === 'getChatHistory'), [
        {_: 'loadChats', limit: 4},
        {_: 'searchChats', query: 'a', limit: 2},
        {_: 'getChatHistory', chat_id: '-1004', from_message_id: '21', offset: -1, limit: 2},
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
