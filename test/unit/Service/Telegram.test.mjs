import assert from 'node:assert/strict';
import {test} from 'node:test';
import TelegramService from '../../../src/Service/Telegram.mjs';

function adapter(value) {
    return /** @type {Pde_Desk_Telegram_Adapter_Any} */ (/** @type {unknown} */ (value));
}

function invocation(resourceConnection) {
    return /** @type {Pde_Desk_Telegram_Local_Invocation} */ ({
        resourceConnection,
        authorization: {
            clientId: 'https://runtime-test-client.example/metadata.json',
            capabilityId: 'telegram.message.send',
            resource: 'telegram:chat:7',
            delegationId: 'runtime-test-delegation',
        },
    });
}

test('Telegram service normalizes legacy adapter identity and unavailable state', async () => {
    const ready = TelegramService({adapter: adapter({async getMe() { return {userId: '42', username: 'ada'}; }})});
    assert.deepEqual(await ready.getMe(), {status: 'success', result: {userId: '42', username: 'ada'}});

    const unavailable = TelegramService({adapter: adapter({async getMe() { throw Object.assign(new Error('not ready'), {code: 'TELEGRAM_NOT_READY'}); }})});
    assert.deepEqual(await unavailable.getMe(), {status: 'unavailable', error: {code: 'TELEGRAM_NOT_READY', message: 'not ready'}});
});

test('Telegram service normalizes contact profiles', async () => {
    const telegram = TelegramService({adapter: adapter({async getContacts() {
        return {totalCount: 2, contacts: [{userId: '7', username: 'ada', firstName: 'Ada'}]};
    }})});
    assert.deepEqual(await telegram.executeLegacy('telegram.contact.list', {}), {
        status: 'success',
        result: {totalCount: 2, contacts: [{userId: '7', username: 'ada', firstName: 'Ada'}]},
    });
});

test('Telegram service normalizes chat read results and rejects malformed history', async () => {
    const telegram = TelegramService({adapter: adapter({
        async listChats() { return {chats: [{chatId: '-100', type: 'channel', title: 'News'}]}; },
        async getChat() { return {chatId: '7', type: 'private', title: 'Ada'}; },
        async searchChats() { return {chats: [{chatId: '-2', type: 'basicGroup', title: 'Study'}]}; },
        async getChatHistory() { return {chatId: '7', messages: [{chatId: '7', messageId: '3', date: 1700000000, senderUserId: '2', contentType: 'text', text: 'hello'}], nextBeforeMessageId: '3'}; },
        async getMessage(input) { return {chatId: input.chatId, messageId: input.messageId, date: 1700000001, senderUserId: '2', contentType: 'text', text: 'message'}; },
    })});
    assert.deepEqual(await telegram.executeLegacy('telegram.chat.list', {limit: 2}), {status: 'success', result: {chats: [{chatId: '-100', type: 'channel', title: 'News'}]}});
    assert.deepEqual(await telegram.executeLegacy('telegram.chat.get', {chatId: '7'}), {status: 'success', result: {chatId: '7', type: 'private', title: 'Ada'}});
    assert.deepEqual(await telegram.executeLegacy('telegram.chat.search', {query: 'study', limit: 2}), {status: 'success', result: {chats: [{chatId: '-2', type: 'basicGroup', title: 'Study'}]}});
    assert.deepEqual(await telegram.executeLegacy('telegram.chat.history', {chatId: '7', limit: 2}), {status: 'success', result: {chatId: '7', messages: [{chatId: '7', messageId: '3', date: 1700000000, senderUserId: '2', contentType: 'text', text: 'hello'}], nextBeforeMessageId: '3'}});
    assert.deepEqual(await telegram.executeLegacy('telegram.message.get', {chatId: '7', messageId: '3'}), {status: 'success', result: {chatId: '7', messageId: '3', date: 1700000001, senderUserId: '2', contentType: 'text', text: 'message'}});

    const malformed = TelegramService({adapter: adapter({async getChatHistory() { return {chatId: '7', messages: [{chatId: '8'}]}; }})});
    const outcome = await malformed.executeLegacy('telegram.chat.history', {chatId: '7', limit: 2});
    assert.equal(outcome.status, 'failed');
    assert.equal(outcome.error.code, 'ADAPTER_INVALID_RESULT');
});

test('Telegram service rejects malformed adapter success', async () => {
    const telegram = TelegramService({adapter: adapter({async sendMessage() { return {status: 'success', result: {chatId: '1'}}; }})});
    const result = await telegram.send({chatId: '1', text: 'hello'});
    assert.equal(result.status, 'failed');
    assert.equal(result.error.code, 'ADAPTER_INVALID_RESULT');
});

test('Telegram service routes canonical invocation through its injected router', async () => {
    const calls = [];
    const selected = {async sendMessage(input) {
        calls.push(input);
        return {status: 'success', result: {chatId: input.chatId, messageId: '21', senderUserId: '20', text: input.text}};
    }};
    const router = /** @type {Pde_Desk_Telegram_Service_ResourceConnectionRouter} */ (/** @type {unknown} */ ({resolve(resourceConnection, operation) {
        assert.equal(resourceConnection, 'bot-resource-connection');
        assert.equal(operation, 'telegram.message.send');
        return selected;
    }}));
    const telegram = TelegramService({router, adapter: adapter({})});
    const result = await telegram.execute('telegram.message.send', {chatId: '7', text: 'bot only'}, invocation('bot-resource-connection'));

    assert.equal(result.status, 'success');
    assert.equal(result.result.senderUserId, '20');
    assert.deepEqual(calls, [{chatId: '7', text: 'bot only'}]);
});

test('Telegram service reports router capability failures as unavailable', async () => {
    const router = /** @type {Pde_Desk_Telegram_Service_ResourceConnectionRouter} */ (/** @type {unknown} */ ({resolve() { throw Object.assign(new Error('unsupported'), {code: 'TELEGRAM_CAPABILITY_UNSUPPORTED'}); }}));
    const telegram = TelegramService({router, adapter: adapter({})});
    const result = await telegram.execute('telegram.message.send', {chatId: '7', text: 'unsupported'}, invocation('get-me-only'));

    assert.deepEqual(result, {
        status: 'unavailable',
        error: {code: 'TELEGRAM_CAPABILITY_UNSUPPORTED', message: 'unsupported'},
    });
});

test('Telegram service validates the same optional reaction contract for history and message get', async () => {
    const valid = [
        undefined,
        [{type: 'emoji', emoji: '👍', count: 7}],
        [{type: 'customEmoji', customEmojiId: '9223372036854775807', count: 2}],
        [{type: 'paid', count: 15}],
        [{type: 'emoji', emoji: '👍', count: 7}, {type: 'emoji', emoji: '👎', count: 3}, {type: 'customEmoji', customEmojiId: '123', count: 2}, {type: 'paid', count: 15}],
    ];
    const invalid = [
        null, {}, [], [null], [{type: 'future', count: 1}],
        [{type: 'emoji', count: 1}], [{type: 'emoji', emoji: '', count: 1}],
        [{type: 'customEmoji', count: 1}], [{type: 'customEmoji', customEmojiId: 123, count: 1}],
        [{type: 'customEmoji', customEmojiId: '0', count: 1}], [{type: 'customEmoji', customEmojiId: 'bad', count: 1}],
        ...[0, -1, 1.5, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1, '7', undefined].map((count) => [{type: 'paid', count}]),
        [{type: 'paid', count: 1, emoji: '👍'}],
        [{type: 'emoji', emoji: '👍', count: 7, recent_sender_ids: ['902']}],
        [{type: 'paid', count: 1, paid_reactors: ['903']}],
        [{_: 'messageReaction', type: {_: 'reactionTypeEmoji', emoji: '👍'}, total_count: 7}],
    ];
    for (const [reactions, accepted] of [...valid.map((value) => [value, true]), ...invalid.map((value) => [value, false])]) {
        const message = {chatId: '7', messageId: '3', date: 1700000000, contentType: 'text',
            ...(reactions === undefined ? {} : {reactions})};
        const telegram = TelegramService({adapter: adapter({
            async getChatHistory() { return {chatId: '7', messages: [message]}; },
            async getMessage() { return message; },
        })});
        for (const operation of ['telegram.chat.history', 'telegram.message.get']) {
            const result = await telegram.executeLegacy(operation, {chatId: '7', messageId: '3', limit: 1});
            assert.equal(result.status, accepted ? 'success' : 'failed', JSON.stringify({operation, reactions}));
            if (accepted) assert.deepEqual(operation === 'telegram.chat.history' ? result.result.messages[0] : result.result, message);
            else assert.equal(result.error.code, 'ADAPTER_INVALID_RESULT');
        }
    }
});

test('reaction batches validate coverage, per-message failure shape, totals and privacy', async () => {
    const request = {chatId: '7', messageIds: ['20', '19'], includeBreakdown: true};
    const good = {chatId: '7', paidReactionsIncluded: false, results: [
        {messageId: '20', status: 'success', totalCount: 2, reactions: [{type: 'emoji', emoji: '💯', count: 2}]},
        {messageId: '19', status: 'failed', error: {code: 'TELEGRAM_GET_MESSAGE_REACTIONS_FAILED', message: 'Unavailable'}},
    ]};
    const cases = [
        {result: good, accepted: true},
        {result: {...good, chatId: '8'}, accepted: false},
        {result: {...good, paidReactionsIncluded: true}, accepted: false},
        {result: {...good, results: good.results.slice(0, 1)}, accepted: false},
        {result: {...good, results: [...good.results].reverse()}, accepted: false},
        ...[
            {messageId: '20', status: 'success', totalCount: 3, reactions: [{type: 'emoji', emoji: '💯', count: 2}]},
            {messageId: '20', status: 'success', totalCount: 2},
            {messageId: '20', status: 'success', totalCount: 2, reactions: [{type: 'paid', count: 2}]},
            {messageId: '20', status: 'success', totalCount: 2, reactions: [{type: 'emoji', emoji: '💯', count: 2, sender_id: 'private'}]},
            {messageId: '20', status: 'success', totalCount: 2, reactions: [{type: 'emoji', emoji: '💯', count: 1}, {type: 'emoji', emoji: '💯', count: 1}]},
            {messageId: '20', status: 'failed', totalCount: 0, error: {code: 'FAILED', message: 'Unknown'}},
        ].map(item => ({result: {...good, results: [item, good.results[1]]}, accepted: false})),
    ];
    for (const scenario of cases) {
        const telegram = TelegramService({adapter: adapter({async getMessageReactions() { return scenario.result; }})});
        const result = await telegram.executeLegacy('telegram.message.reactions', request);
        assert.equal(result.status, scenario.accepted ? 'success' : 'failed');
        if (scenario.accepted) assert.deepEqual(result.result, good);
        else assert.equal(result.error.code, 'ADAPTER_INVALID_RESULT');
    }
    const totalOnly = {chatId: '7', paidReactionsIncluded: false, results: [{messageId: '20', status: 'success', totalCount: 7}]};
    const telegram = TelegramService({adapter: adapter({async getMessageReactions() { return totalOnly; }})});
    assert.equal((await telegram.executeLegacy('telegram.message.reactions', {...request, messageIds: ['20'], includeBreakdown: false})).status, 'success');
    assert.equal((await telegram.executeLegacy('telegram.message.reactions', {...request, messageIds: ['20'], includeBreakdown: true})).status, 'failed');
});
