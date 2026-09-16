import assert from 'node:assert/strict';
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
            'telegram.chat.get', 'telegram.chat.search', 'telegram.chat.history', 'telegram.message.get',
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
