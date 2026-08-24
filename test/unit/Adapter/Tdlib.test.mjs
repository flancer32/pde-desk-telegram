import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {setTimeout as delay} from 'node:timers/promises';
import {test} from 'node:test';
import TdlibAdapter from '../../../src/Adapter/Tdlib.mjs';

function createFakeClient() {
    const listeners = new Map();
    const invocations = [];
    let sequence = 0;
    let closed = false;
    let invokeHandler;
    const client = {
        invocations,
        setInvokeHandler(handler) { invokeHandler = handler; },
        listenerCount(event) { return listeners.has(event) ? 1 : 0; },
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
            if (invokeHandler) return invokeHandler(request);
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
    /** @type {Array<object>} */
    const info = [];
    /** @type {Array<object>} */
    const debug = [];
    const config = {
        apiId: 1,
        apiHash: 'test-hash',
        useTestDc: true,
        tdlibProfile: /** @type {'test-dc'} */ ('test-dc'),
        tdlibDirectory: '/tmp/pde-desk-telegram-test',
        tdlibDatabaseDirectory: '/tmp/pde-desk-telegram-test/test-dc/database',
        tdlibFilesDirectory: '/tmp/pde-desk-telegram-test/test-dc/files',
        sendTimeoutMs: options.timeout ?? 30,
    };
    const bridge = {load: async function() { return {createClient: function() { return client; }}; }};
    const logger = {forSource: function() {
        return {
            info: function(message, data) { info.push({message, data}); },
            debug: function(message, data) { debug.push({message, data}); },
            error: function() {},
        };
    }};
    const adapter = TdlibAdapter({bridge, config, fs, logger: /** @type {TeqFw_Log_Provider} */ (/** @type {unknown} */ (logger))});
    return {adapter, client, info, debug};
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

test('phone authorization state machine reaches ready without client.login', async () => {
    const {adapter, client, info} = createAdapter();
    client.setInvokeHandler(async function(request) {
        if (request._ === 'setAuthenticationPhoneNumber') {
            client.emit('update', {_: 'updateAuthorizationState', authorization_state: {_: 'authorizationStateWaitCode'}});
        } else if (request._ === 'checkAuthenticationCode') {
            client.emit('update', {_: 'updateAuthorizationState', authorization_state: {_: 'authorizationStateReady'}});
        }
        if (request._ === 'getMe') return {id: '42', first_name: 'Ada', last_name: 'Lovelace'};
        return {};
    });
    await adapter.initialize();
    const authorization = adapter.authorizeInteractive({
        method: 'phone',
        requestPhoneNumber: async () => '+10000000000',
        requestAuthenticationCode: async () => '12345',
    });
    client.emit('update', {_: 'updateAuthorizationState', authorization_state: {_: 'authorizationStateWaitPhoneNumber'}});
    const identity = await authorization;
    assert.equal(identity.userId, '42');
    assert.deepEqual(/** @type {unknown} */ (info), /** @type {unknown} */ ([
        {message: 'Creating TDLib client', data: {useTestDc: true, profile: 'test-dc'}},
        {message: 'TDLib authorization state changed', data: {state: 'authorizationStateWaitPhoneNumber', useTestDc: true, authorizationStateDetails: '{"step":"phoneNumberRequired"}'}},
        {message: 'TDLib authentication request sent', data: {requestType: 'setAuthenticationPhoneNumber'}},
        {message: 'TDLib authorization state changed', data: {state: 'authorizationStateWaitCode', useTestDc: true}},
        {message: 'TDLib authentication request completed', data: {requestType: 'setAuthenticationPhoneNumber', responseType: undefined}},
        {message: 'TDLib authentication request sent', data: {requestType: 'checkAuthenticationCode'}},
        {message: 'TDLib authorization state changed', data: {state: 'authorizationStateReady', useTestDc: true, authorizationStateDetails: '{"ready":true}'}},
        {message: 'TDLib authentication request completed', data: {requestType: 'checkAuthenticationCode', responseType: undefined}},
        {message: 'TDLib authorization is ready', data: {useTestDc: true}},
    ]));
    await adapter.close();
});

test('WaitPhoneNumber requests QR authentication and passes the transient link to the CLI callback', async () => {
    const result = createAdapter();
    const links = [];
    const firstLink = 'tg://login?token=first-secret';
    result.client.setInvokeHandler(async function(request) {
        if (request._ === 'requestQrCodeAuthentication') {
            result.client.emit('update', {
                _: 'updateAuthorizationState',
                authorization_state: {_: 'authorizationStateWaitOtherDeviceConfirmation', link: firstLink},
            });
        }
        return request._ === 'getMe' ? {id: '42'} : {};
    });
    await result.adapter.initialize();
    const authorization = result.adapter.authorizeInteractive({
        method: 'qr',
        onQrLoginLink: async (link, details) => { links.push({link, details}); },
    });
    result.client.emit('update', {_: 'updateAuthorizationState', authorization_state: {_: 'authorizationStateWaitPhoneNumber'}});
    await delay(0);
    assert.deepEqual(result.client.invocations.find((item) => item._ === 'requestQrCodeAuthentication'), {_: 'requestQrCodeAuthentication'});
    assert.deepEqual(links, [{link: firstLink, details: {replaced: false}}]);
    assert.equal(JSON.stringify(result.info).includes(firstLink), false);
    assert.equal(JSON.stringify(result.debug).includes(firstLink), false);
    result.client.emit('update', {_: 'updateAuthorizationState', authorization_state: {_: 'authorizationStateReady'}});
    assert.deepEqual(await authorization, {userId: '42', username: undefined, firstName: undefined, lastName: undefined});
    await result.adapter.close();
});

test('a refreshed QR state invalidates the previous link without adding listeners', async () => {
    const result = createAdapter();
    const links = [];
    const firstLink = 'tg://login?token=first-secret';
    const secondLink = 'tg://login?token=second-secret';
    result.client.setInvokeHandler(async function(request) {
        if (request._ === 'requestQrCodeAuthentication') {
            result.client.emit('update', {_: 'updateAuthorizationState', authorization_state: {_: 'authorizationStateWaitOtherDeviceConfirmation', link: firstLink}});
        }
        return request._ === 'getMe' ? {id: '42'} : {};
    });
    await result.adapter.initialize();
    const authorization = result.adapter.authorizeInteractive({
        method: 'qr',
        onQrLoginLink: async (link, details) => { links.push({link, details}); },
    });
    result.client.emit('update', {_: 'updateAuthorizationState', authorization_state: {_: 'authorizationStateWaitPhoneNumber'}});
    await delay(0);
    result.client.emit('update', {_: 'updateAuthorizationState', authorization_state: {_: 'authorizationStateWaitOtherDeviceConfirmation', link: secondLink}});
    result.client.emit('update', {_: 'updateAuthorizationState', authorization_state: {_: 'authorizationStateWaitOtherDeviceConfirmation', link: secondLink}});
    await delay(0);
    assert.deepEqual(links, [
        {link: firstLink, details: {replaced: false}},
        {link: secondLink, details: {replaced: true}},
    ]);
    assert.equal(result.client.listenerCount('update'), 1);
    result.client.emit('update', {_: 'updateAuthorizationState', authorization_state: {_: 'authorizationStateReady'}});
    await authorization;
    await result.adapter.close();
});

test('QR authorization supports the 2FA password state and reports password errors', async () => {
    const result = createAdapter();
    const password = 'correct horse battery staple';
    result.client.setInvokeHandler(async function(request) {
        if (request._ === 'requestQrCodeAuthentication') {
            result.client.emit('update', {_: 'updateAuthorizationState', authorization_state: {_: 'authorizationStateWaitOtherDeviceConfirmation', link: 'tg://login?token=qr-secret'}});
        } else if (request._ === 'checkAuthenticationPassword') {
            assert.equal(request.password, password);
            result.client.emit('update', {_: 'updateAuthorizationState', authorization_state: {_: 'authorizationStateReady'}});
        }
        return request._ === 'getMe' ? {id: '42'} : {};
    });
    await result.adapter.initialize();
    const authorization = result.adapter.authorizeInteractive({
        onQrLoginLink: async () => {},
        requestPassword: async () => password,
    });
    result.client.emit('update', {_: 'updateAuthorizationState', authorization_state: {_: 'authorizationStateWaitPhoneNumber'}});
    await delay(0);
    result.client.emit('update', {_: 'updateAuthorizationState', authorization_state: {_: 'authorizationStateWaitPassword', password_hint: 'hint'}});
    assert.equal((await authorization).userId, '42');
    assert.equal(JSON.stringify(result.info).includes(password), false);
    assert.equal(JSON.stringify(result.debug).includes(password), false);
    await result.adapter.close();

    const failed = createAdapter();
    failed.client.setInvokeHandler(async function(request) {
        if (request._ === 'requestQrCodeAuthentication') {
            failed.client.emit('update', {_: 'updateAuthorizationState', authorization_state: {_: 'authorizationStateWaitOtherDeviceConfirmation', link: 'tg://login?token=qr-secret'}});
        }
        if (request._ === 'checkAuthenticationPassword') {
            throw Object.assign(new Error('PASSWORD_HASH_INVALID'), {code: 400});
        }
        return request._ === 'getMe' ? {id: '42'} : {};
    });
    await failed.adapter.initialize();
    const failedAuthorization = failed.adapter.authorizeInteractive({
        onQrLoginLink: async () => {},
        requestPassword: async () => password,
    });
    failed.client.emit('update', {_: 'updateAuthorizationState', authorization_state: {_: 'authorizationStateWaitPhoneNumber'}});
    await delay(0);
    failed.client.emit('update', {_: 'updateAuthorizationState', authorization_state: {_: 'authorizationStateWaitPassword'}});
    await assert.rejects(failedAuthorization, {message: 'PASSWORD_HASH_INVALID'});
    await failed.adapter.close();
});

test('an already authorized session does not start a new authentication flow', async () => {
    const result = await readyAdapter();
    const identity = await result.adapter.authorizeInteractive({
        method: 'qr',
        onQrLoginLink: async () => { throw new Error('QR flow must not start'); },
    });
    assert.equal(identity.userId, '42');
    assert.equal(result.client.invocations.some((item) => item._ === 'requestQrCodeAuthentication'), false);
    await result.adapter.close();
});

test('authorizationStateWaitCode logs complete current and next code delivery diagnostics', async () => {
    const result = createAdapter();
    await result.adapter.initialize();
    result.client.emit('update', {
        _: 'updateAuthorizationState',
        authorization_state: {
            _: 'authorizationStateWaitCode',
            code_info: {
                _: 'authenticationCodeInfo',
                phone_number: '+10000000000',
                type: {_: 'authenticationCodeTypeTelegramMessage', length: 5},
                next_type: {_: 'authenticationCodeTypeSms', length: 5},
                timeout: 60,
            },
        },
    });

    const record = result.info.at(-1);
    assert.equal(record.message, 'TDLib authorization state changed');
    assert.equal(record.data.state, 'authorizationStateWaitCode');
    assert.equal(record.data.codeType, 'authenticationCodeTypeTelegramMessage');
    assert.equal(record.data.nextCodeType, 'authenticationCodeTypeSms');
    assert.equal(record.data.timeoutSeconds, 60);
    assert.deepEqual(JSON.parse(record.data.authorizationStateDetails), {
        codeInfo: {
            _: 'authenticationCodeInfo',
            phone_number: '[REDACTED]',
            type: {_: 'authenticationCodeTypeTelegramMessage', length: 5},
            next_type: {_: 'authenticationCodeTypeSms', length: 5},
            timeout: 60,
        },
    });
    await result.adapter.close();
});

test('authorizationStateWaitCode preserves new non-secret code delivery fields and supports no next type', async () => {
    const result = createAdapter();
    await result.adapter.initialize();
    result.client.emit('update', {
        _: 'updateAuthorizationState',
        authorization_state: {
            _: 'authorizationStateWaitCode',
            code_info: {
                _: 'authenticationCodeInfo',
                type: {
                    _: 'authenticationCodeTypeFuture',
                    length: 6,
                    beginning: '12',
                    url: 'https://example.test/code',
                    extra_parameter: {enabled: true},
                },
                timeout: 0,
            },
        },
    });

    const record = result.info.at(-1);
    assert.equal(record.data.nextCodeType, undefined);
    const details = JSON.parse(record.data.authorizationStateDetails);
    assert.equal(details.codeInfo.next_type, undefined);
    assert.deepEqual(details.codeInfo.type, {
        _: 'authenticationCodeTypeFuture',
        length: 6,
        beginning: '12',
        url: 'https://example.test/code',
        extra_parameter: {enabled: true},
    });
    await result.adapter.close();
});

test('authorization diagnostics redact authentication material', async () => {
    const result = createAdapter();
    await result.adapter.initialize();
    result.client.emit('update', {
        _: 'updateAuthorizationState',
        authorization_state: {
            _: 'authorizationStateWaitCode',
            code_info: {
                _: 'authenticationCodeInfo',
                phone_number: '+10000000000',
                type: {
                    _: 'authenticationCodeTypeFuture',
                    code: '12345',
                    password: 'secret-password',
                    token: 'session-token',
                    api_hash: 'api-hash',
                    link: 'tg://login?token=secret',
                },
                timeout: 30,
            },
        },
    });

    const record = result.info.at(-1);
    const serialized = JSON.stringify(record.data);
    for (const secret of ['+10000000000', '12345', 'secret-password', 'session-token', 'api-hash', 'tg://login?token=secret']) {
        assert.equal(serialized.includes(secret), false, `secret leaked: ${secret}`);
    }
    const details = JSON.parse(record.data.authorizationStateDetails);
    assert.equal(details.codeInfo.phone_number, '[REDACTED]');
    assert.equal(details.codeInfo.type.code, '[REDACTED]');
    assert.equal(details.codeInfo.type.password, '[REDACTED]');
    assert.equal(details.codeInfo.type.token, '[REDACTED]');
    await result.adapter.close();
});

test('authentication requests and their results are kept on info without payload secrets', async () => {
    const result = createAdapter();
    await result.adapter.initialize();
    await result.client.invoke({_: 'checkAuthenticationCode', code: '12345'});

    assert.deepEqual(result.info.slice(-2), [
        {message: 'TDLib authentication request sent', data: {requestType: 'checkAuthenticationCode'}},
        {message: 'TDLib authentication request completed', data: {requestType: 'checkAuthenticationCode', responseType: undefined}},
    ]);
    assert.equal(JSON.stringify(result.info.slice(-2)).includes('12345'), false);
    await result.adapter.close();
});

test('interactive authorization states provide compact info and technical updates stay below info', async () => {
    const result = createAdapter();
    await result.adapter.initialize();
    const states = [
        {_: 'authorizationStateWaitPhoneNumber'},
        {_: 'authorizationStateWaitEmailAddress', allow_apple_id: true, allow_google_id: false},
        {
            _: 'authorizationStateWaitEmailCode',
            allow_apple_id: false,
            allow_google_id: true,
            code_info: {_: 'emailAddressAuthenticationCodeInfo', email_address_pattern: 'a***@example.test', length: 6},
        },
        {
            _: 'authorizationStateWaitPassword',
            password_hint: 'first pet',
            has_recovery_email_address: true,
            has_passport_data: false,
            recovery_email_address_pattern: 'a***@example.test',
        },
        {_: 'authorizationStateWaitOtherDeviceConfirmation', link: 'tg://login?token=secret'},
        {
            _: 'authorizationStateWaitRegistration',
            terms_of_service: {_: 'termsOfService', text: {_: 'formattedText', text: 'secret terms'}, min_user_age: 18, show_popup: true},
        },
        {_: 'authorizationStateReady'},
    ];
    for (const state of states) {
        result.client.emit('update', {_: 'updateAuthorizationState', authorization_state: state});
    }
    result.client.emit('update', {_: 'updateOption', name: 'language_code', value: 'en'});
    result.client.emit('update', {_: 'updateGroupCallMessageLevels', group_call_id: 1, levels: []});

    assert.equal(result.info.some((record) => record.message === 'TDLib update received'), false);
    assert.equal(result.info.some((record) => record.message === 'TDLib connection state changed'), false);
    assert.equal(result.debug.filter((record) => record.message === 'TDLib update received').length, states.length + 2);
    assert.equal(result.info.filter((record) => record.message === 'TDLib authorization state changed').length, states.length);
    const otherDeviceRecord = result.info.find((record) => record.data.state === 'authorizationStateWaitOtherDeviceConfirmation');
    assert.deepEqual(JSON.parse(otherDeviceRecord.data.authorizationStateDetails), {qrLoginAvailable: true});
    const registrationRecord = result.info.find((record) => record.data.state === 'authorizationStateWaitRegistration');
    assert.deepEqual(JSON.parse(registrationRecord.data.authorizationStateDetails), {
        hasTermsOfService: true,
        minimumUserAge: 18,
        showTermsPopup: true,
    });
    await result.adapter.close();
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
