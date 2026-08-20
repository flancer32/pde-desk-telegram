import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createHost} from '../support/host.mjs';

const ADAPTER_TOKEN = 'Alarisa_Dcr_Tool_Telegram_Adapter_Tdlib$';
const ROUTER_TOKEN = 'Alarisa_Dcr_Tool_Telegram_Service_IdentityRouter$';

function fakeAdapter() {
    const state = {closeCalls: 0};
    return Object.freeze({
        state,
        async getMe() {
            return {userId: '42', firstName: 'Ada'};
        },
        async sendMessage(input) {
            return {status: 'success', result: {chatId: input.chatId, messageId: '7', senderUserId: '42', text: input.text}};
        },
        async close() { state.closeCalls += 1; },
    });
}

test('real TeqFW namespace metadata resolves the public Tool service through DI', async () => {
    const adapter = fakeAdapter();
    const host = await createHost({mocks: {[ADAPTER_TOKEN]: adapter}});
    try {
        assert.ok(host.namespaces.some((entry) => entry.prefix === 'Alarisa_Dcr_Tool_Telegram_'));
        const config = await host.container.get(host.configToken);
        assert.equal(config.useTestDc, false);
        const tool = await host.container.get(host.toolToken);
        assert.equal(Object.isFrozen(tool), true);
        assert.deepEqual(tool.operations().map((item) => item.operationId), ['telegram.account.getMe', 'telegram.message.send']);
        for (const descriptor of tool.operations()) {
            assert.equal(typeof descriptor.operationId, 'string');
            assert.equal(typeof descriptor.inputSchema, 'object');
            assert.equal(typeof descriptor.outputSchema, 'object');
            assert.equal(typeof descriptor.handler, 'function');
        }
        const identity = await tool.execute('telegram.account.getMe');
        assert.deepEqual(identity.result, {userId: '42', firstName: 'Ada'});
        const sent = await tool.execute('telegram.message.send', {chatId: '123', text: 'plugin test'});
        assert.deepEqual(sent.result, {chatId: '123', messageId: '7', senderUserId: '42', text: 'plugin test'});
        const router = await host.container.get(ROUTER_TOKEN);
        router.bind('plugin-test-fixture-identity', {kind: 'user', adapter});
        const canonical = await tool.execute('telegram.account.getMe', {}, {externalIdentity: 'plugin-test-fixture-identity'});
        assert.deepEqual(canonical.result, {userId: '42', firstName: 'Ada'});
        const bridge = await host.container.get('Alarisa_Dcr_Tool_Telegram_Bridge_Tdl$');
        assert.equal(typeof bridge.load, 'function');
        const lifecycle = await host.container.get('Alarisa_Dcr_Tool_Telegram_Lifecycle$');
        assert.equal(typeof lifecycle.onStartup, 'function');
        assert.equal(typeof lifecycle.onShutdown, 'function');
    } finally {
        await host.close();
        assert.equal(adapter.state.closeCalls, 1);
    }
});
