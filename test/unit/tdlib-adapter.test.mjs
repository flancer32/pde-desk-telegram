import assert from 'node:assert/strict';
import {setTimeout as delay} from 'node:timers/promises';
import {test} from 'node:test';
import TdlibAdapter from '../../src/Adapter/Tdlib.mjs';

function createFakeClient() {
    const listeners = new Map();
    const invocations = [];
    let sequence = 0;
    let closed = false;
    const client = {
        invocations,
        on(event, listener) {
            listeners.set(event, listener);
            return client;
        },
        off(event) {
            listeners.delete(event);
            return true;
        },
        emit(event, value) {
            listeners.get(event)?.(value);
        },
        async invoke(request) {
            invocations.push(request);
            if (request._ === 'sendMessage') return {id: String(++sequence), chat_id: request.chat_id};
            if (request._ === 'getMe') return {id: '42', first_name: 'Ada', last_name: 'Lovelace'};
            if (request._ === 'createPrivateChat') return {_: 'chat', id: request.user_id, type: {_: 'chatTypePrivate', user_id: request.user_id}};
            if (request._ === 'deleteMessages') return {};
            return {};
        },
        async login() {},
        isClosed() { return closed; },
        async close() { closed = true; },
    };
    return client;
}

function createAdapter(options = {}) {
    const client = createFakeClient();
    const info = [];
    const config = {
        apiId: 1,
        apiHash: 'test-hash',
        useTestDc: true,
        sendTimeoutMs: options.timeout ?? 30,
    };
    const bridge = {load: async function() { return {createClient: function() { return client; }}; }};
    const logger = {forSource: function() { return {info: function(message, data) { info.push({message, data}); }, error: function() {}}; }};
    const adapter = TdlibAdapter({bridge, config, logger: /** @type {TeqFw_Log_Provider} */ (/** @type {unknown} */ (logger))});
    return {adapter, client, info};
}

async function readyAdapter(options) {
    const result = createAdapter(options);
    await result.adapter.initialize();
    result.client.emit('update', {_: 'updateAuthorizationState', authorization_state: {_: 'authorizationStateReady'}});
    return result;
}

function finalUpdate(oldMessageId, text, chatId = '123') {
    return {
        _: 'updateMessageSendSucceeded',
        old_message_id: oldMessageId,
        message: {
            id: '100',
            chat_id: chatId,
            sender_id: {_: 'messageSenderUser', user_id: '42'},
            content: {_: 'messageText', text: {text}},
        },
    };
}

test('pending send reaches terminal success with final message identity', async () => {
    const {adapter, client} = await readyAdapter();
    const pending = adapter.sendMessage({chatId: '123', text: 'hello'});
    await delay(0);
    assert.deepEqual(client.invocations.find((item) => item._ === 'sendMessage'), {_: 'sendMessage', chat_id: '123', input_message_content: {_: 'inputMessageText', text: {_: 'formattedText', text: 'hello'}}});
    client.emit('update', finalUpdate('1', 'hello'));
    assert.deepEqual(await pending, {status: 'success', result: {chatId: '123', messageId: '100', senderUserId: '42', text: 'hello'}});
    await adapter.close();
});

test('positive chat IDs are initialized as private chats before sending', async () => {
    const {adapter, client} = await readyAdapter();
    const pending = adapter.sendMessage({chatId: '123', text: 'hello'});
    await delay(0);
    assert.deepEqual(client.invocations.slice(0, 2), [
        {_: 'createPrivateChat', user_id: '123', force: true},
        {_: 'sendMessage', chat_id: '123', input_message_content: {_: 'inputMessageText', text: {_: 'formattedText', text: 'hello'}}},
    ]);
    client.emit('update', finalUpdate('1', 'hello'));
    await pending;
    await adapter.close();
});

test('pending send maps updateMessageSendFailed to terminal failure', async () => {
    const {adapter, client} = await readyAdapter();
    const pending = adapter.sendMessage({chatId: '123', text: 'hello'});
    await delay(0);
    client.emit('update', {_: 'updateMessageSendFailed', old_message_id: '1', message: {chat_id: '123'}, error: {code: 400, message: 'rejected'}});
    assert.deepEqual(await pending, {status: 'failed', error: {code: 'TELEGRAM_SEND_FAILED_400', message: 'rejected'}});
    await adapter.close();
});

test('correlated pending-message deletion is terminal failure', async () => {
    const {adapter, client} = await readyAdapter();
    const pending = adapter.sendMessage({chatId: '123', text: 'hello'});
    await delay(0);
    client.emit('update', {_: 'updateDeleteMessages', chat_id: '123', message_ids: ['1']});
    assert.deepEqual(await pending, {status: 'failed', error: {code: 'TELEGRAM_MESSAGE_LOST', message: 'The pending Telegram message was deleted before confirmation.'}});
    await adapter.close();
});

test('missing terminal evidence becomes uncertain without automatic resend', async () => {
    const {adapter, client} = await readyAdapter({timeout: 5});
    const pending = adapter.sendMessage({chatId: '123', text: 'hello'});
    const result = await pending;
    assert.equal(result.status, 'uncertain');
    assert.equal(client.invocations.filter((item) => item._ === 'sendMessage').length, 1);
    await adapter.close();
});

test('unrelated updates are ignored and concurrent sends correlate independently', async () => {
    const {adapter, client} = await readyAdapter();
    const first = adapter.sendMessage({chatId: '123', text: 'first'});
    const second = adapter.sendMessage({chatId: '123', text: 'second'});
    await delay(0);
    client.emit('update', finalUpdate('999', 'other'));
    client.emit('update', finalUpdate('2', 'second'));
    client.emit('update', finalUpdate('1', 'first'));
    const results = await Promise.all([first, second]);
    assert.equal(results[0].result.text, 'first');
    assert.equal(results[1].result.text, 'second');
    await adapter.close();
});

test('interactive authorization delegates to TDLib login and reaches ready', async () => {
    const {adapter, client, info} = createAdapter();
    const loginDetails = Object.freeze({getPhoneNumber: async () => '+10000000000'});
    client.login = async function(actual) {
        assert.equal(actual, loginDetails);
        client.emit('update', {_: 'updateAuthorizationState', authorization_state: {_: 'authorizationStateReady'}});
    };
    const identity = await adapter.authorizeInteractive(loginDetails);
    assert.equal(identity.userId, '42');
    assert.deepEqual(info, [
        {message: 'Creating TDLib client', data: {useTestDc: true, hasDatabaseDirectory: false, hasFilesDirectory: false}},
        {message: 'Starting interactive TDLib authorization', data: {useTestDc: true}},
        {message: 'TDLib update received', data: {type: 'updateAuthorizationState', payload: {_: 'updateAuthorizationState', authorization_state: {_: 'authorizationStateReady'}}}},
        {message: 'TDLib authorization state changed', data: {state: 'authorizationStateReady', useTestDc: true}},
        {message: 'TDLib authorization is ready', data: {useTestDc: true}},
        {message: 'TDLib request sent', data: {type: 'getMe', payload: {_: 'getMe'}}},
        {message: 'TDLib response received', data: {requestType: 'getMe', responseType: undefined, payload: {id: '42', first_name: 'Ada', last_name: 'Lovelace'}}},
    ]);
    await adapter.close();
});

test('unready authorization is reported deterministically', async () => {
    const {adapter, client} = await readyAdapter();
    client.emit('update', {_: 'updateAuthorizationState', authorization_state: {_: 'authorizationStateWaitPhoneNumber'}});
    await assert.rejects(adapter.getMe(), {code: 'TELEGRAM_NOT_READY'});
    await adapter.close();
});

test('close rejects readiness waits without leaving a pending promise', async () => {
    const {adapter} = createAdapter();
    const waiting = adapter.getMe();
    await delay(0);
    await adapter.close();
    await assert.rejects(waiting, {code: 'TELEGRAM_ADAPTER_CLOSED'});
});

test('Saved Messages target is verified against the authenticated user', async () => {
    const {adapter, client} = await readyAdapter();
    assert.equal(await adapter.getSelfChatId(), '42');
    await adapter.close();
});

test('getMe normalizes the authenticated identity', async () => {
    const {adapter} = await readyAdapter();
    assert.deepEqual(await adapter.getMe(), {userId: '42', username: undefined, firstName: 'Ada', lastName: 'Lovelace'});
    await adapter.close();
});
