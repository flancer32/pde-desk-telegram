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
    const errors = [];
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
        error(message, data) { errors.push({message, data}); },
    })};
    const adapter = TdlibAdapter({bridge, config, fs, logger: /** @type {TeqFw_Log_Provider} */ (/** @type {unknown} */ (logger))});
    return {adapter, client, info, debug, errors};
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
        if (request._ === 'getMessage') {
            if (request.message_id === '21') return {_: 'message', id: '21', chat_id: request.chat_id, date: 1700000021, sender_id: {_: 'messageSenderUser', user_id: '8'}, content: {_: 'messageText', text: {text: 'parent text'}}};
            return {_: 'message', id: '22', chat_id: request.chat_id, date: 1700000022, content: {_: 'messagePhoto', caption: {_: 'formattedText', text: 'photo caption'}}};
        }
        if (request._ === 'getChatHistory') return {_: 'messages', total_count: 2, messages: [
            {_: 'message', id: '20', chat_id: request.chat_id, date: 1700000020, sender_id: {_: 'messageSenderChat', chat_id: '-1004'}, reply_to: {_: 'messageReplyToMessage', chat_id: request.chat_id, message_id: '18', quote: {_: 'textQuote', text: {_: 'formattedText', text: 'quoted fragment'}, position: 2, is_manual: true}}, content: {_: 'messagePhoto'}},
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
            {chatId: '-1004', messageId: '20', date: 1700000020, senderChatId: '-1004', contentType: 'photo', replyTo: {chatId: '-1004', messageId: '18', quote: 'quoted fragment'}},
            {chatId: '-1004', messageId: '19', date: 1700000019, senderUserId: '7', contentType: 'text', text: 'older'},
        ],
        nextBeforeMessageId: '19',
    });
    assert.deepEqual(await result.adapter.getMessage({chatId: '-1004', messageId: '21'}), {
        chatId: '-1004', messageId: '21', date: 1700000021, senderUserId: '8', contentType: 'text', text: 'parent text',
    });
    assert.deepEqual(await result.adapter.getMessage({chatId: '-1004', messageId: '22'}), {
        chatId: '-1004', messageId: '22', date: 1700000022, contentType: 'photo', text: 'photo caption',
    });
    assert.deepEqual(result.client.invocations.filter(({_}) => _ === 'loadChats' || _ === 'searchChats' || _ === 'getChatHistory'), [
        {_: 'loadChats', limit: 4},
        {_: 'searchChats', query: 'a', limit: 2},
        {_: 'getChatHistory', chat_id: '-1004', from_message_id: '21', offset: 0, limit: 2, only_local: false},
    ]);
    await result.adapter.close();
});

test('chat history preserves a reply reference when the parent is unavailable', async () => {
    const result = createAdapter();
    result.client.setInvokeHandler(async (request) => {
        if (request._ === 'getAuthorizationState') return {_: 'authorizationStateReady'};
        if (request._ === 'getChatHistory') return {_: 'messages', messages: [{
            _: 'message', id: '12', chat_id: request.chat_id, date: 1700000012,
            reply_to: {_: 'messageReplyToMessage', chat_id: request.chat_id, message_id: '11'},
            content: {_: 'messageText', text: {text: 'question'}},
        }]};
        if (request._ === 'getMessage') throw Object.assign(new Error('missing'), {code: 404});
        return request._ === 'getMe' ? {id: '42'} : {};
    });
    await result.adapter.initialize();
    result.client.emit('update', {_: 'updateAuthorizationState', authorization_state: {_: 'authorizationStateReady'}});
    await delay(0);

    const history = await result.adapter.getChatHistory({chatId: '-1004', limit: 1});
    assert.deepEqual(history.messages[0], {
        chatId: '-1004', messageId: '12', date: 1700000012, contentType: 'text', text: 'question',
        replyTo: {chatId: '-1004', messageId: '11'},
    });
    assert.equal(result.client.invocations.some(({_}) => _ === 'getMessage'), false);
    await result.adapter.close();
});

test('chat history logs safe cursor diagnostics and advances without duplicating a page', async () => {
    const result = createAdapter();
    const pages = new Map([
        ['0:0', ['30', '29', '28']],
        ['28:0', ['27', '26', '25']],
        ['25:0', []],
    ]);
    result.client.setInvokeHandler(async (request) => {
        if (request._ === 'getAuthorizationState') return {_: 'authorizationStateReady'};
        if (request._ === 'getChatHistory') {
            const messageIds = pages.get(`${request.from_message_id}:${request.offset}`) ?? [];
            return {_: 'messages', messages: messageIds.map((id) => ({
                _: 'message', id, chat_id: request.chat_id, date: Number(id),
                sender_id: {_: 'messageSenderUser', user_id: '7'},
                content: {_: 'messageText', text: {text: 'sensitive message body'}},
            }))};
        }
        return request._ === 'getMe' ? {id: '42'} : {};
    });
    await result.adapter.initialize();
    result.client.emit('update', {_: 'updateAuthorizationState', authorization_state: {_: 'authorizationStateReady'}});
    await delay(0);

    const first = await result.adapter.getChatHistory({chatId: '-1004', limit: 3});
    const second = await result.adapter.getChatHistory({chatId: '-1004', beforeMessageId: first.nextBeforeMessageId, limit: 3});
    const empty = await result.adapter.getChatHistory({chatId: '-1004', beforeMessageId: second.nextBeforeMessageId, limit: 3});

    assert.deepEqual(first.messages.map(({messageId}) => messageId), ['30', '29', '28']);
    assert.equal(first.nextBeforeMessageId, '28');
    assert.deepEqual(second.messages.map(({messageId}) => messageId), ['27', '26', '25']);
    assert.equal(second.nextBeforeMessageId, '25');
    assert.deepEqual(empty, {chatId: '-1004', messages: []});
    assert.equal(new Set([...first.messages, ...second.messages].map(({messageId}) => messageId)).size, 6);
    assert.equal(first.messages.length <= 3 && second.messages.length <= 3 && empty.messages.length <= 3, true);
    assert.deepEqual(result.client.invocations.filter(({_}) => _ === 'getChatHistory'), [
        {_: 'getChatHistory', chat_id: '-1004', from_message_id: '0', offset: 0, limit: 3, only_local: false},
        {_: 'getChatHistory', chat_id: '-1004', from_message_id: '28', offset: 0, limit: 3, only_local: false},
        {_: 'getChatHistory', chat_id: '-1004', from_message_id: '25', offset: 0, limit: 3, only_local: false},
    ]);
    const historyLogs = result.info.filter(({message}) => message === 'Telegram chat history completed');
    assert.equal(historyLogs.length, 3);
    assert.deepEqual(historyLogs.map(({data}) => data), [
        {
            operation: 'telegram.chat.history', chatId: '-1004', requestedLimit: 3, beforeMessageId: null,
            tdlibRequest: {_: 'getChatHistory', chat_id: '-1004', from_message_id: '0', offset: 0, limit: 3, only_local: false},
            tdlibRequestCount: 1, responseType: 'messages', responseMessageCount: 3, firstMessageId: '30', lastMessageId: '28', nextBeforeMessageId: '28', requestDurationMs: historyLogs[0].data.requestDurationMs,
        },
        {
            operation: 'telegram.chat.history', chatId: '-1004', requestedLimit: 3, beforeMessageId: '28',
            tdlibRequest: {_: 'getChatHistory', chat_id: '-1004', from_message_id: '28', offset: 0, limit: 3, only_local: false},
            tdlibRequestCount: 1, responseType: 'messages', responseMessageCount: 3, firstMessageId: '27', lastMessageId: '25', nextBeforeMessageId: '25', requestDurationMs: historyLogs[1].data.requestDurationMs,
        },
        {
            operation: 'telegram.chat.history', chatId: '-1004', requestedLimit: 3, beforeMessageId: '25',
            tdlibRequest: {_: 'getChatHistory', chat_id: '-1004', from_message_id: '25', offset: 0, limit: 3, only_local: false},
            tdlibRequestCount: 1, responseType: 'messages', responseMessageCount: 0, firstMessageId: null, lastMessageId: null, nextBeforeMessageId: null, requestDurationMs: historyLogs[2].data.requestDurationMs,
        },
    ]);
    assert.equal(historyLogs.every(({data}) => Number.isSafeInteger(data.requestDurationMs) && data.requestDurationMs >= 0), true);
    assert.equal(JSON.stringify(historyLogs).includes('sensitive message body'), false);
    await result.adapter.close();
});

test('chat history bounds oversized pages and logs malformed response diagnostics safely', async () => {
    const result = createAdapter();
    const secret = randomBytes(18).toString('base64url');
    result.client.setInvokeHandler(async (request) => {
        if (request._ === 'getAuthorizationState') return {_: 'authorizationStateReady'};
        if (request._ !== 'getChatHistory') return request._ === 'getMe' ? {id: '42'} : {};
        if (request.from_message_id === '0') return {_: 'messages', messages: ['5', '4', '3'].map((id) => ({
            _: 'message', id, chat_id: request.chat_id, date: Number(id), content: {_: 'messagePhoto'},
        }))};
        if (request.from_message_id === '4') return {_: 'messages', messages: [
            {_: 'message', id: 'not-a-cursor', chat_id: request.chat_id, date: 4, content: {_: 'messageText', text: {text: secret}}},
        ]};
        throw Object.assign(new Error(`Telegram rejected token=${secret}`), {code: 401});
    });
    await result.adapter.initialize();
    result.client.emit('update', {_: 'updateAuthorizationState', authorization_state: {_: 'authorizationStateReady'}});
    await delay(0);

    const bounded = await result.adapter.getChatHistory({chatId: '-1004', limit: 2});
    assert.deepEqual(bounded.messages.map(({messageId}) => messageId), ['5', '4']);
    assert.equal(bounded.nextBeforeMessageId, '4');
    await assert.rejects(result.adapter.getChatHistory({chatId: '-1004', beforeMessageId: '4', limit: 2}), {
        code: 'TELEGRAM_GET_CHAT_HISTORY_FAILED',
    });
    await assert.rejects(result.adapter.getChatHistory({chatId: '-1004', beforeMessageId: '3', limit: 2}), {
        code: 'TELEGRAM_GET_CHAT_HISTORY_FAILED_401',
    });

    const success = result.info.find(({message}) => message === 'Telegram chat history completed');
    assert.equal(success.data.responseMessageCount, 3);
    assert.equal(success.data.lastMessageId, '4');
    const malformed = result.errors.find(({message, data}) => message === 'Telegram chat history failed' && data.beforeMessageId === '4');
    assert.equal(malformed.data.responseType, 'messages');
    assert.equal(malformed.data.responseMessageCount, 1);
    assert.equal(malformed.data.code, 'TELEGRAM_GET_CHAT_HISTORY_FAILED');
    const failure = result.errors.find(({message, data}) => message === 'Telegram chat history failed' && data.beforeMessageId === '3');
    assert.deepEqual(failure.data.tdlibRequest, {_: 'getChatHistory', chat_id: '-1004', from_message_id: '3', offset: 0, limit: 2, only_local: false});
    assert.equal(failure.data.code, 'TELEGRAM_GET_CHAT_HISTORY_FAILED_401');
    assert.equal(failure.data.message.includes(secret), false);
    assert.equal(JSON.stringify(failure).includes(secret), false);
    await result.adapter.close();
});

test('TDLib sends plain formattedText and spoiler entity ranges measured in UTF-16 code units', async () => {
    const result = createAdapter();
    let sequence = 0;
    result.client.setInvokeHandler(async (request) => {
        if (request._ === 'getAuthorizationState') return {_: 'authorizationStateReady'};
        if (request._ === 'sendMessage') {
            const temporaryMessageId = String(++sequence);
            const text = request.input_message_content.text;
            result.client.emit('update', {
                _: 'updateMessageSendSucceeded',
                old_message_id: temporaryMessageId,
                message: {
                    _: 'message', id: String(sequence + 10), chat_id: request.chat_id,
                    sender_id: {_: 'messageSenderUser', user_id: '42'},
                    content: {_: 'messageText', text: {_: 'formattedText', text: text.text}},
                },
            });
            return {_: 'message', id: temporaryMessageId, chat_id: request.chat_id};
        }
        return request._ === 'getMe' ? {id: '42'} : {};
    });
    await result.adapter.initialize();
    result.client.emit('update', {_: 'updateAuthorizationState', authorization_state: {_: 'authorizationStateReady'}});
    await delay(0);

    const plain = await result.adapter.sendMessage({chatId: '-1001', text: 'plain text'});
    const spoiler = await result.adapter.sendMessage({
        chatId: '-1001', text: 'A😀secret', entities: [{type: 'spoiler', offset: 3, length: 6}],
    });
    const sent = result.client.invocations.filter(({_}) => _ === 'sendMessage');
    assert.deepEqual(sent.map(({input_message_content}) => input_message_content.text), [
        {_: 'formattedText', text: 'plain text', entities: []},
        {_: 'formattedText', text: 'A😀secret', entities: [{
            _: 'textEntity', offset: 3, length: 6, type: {_: 'textEntityTypeSpoiler'},
        }]},
    ]);
    assert.equal(plain.status, 'success');
    assert.equal(spoiler.status, 'success');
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

test('history and message lookup share aggregate reactions from TDLib 1.8.66', async (t) => {
    const reaction = (type, count = 2) => ({
        _: 'messageReaction', type, total_count: count, is_chosen: true,
        used_sender_id: {_: 'messageSenderUser', user_id: '901'},
        recent_sender_ids: [{_: 'messageSenderUser', user_id: '902'}],
    });
    const emoji = reaction({_: 'reactionTypeEmoji', emoji: '👍'}, 7);
    const dislike = reaction({_: 'reactionTypeEmoji', emoji: '👎'}, 3);
    const custom = reaction({_: 'reactionTypeCustomEmoji', custom_emoji_id: '9223372036854775807'});
    const paid = reaction({_: 'reactionTypePaid'}, 15);
    const cases = [
        {name: 'no interaction info', info: undefined, expected: undefined},
        {name: 'no reactions', info: {_: 'messageInteractionInfo'}, expected: undefined},
        {name: 'null reactions', info: {reactions: null}, expected: undefined},
        {name: 'empty reactions', items: [], expected: undefined},
        {name: 'two users with the same emoji', items: [reaction({_: 'reactionTypeEmoji', emoji: '👍'}, 2)], expected: [{type: 'emoji', emoji: '👍', count: 2}]},
        {name: 'one emoji', items: [emoji], expected: [{type: 'emoji', emoji: '👍', count: 7}]},
        {name: 'multiple emoji', items: [emoji, dislike], expected: [{type: 'emoji', emoji: '👍', count: 7}, {type: 'emoji', emoji: '👎', count: 3}]},
        {name: 'custom emoji preserves int64', items: [custom], expected: [{type: 'customEmoji', customEmojiId: '9223372036854775807', count: 2}]},
        {name: 'safe numeric custom emoji', items: [reaction({_: 'reactionTypeCustomEmoji', custom_emoji_id: 123})], expected: [{type: 'customEmoji', customEmojiId: '123', count: 2}]},
        {name: 'paid', items: [paid], expected: [{type: 'paid', count: 15}]},
        {name: 'mixed reaction kinds', items: [emoji, custom, paid], expected: [{type: 'emoji', emoji: '👍', count: 7}, {type: 'customEmoji', customEmojiId: '9223372036854775807', count: 2}, {type: 'paid', count: 15}]},
        {name: 'saved message tags', tags: true, items: [emoji], expected: undefined},
        {name: 'invalid container', info: {reactions: {_: 'unexpected', reactions: [emoji]}}, expected: undefined},
        {name: 'invalid list', info: {reactions: {_: 'messageReactions', reactions: {}}}, expected: undefined},
        {name: 'invalid entries are omitted', items: [
            null, 3, {}, {...emoji, _: 'unexpected'}, {...emoji, type: null},
            reaction({_: 'reactionTypeFuture'}),
            reaction({_: 'reactionTypeEmoji', emoji: ''}),
            reaction({_: 'reactionTypeEmoji', emoji: '  '}),
            reaction({_: 'reactionTypeEmoji', emoji: 1}),
            reaction({_: 'reactionTypeCustomEmoji', custom_emoji_id: 'invalid'}),
            reaction({_: 'reactionTypeCustomEmoji', custom_emoji_id: '0'}),
            reaction({_: 'reactionTypeCustomEmoji', custom_emoji_id: Number.MAX_SAFE_INTEGER + 1}),
            ...[0, -1, 1.5, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1, '7', null].map((count) => ({...emoji, total_count: count})),
        ], expected: undefined},
        {name: 'valid entries survive malformed neighbors', items: [null, emoji, reaction({_: 'reactionTypeFuture'}), custom, paid], expected: [{type: 'emoji', emoji: '👍', count: 7}, {type: 'customEmoji', customEmojiId: '9223372036854775807', count: 2}, {type: 'paid', count: 15}]},
    ];
    for (const scenario of cases) await t.test(scenario.name, async () => {
        const result = createAdapter();
        const info = scenario.items === undefined ? scenario.info : {
            _: 'messageInteractionInfo',
            reactions: {_: 'messageReactions', reactions: scenario.items, are_tags: scenario.tags ?? false,
                paid_reactors: [{sender_id: {_: 'messageSenderUser', user_id: '903'}, star_count: 15}], can_get_added_reactions: true},
        };
        const message = {
            _: 'message', id: '20', chat_id: '-1004', date: 1700000020,
            sender_id: {_: 'messageSenderUser', user_id: '7'},
            content: {_: 'messageText', text: {text: 'message text'}},
            reply_to: {_: 'messageReplyToMessage', chat_id: '-1004', message_id: '19'},
            interaction_info: info,
        };
        result.client.setInvokeHandler(async (request) => {
            if (request._ === 'getAuthorizationState') return {_: 'authorizationStateReady'};
            if (request._ === 'getMessage') return message;
            if (request._ === 'getChatHistory') return {_: 'messages', messages: [message]};
            return request._ === 'getMe' ? {id: '42'} : {};
        });
        try {
            await result.adapter.initialize();
            result.client.emit('update', {_: 'updateAuthorizationState', authorization_state: {_: 'authorizationStateReady'}});
            await delay(0);
            const history = await result.adapter.getChatHistory({chatId: '-1004', limit: 1});
            const fetched = await result.adapter.getMessage({chatId: '-1004', messageId: '20'});
            const expected = {
                chatId: '-1004', messageId: '20', date: 1700000020, contentType: 'text', text: 'message text',
                senderUserId: '7', replyTo: {chatId: '-1004', messageId: '19'},
                ...(scenario.expected ? {reactions: scenario.expected} : {}),
            };
            assert.deepEqual(history.messages, [expected]);
            assert.deepEqual(fetched, expected);
            assert.equal(Object.hasOwn(fetched, 'reactions'), Boolean(scenario.expected));
            if (fetched.reactions) {
                assert.ok(Object.isFrozen(fetched.reactions));
                assert.ok(fetched.reactions.every(Object.isFrozen));
            }
            const diagnostics = JSON.stringify([...result.info, ...result.debug, ...result.errors]);
            for (const field of ['recent_sender_ids', 'used_sender_id', 'paid_reactors']) {
                assert.equal(diagnostics.includes(field), false, field);
            }
        } finally {
            await result.adapter.close();
        }
    });
});

// Model TDLib 1.8.66's exclusive offset=0 cursor independently of Desk code.
async function historyAdapter(handler) {
    const fixture = createAdapter();
    fixture.client.setInvokeHandler(async request => {
        if (request._ === 'getChatHistory') {
            assert.equal(request.offset, 0);
            assert.equal(request.only_local, false);
            assert.ok(request.limit > 0 && request.limit <= 100);
            const ids = await handler(request);
            return {_: 'messages', messages: ids.map(id => ({
                _: 'message', id, chat_id: request.chat_id, date: 1700000000,
                sender_id: {_: 'messageSenderUser', user_id: '7'},
                content: {_: 'messageText', text: {text: `message ${id}`}},
                interaction_info: {reactions: {_: 'messageReactions', reactions: [
                    {_: 'messageReaction', type: {_: 'reactionTypeEmoji', emoji: '👍'}, total_count: 2},
                ]}},
            }))};
        }
        return request._ === 'getMe' ? {id: '42'} : {};
    });
    await fixture.adapter.initialize();
    fixture.client.emit('update', {_: 'updateAuthorizationState', authorization_state: {_: 'authorizationStateReady'}});
    await delay(0);
    return fixture;
}

test('history fills limit 5 after TDLib initially returns only one message', async () => {
    const batches = new Map([['0', ['10']], ['10', ['9', '8']], ['8', ['7', '6']]]);
    const fixture = await historyAdapter(request => batches.get(request.from_message_id));
    try {
        const page = await fixture.adapter.getChatHistory({chatId: '-1004', limit: 5});
        assert.deepEqual(page.messages.map(message => message.messageId), ['10', '9', '8', '7', '6']);
        assert.equal(page.nextBeforeMessageId, '6');
        assert.ok(page.messages.every(message => message.reactions[0].count === 2));
        const calls = fixture.client.invocations.filter(request => request._ === 'getChatHistory');
        assert.deepEqual(calls.map(request => [request.from_message_id, request.limit]), [['0', 5], ['10', 4], ['8', 2]]);
        const log = fixture.info.find(entry => entry.message === 'Telegram chat history completed');
        assert.equal(log.data.tdlibRequestCount, 3);
        assert.equal(log.data.responseMessageCount, 5);
    } finally { await fixture.adapter.close(); }
});

test('history traverses deleted cursors and short batches without omissions or repeated IDs', async () => {
    const rows = ['12', '10', '8', '6', '4', '2'];
    const fixture = await historyAdapter(request => rows
        .filter(id => request.from_message_id === '0' || BigInt(id) < BigInt(request.from_message_id))
        .slice(0, Math.min(request.limit, 2)));
    try {
        const first = await fixture.adapter.getChatHistory({chatId: '-1004', beforeMessageId: '11', limit: 3});
        assert.deepEqual(first.messages.map(message => message.messageId), ['10', '8', '6']);
        const second = await fixture.adapter.getChatHistory({chatId: '-1004', beforeMessageId: first.nextBeforeMessageId, limit: 3});
        assert.deepEqual(second.messages.map(message => message.messageId), ['4', '2']);
        const empty = await fixture.adapter.getChatHistory({chatId: '-1004', beforeMessageId: second.nextBeforeMessageId, limit: 3});
        assert.deepEqual(empty, {chatId: '-1004', messages: []});
        const ids = [...first.messages, ...second.messages].map(message => message.messageId);
        assert.equal(new Set(ids).size, ids.length);
    } finally { await fixture.adapter.close(); }
});

test('history fills a maximum-size page even when every TDLib batch has one message', async () => {
    const fixture = await historyAdapter(request => [request.from_message_id === '0' ? '1000' : String(BigInt(request.from_message_id) - 1n)]);
    try {
        const page = await fixture.adapter.getChatHistory({chatId: '-1004', limit: 100});
        assert.equal(page.messages.length, 100);
        assert.equal(page.messages[0].messageId, '1000');
        assert.equal(page.nextBeforeMessageId, '901');
        assert.equal(fixture.client.invocations.filter(request => request._ === 'getChatHistory').length, 100);
    } finally { await fixture.adapter.close(); }
});

test('history handles overlap and duplicate IDs while enforcing its output limit', async () => {
    const batches = new Map([['0', ['10', '10', '9']], ['9', ['9', '8']], ['8', ['7']]]);
    const fixture = await historyAdapter(request => batches.get(request.from_message_id));
    try {
        const page = await fixture.adapter.getChatHistory({chatId: '-1004', limit: 4});
        assert.deepEqual(page.messages.map(message => message.messageId), ['10', '9', '8', '7']);
    } finally { await fixture.adapter.close(); }
});

test('history refuses a non-advancing or unordered response without looping or returning partial success', async t => {
    for (const ids of [['10'], ['11', '10'], ['8', '9']]) await t.test(JSON.stringify(ids), async () => {
        const fixture = await historyAdapter(() => ids);
        try {
            await assert.rejects(fixture.adapter.getChatHistory({chatId: '-1004', beforeMessageId: '10', limit: 5}), {code: 'TELEGRAM_GET_CHAT_HISTORY_FAILED'});
            assert.equal(fixture.client.invocations.filter(request => request._ === 'getChatHistory').length, 1);
        } finally { await fixture.adapter.close(); }
    });
});

test('history propagates a later TDLib failure instead of returning a falsely complete page', async () => {
    const fixture = await historyAdapter(request => {
        if (request.from_message_id === '0') return ['10'];
        throw Object.assign(new Error('unavailable'), {code: 503});
    });
    try {
        await assert.rejects(fixture.adapter.getChatHistory({chatId: '-1004', limit: 5}), {code: 'TELEGRAM_GET_CHAT_HISTORY_FAILED_503'});
        assert.equal(fixture.client.invocations.filter(request => request._ === 'getChatHistory').length, 2);
    } finally { await fixture.adapter.close(); }
});

test('TDLib link preview suppression is opt-in and independent of formatting', async () => {
    const fixture = createAdapter();
    const text = 'https://example.com';
    let sequence = 0;
    fixture.client.setInvokeHandler(async request => {
        if (request._ === 'parseTextEntities') {
            assert.deepEqual(request.parse_mode, {_: 'textParseModeHTML'});
            return {_: 'formattedText', text: request.text, entities: [{_: 'textEntity', offset: 0, length: text.length, type: {_: 'textEntityTypeBold'}}]};
        }
        if (request._ === 'sendMessage') {
            const id = String(++sequence);
            fixture.client.emit('update', {_: 'updateMessageSendSucceeded', old_message_id: id, message: {
                _: 'message', id: String(sequence + 100), chat_id: request.chat_id,
                sender_id: {_: 'messageSenderUser', user_id: '42'},
                content: {_: 'messageText', text: request.input_message_content.text},
            }});
            return {_: 'message', id, chat_id: request.chat_id};
        }
        return request._ === 'getMe' ? {id: '42'} : {};
    });
    try {
        await fixture.adapter.initialize();
        fixture.client.emit('update', {_: 'updateAuthorizationState', authorization_state: {_: 'authorizationStateReady'}});
        await delay(0);
        const formats = /** @type {Array<Partial<Pde_Desk_Telegram_Message_Input>>} */ ([{}, {parseMode: 'HTML'}, {entities: [{type: 'bold', offset: 0, length: text.length}]}]);
        for (const disableLinkPreview of [undefined, false, true]) for (const format of formats) {
            const outcome = await fixture.adapter.sendMessage({chatId: '-1007', text, ...format, ...(disableLinkPreview === undefined ? {} : {disableLinkPreview})});
            assert.equal(outcome.status, 'success');
            const sent = fixture.client.invocations.filter(request => request._ === 'sendMessage').at(-1);
            assert.deepEqual(sent.input_message_content, {
                _: 'inputMessageText',
                text: {_: 'formattedText', text, entities: format.parseMode || format.entities
                    ? [{_: 'textEntity', offset: 0, length: text.length, type: {_: 'textEntityTypeBold'}}] : []},
                ...(disableLinkPreview === true ? {link_preview_options: {_: 'linkPreviewOptions', is_disabled: true}} : {}),
            });
        }
        assert.equal(fixture.client.invocations.filter(request => request._ === 'parseTextEntities').length, 3);
    } finally { await fixture.adapter.close(); }
});

test('TDLib rejects invalid disableLinkPreview before client initialization or sending', async () => {
    const fixture = createAdapter();
    try {
        for (const value of [null, 0, 1, 'true', 'false', [], {}]) {
            await assert.rejects(fixture.adapter.sendMessage(/** @type {Pde_Desk_Telegram_Message_Input} */ (/** @type {unknown} */ ({chatId: '-1007', text: 'https://example.com', disableLinkPreview: value}))), {code: 'INVALID_INPUT'});
        }
        assert.equal(fixture.client.invocations.length, 0);
    } finally { await fixture.adapter.close(); }
});

async function reactionFixture(handler) {
    const fixture = createAdapter();
    fixture.client.setInvokeHandler(async request => {
        if (request._ === 'getMessageAddedReactions') return handler(request);
        if (request._ === 'getMessage') return {_: 'message', chat_id: request.chat_id, id: request.message_id,
            date: 1700000000, content: {_: 'messageText', text: {text: 'not for diagnostic logs'}}};
        return request._ === 'getMe' ? {id: '42'} : {};
    });
    await fixture.adapter.initialize();
    fixture.client.emit('update', {_: 'updateAuthorizationState', authorization_state: {_: 'authorizationStateReady'}});
    return fixture;
}

function addedReaction(type, sender = '1') {
    return {_: 'addedReaction', type, sender_id: {_: 'messageSenderUser', user_id: sender}, date: 1700000000};
}

const emojiReaction = {_: 'reactionTypeEmoji', emoji: '💯'};

test('explicit reaction totals read one list entry per message, even without cached metadata', async () => {
    const fixture = await reactionFixture(request => {
        assert.equal(request.limit, 1);
        assert.equal(request.offset, '');
        return {_: 'addedReactions', total_count: request.message_id === '20' ? 7 : 0,
            reactions: request.message_id === '20' ? [addedReaction(emojiReaction)] : [], next_offset: request.message_id === '20' ? 'not-needed' : ''};
    });
    try {
        const result = await fixture.adapter.getMessageReactions({chatId: '-1004', messageIds: ['20', '19'], includeBreakdown: false});
        assert.deepEqual(result, {chatId: '-1004', paidReactionsIncluded: false, results: [
            {messageId: '20', status: 'success', totalCount: 7}, {messageId: '19', status: 'success', totalCount: 0},
        ]});
        assert.equal(fixture.client.invocations.filter(r => r._ === 'getMessageAddedReactions').length, 2);
        assert.ok(Object.isFrozen(result.results));
    } finally { await fixture.adapter.close(); }
});

test('explicit breakdown groups multiple users and custom emoji over all pages', async () => {
    const custom = {_: 'reactionTypeCustomEmoji', custom_emoji_id: '9223372036854775807'};
    const fixture = await reactionFixture(request => {
        assert.equal(request.limit, 100);
        return {_: 'addedReactions', total_count: 4, reactions: request.offset === ''
            ? [addedReaction(emojiReaction, '1'), addedReaction(custom, '1')]
            : [addedReaction(emojiReaction, '2'), addedReaction({_: 'reactionTypeEmoji', emoji: '😁'}, '3')],
        next_offset: request.offset === '' ? 'private-cursor-marker' : ''};
    });
    try {
        const result = await fixture.adapter.getMessageReactions({chatId: '-1004', messageIds: ['20'], includeBreakdown: true});
        assert.deepEqual(result.results, [{messageId: '20', status: 'success', totalCount: 4, reactions: [
            {type: 'emoji', emoji: '💯', count: 2}, {type: 'customEmoji', customEmojiId: '9223372036854775807', count: 1},
            {type: 'emoji', emoji: '😁', count: 1},
        ]}]);
        assert.ok(Object.isFrozen(result.results[0]));
        if (result.results[0].status === 'success') assert.ok(result.results[0].reactions.every(Object.isFrozen));
        const logs = JSON.stringify([...fixture.info, ...fixture.debug, ...fixture.errors]);
        for (const text of ['sender_id', 'private-cursor-marker', 'not for diagnostic logs']) assert.equal(logs.includes(text), false, text);
    } finally { await fixture.adapter.close(); }
});

test('invalid, unavailable and changing reaction lists remain per-message failures rather than zeros', async t => {
    const valid = {_: 'addedReactions', total_count: 2, reactions: [addedReaction(emojiReaction)], next_offset: 'next'};
    const scenarios = [
        {name: 'unavailable', page: () => { throw Object.assign(new Error('private-error-marker'), {code: 400}); }},
        {name: 'temporary failure', page: () => { throw Object.assign(new Error('private-error-marker'), {code: 503}); }},
        {name: 'invalid container', page: () => ({})},
        {name: 'negative total', page: () => ({...valid, total_count: -1})},
        {name: 'oversized full list', page: () => ({...valid, total_count: 10001})},
        {name: 'invalid entry', page: () => ({...valid, reactions: [{type: emojiReaction}]})},
        {name: 'unknown type', page: () => ({...valid, reactions: [addedReaction({_: 'reactionTypeFuture'})]})},
        {name: 'paid unsupported', page: () => ({...valid, reactions: [addedReaction({_: 'reactionTypePaid'})]})},
        {name: 'missing entries', page: () => ({...valid, next_offset: ''})},
        {name: 'empty advancing page', page: () => ({...valid, reactions: []})},
        {name: 'repeated entry', page: () => valid},
        {name: 'changed total', page: request => request.offset ? {...valid, total_count: 3} : valid},
        {name: 'repeated cursor', page: request => ({...valid, total_count: 4, reactions: [addedReaction(emojiReaction, request.offset ? '2' : '1')]})},
        {name: 'bounded pagination', page: request => ({...valid, total_count: 101, next_offset: String(Number(request.offset || 0) + 1), reactions: [addedReaction(emojiReaction, String(Number(request.offset || 0) + 1))]})},
    ];
    for (const scenario of scenarios) await t.test(scenario.name, async () => {
        const fixture = await reactionFixture(scenario.page);
        try {
            const result = await fixture.adapter.getMessageReactions({chatId: '-1004', messageIds: ['20'], includeBreakdown: true});
            assert.equal(result.results[0].status, 'failed');
            assert.equal(Object.hasOwn(result.results[0], 'totalCount'), false);
            assert.equal(Object.hasOwn(result.results[0], 'reactions'), false);
            assert.equal(JSON.stringify([...fixture.debug, ...fixture.errors]).includes('private-error-marker'), false);
            assert.ok(fixture.client.invocations.filter(r => r._ === 'getMessageAddedReactions').length <= 100);
        } finally { await fixture.adapter.close(); }
    });
});

test('reaction batches bound concurrency, preserve input order, and isolate unavailable messages', async () => {
    let active = 0;
    let maximum = 0;
    const fixture = await reactionFixture(async request => {
        active += 1;
        maximum = Math.max(maximum, active);
        await delay(request.message_id === '1' ? 5 : 0);
        active -= 1;
        if (request.message_id === '2') throw Object.assign(new Error('Unavailable'), {code: 403});
        return {_: 'addedReactions', total_count: 0, reactions: [], next_offset: ''};
    });
    try {
        const ids = Array.from({length: 9}, (_, i) => String(i + 1));
        const result = await fixture.adapter.getMessageReactions({chatId: '-1004', messageIds: ids, includeBreakdown: true});
        assert.deepEqual(result.results.map(m => m.messageId), ids);
        assert.equal(result.results[1].status, 'failed');
        assert.equal(result.results.filter(m => m.status === 'success').length, 8);
        assert.ok(maximum <= 4 && maximum > 1);
        assert.equal(active, 0);
        assert.equal(fixture.client.invocations.some(r => ['viewMessages', 'openChat', 'sendMessage', 'addMessageReaction'].includes(r._)), false);
    } finally { await fixture.adapter.close(); }
});

test('refinement rejects Saved Messages tags and mismatched messages before reading lists', async t => {
    for (const scenario of ['tags', 'different-message']) await t.test(scenario, async () => {
        let lists = 0;
        const fixture = await reactionFixture(() => { lists += 1; return {}; });
        fixture.client.setInvokeHandler(async request => {
            if (request._ === 'getMessage') return {_: 'message', chat_id: request.chat_id,
                id: scenario === 'tags' ? request.message_id : '99', date: 1700000000,
                interaction_info: {reactions: {_: 'messageReactions', are_tags: true, reactions: []}}};
            if (request._ === 'getMessageAddedReactions') { lists += 1; return {}; }
            return {};
        });
        try {
            const result = await fixture.adapter.getMessageReactions({chatId: '-1004', messageIds: ['20'], includeBreakdown: false});
            assert.equal(result.results[0].status, 'failed');
            assert.equal(lists, 0);
        } finally { await fixture.adapter.close(); }
    });
});

test('refinement excludes Saved Messages even when the snapshot has lost tag metadata', async () => {
    let lists = 0;
    const fixture = await reactionFixture(() => { lists += 1; return {}; });
    try {
        await assert.rejects(fixture.adapter.getMessageReactions({chatId: '42', messageIds: ['20'], includeBreakdown: false}), {code: 'TELEGRAM_CAPABILITY_UNSUPPORTED'});
        assert.equal(lists, 0);
    } finally { await fixture.adapter.close(); }
});
