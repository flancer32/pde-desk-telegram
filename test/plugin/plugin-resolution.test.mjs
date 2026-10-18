import assert from 'node:assert/strict';
import {randomBytes} from 'node:crypto';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {setTimeout as delay} from 'node:timers/promises';
import {test} from 'node:test';
import {createHost} from '../support/host.mjs';

const ADAPTER_TOKEN = 'Pde_Desk_Telegram_Adapter_Tdlib$';
const ROUTER_TOKEN = 'Pde_Desk_Telegram_Service_ResourceConnectionRouter$';

function fakeAdapter() {
    const state = {closeCalls: 0};
    return Object.freeze({
        state,
        async getMe() {
            return {userId: '42', firstName: 'Ada'};
        },
        async listChats() { return {chats: [{chatId: '42', type: 'private', title: 'Ada'}]}; },
        async getChat(input) { return {chatId: input.chatId, type: 'private', title: 'Ada'}; },
        async getMessage(input) { return {chatId: input.chatId, messageId: input.messageId, date: 1700000000, contentType: 'text', text: 'plugin message'}; },
        async searchChats() { return {chats: [{chatId: '42', type: 'private', title: 'Ada'}]}; },
        async getChatHistory(input) { return {chatId: input.chatId, messages: []}; },
        async sendMessage(input) {
            return {status: 'success', result: {chatId: input.chatId, messageId: '7', senderUserId: '42', text: input.text}};
        },
        async close() { state.closeCalls += 1; },
    });
}

test('real TeqFW namespace metadata resolves the public Desk service through DI', async () => {
    const adapter = fakeAdapter();
    const host = await createHost({mocks: {[ADAPTER_TOKEN]: adapter}});
    try {
        assert.ok(host.namespaces.some((entry) => entry.prefix === 'Pde_Desk_Telegram_'));
        const config = await host.container.get(host.configToken);
        assert.equal(config.useTestDc, false);
        const desk = await host.container.get(host.deskToken);
        assert.equal(Object.isFrozen(desk), true);
        assert.deepEqual(desk.operations().map((item) => item.operationId), [
            'telegram.account.getMe', 'telegram.contact.list', 'telegram.message.send', 'telegram.chat.list',
            'telegram.chat.get', 'telegram.chat.search', 'telegram.chat.history', 'telegram.message.get', 'telegram.message.reactions',
        ]);
        for (const descriptor of desk.operations()) {
            assert.equal(typeof descriptor.operationId, 'string');
            assert.equal(typeof descriptor.inputSchema, 'object');
            assert.equal(typeof descriptor.outputSchema, 'object');
            assert.equal(typeof descriptor.handler, 'function');
        }
        const identity = await desk.execute('telegram.account.getMe');
        assert.deepEqual(identity.result, {userId: '42', firstName: 'Ada'});
        const sent = await desk.execute('telegram.message.send', {chatId: '123', text: 'plugin test'});
        assert.deepEqual(sent.result, {chatId: '123', messageId: '7', senderUserId: '42', text: 'plugin test'});
        const listed = await desk.execute('telegram.chat.list', {limit: 2});
        assert.deepEqual(listed.result, {chats: [{chatId: '42', type: 'private', title: 'Ada'}]});
        const message = await desk.execute('telegram.message.get', {chatId: '42', messageId: '7'});
        assert.deepEqual(message.result, {chatId: '42', messageId: '7', date: 1700000000, contentType: 'text', text: 'plugin message'});
        const router = await host.container.get(ROUTER_TOKEN);
        router.bind('plugin-test-fixture-resource-connection', {kind: 'user', adapter});
        const canonical = await desk.execute('telegram.account.getMe', {}, {resourceConnection: 'plugin-test-fixture-resource-connection'});
        assert.deepEqual(canonical.result, {userId: '42', firstName: 'Ada'});
        const bridge = await host.container.get('Pde_Desk_Telegram_Bridge_Tdl$');
        assert.equal(typeof bridge.load, 'function');
        const authorizationHandler = await host.container.get('Pde_Desk_Telegram_Web_Handler_Authorization$');
        assert.equal(typeof authorizationHandler.handle, 'function');
        assert.deepEqual(authorizationHandler.getRegistrationInfo().after, ['Pde_Runtime_Web_Handler_DeskGuard']);
        const delegationHandler = await host.container.get('Pde_Desk_Telegram_Web_Handler_Delegation$');
        assert.equal(typeof delegationHandler.handle, 'function');
        assert.deepEqual(delegationHandler.getRegistrationInfo().after, ['Pde_Runtime_Web_Handler_DeskGuard']);
        const lifecycle = await host.container.get('Pde_Desk_Telegram_Lifecycle$');
        assert.equal(typeof lifecycle.onStartup, 'function');
        assert.equal(typeof lifecycle.onShutdown, 'function');
    } finally {
        await host.close();
        assert.equal(adapter.state.closeCalls, 1);
    }
});

test('raw TDLib reactions are excluded from both public message handlers through the real DI adapter and service', async () => {
    const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'pde-v1-reactions-'));
    const listeners = new Map();
    const requests = [];
    const raw = {
        _: 'message', id: '7', chat_id: '43', date: 1700000000,
        content: {_: 'messageText', text: {text: 'message text'}},
        interaction_info: {_: 'messageInteractionInfo', reactions: {
            _: 'messageReactions', are_tags: false, can_get_added_reactions: true,
            paid_reactors: [{sender_id: {_: 'messageSenderUser', user_id: '902'}}],
            reactions: [
                {_: 'messageReaction', type: {_: 'reactionTypeEmoji', emoji: '👍'}, total_count: 7, recent_sender_ids: [{_: 'messageSenderUser', user_id: '901'}]},
                {_: 'messageReaction', type: {_: 'reactionTypeCustomEmoji', custom_emoji_id: '9223372036854775807'}, total_count: 2},
                {_: 'messageReaction', type: {_: 'reactionTypePaid'}, total_count: 15},
            ],
        }},
    };
    const client = {
        on(event, listener) { listeners.set(event, listener); },
        off(event) { listeners.delete(event); },
        async invoke(request) {
            requests.push(request._);
            if (request._ === 'getMessage') return {...raw, id: request.message_id};
            if (request._ === 'getMessageAddedReactions' && request.message_id === '6') throw Object.assign(new Error('private-provider-error'), {code: 400});
            if (request._ === 'getMessageAddedReactions') return {
                _: 'addedReactions', total_count: 2, next_offset: request.limit === 1 ? 'redacted-next-page' : '',
                reactions: ['901', '902'].slice(0, request.limit).map(user_id => ({
                    _: 'addedReaction', type: {_: 'reactionTypeEmoji', emoji: '💯'}, sender_id: {_: 'messageSenderUser', user_id},
                })),
            };
            if (request._ === 'getChatHistory') {
                assert.equal(request.offset, 0);
                const next = request.from_message_id === '0' ? 7 : Number(request.from_message_id) - 1;
                return {_: 'messages', messages: next > 0 ? [{...raw, id: String(next)}] : []};
            }
            if (request._ === 'getMe') return {_: 'user', id: '42'};
            return {};
        },
        isClosed() { return false; },
        async close() {},
    };
    const diagnostics = [];
    const log = {info: (...args) => { diagnostics.push(args); }, debug: (...args) => { diagnostics.push(args); }, error: (...args) => { diagnostics.push(args); }};
    const host = await createHost({mocks: {
        'Pde_Desk_Telegram_Config$': {
            apiId: 1, apiHash: randomBytes(16).toString('hex'), useTestDc: true, tdlibProfile: 'test-dc',
            tdlibDatabaseDirectory: path.join(directory, 'database'), tdlibFilesDirectory: path.join(directory, 'files'), sendTimeoutMs: 30,
        },
        'Pde_Desk_Telegram_Bridge_Tdl$': {async load() { return {createClient: () => client}; }},
        'TeqFw_Log_Provider$': {forSource: () => log},
    }});
    try {
        const adapter = await host.container.get(ADAPTER_TOKEN);
        await adapter.initialize();
        listeners.get('update')({_: 'updateAuthorizationState', authorization_state: {_: 'authorizationStateReady'}});
        await delay(0);
        const router = await host.container.get(ROUTER_TOKEN);
        router.bind('telegram:primary', {kind: 'user', adapter});
        const desk = await host.container.get(host.deskToken);
        const page = await desk.invoke('telegram.chat.history', {chatId: '43', limit: 1});
        const fetched = await desk.invoke('telegram.message.get', {chatId: '43', messageId: '7'});
        const expected = {
            chatId: '43', messageId: '7', date: 1700000000, contentType: 'text', text: 'message text',
        };
        assert.equal(page.status, 'success');
        assert.equal(fetched.status, 'success');
        assert.deepEqual(page.result.messages, [expected]);
        assert.deepEqual(fetched.result, expected);
        assert.deepEqual(requests.filter((type) => type !== 'getMe'), ['getChatHistory', 'getMessage']);
        const filled = await desk.invoke('telegram.chat.history', {chatId: '43', limit: 5});
        assert.equal(filled.status, 'success');
        assert.deepEqual(filled.result.messages, ['7', '6', '5', '4', '3'].map(messageId => ({...expected, messageId})));
        assert.equal(filled.result.nextBeforeMessageId, '3');
        assert.equal(requests.filter(type => type === 'getChatHistory').length, 6);
        const totals = await desk.invoke('telegram.message.reactions', {chatId: '43', messageIds: ['7', '6']});
        assert.deepEqual(totals.result, {chatId: '43', paidReactionsIncluded: false, results: [
            {messageId: '7', status: 'success', totalCount: 2},
            {messageId: '6', status: 'failed', totalCount: -1, error: {code: 'TELEGRAM_GET_MESSAGE_REACTIONS_FAILED', message: 'Reaction counts are unavailable for this message.'}},
        ]});
        const breakdown = await desk.invoke('telegram.message.reactions', {chatId: '43', messageIds: ['7'], includeBreakdown: true});
        assert.deepEqual(breakdown.result, {chatId: '43', paidReactionsIncluded: false, results: [
            {messageId: '7', status: 'success', totalCount: 2, reactions: [{type: 'emoji', emoji: '💯', count: 2}]},
        ]});
        assert.equal(requests.filter(type => type === 'getMessageAddedReactions').length, 3);
        assert.equal(JSON.stringify(diagnostics).includes('redacted-next-page'), false);
        for (const field of ['recent_sender_ids', 'used_sender_id', 'paid_reactors']) {
            assert.equal(JSON.stringify(diagnostics).includes(field), false);
        }
    } finally {
        try {
            await host.close();
        } finally {
            await fs.rm(directory, {recursive: true, force: true});
        }
    }
});

test('public send handlers propagate disableLinkPreview through the service and selected user or bot adapter', async () => {
    for (const kind of ['user', 'bot']) {
        const received = [];
        const adapter = {...fakeAdapter(), async sendMessage(input) {
            received.push(input);
            return {status: 'success', result: {chatId: input.chatId, messageId: '7', senderUserId: '42', text: input.text}};
        }};
        const host = await createHost({mocks: {[ADAPTER_TOKEN]: adapter}});
        try {
            const router = await host.container.get(ROUTER_TOKEN);
            router.bind('telegram:primary', {kind, adapter});
            const desk = await host.container.get(host.deskToken);
            // Runtime/MCP discovery consumes this published contribution schema.
            const operation = desk.contribution().operations.find(item => item.operationId === 'telegram.message.send');
            const schema = JSON.parse(JSON.stringify(operation.inputSchema));
            assert.equal(schema.properties.disableLinkPreview.type, 'boolean');
            assert.equal(schema.required.includes('disableLinkPreview'), false);
            const base = {chatId: '-1002446873068', text: 'https://example.com'};
            for (const flag of [{}, {disableLinkPreview: false}, {disableLinkPreview: true}]) {
                for (const format of [{}, {parseMode: 'HTML'}, {entities: [{type: 'bold', offset: 0, length: base.text.length}]}]) {
                    const input = {...base, ...flag, ...format};
                    assert.equal((await operation.handler(input)).status, 'success');
                    assert.deepEqual(received.at(-1), input);
                }
            }
            await assert.rejects(operation.handler({...base, disableLinkPreview: 'true'}), {code: 'INVALID_INPUT'});
            assert.equal(received.length, 9);
        } finally { await host.close(); }
    }
});
