import assert from 'node:assert/strict';
import {test} from 'node:test';
import BotApiAdapter from '../../src/Adapter/BotApi.mjs';
import {createHost} from '../support/host.mjs';

const ROUTER_TOKEN = 'Pde_Desk_Telegram_Service_ResourceConnectionRouter$';
const TEST_RESOURCE_CONNECTION = 'acceptance-bot-fixture-resource-connection';

test('Bot API acceptance gets the bot identity and sends exactly one test message', async (t) => {
    const host = await createHost({loadEnvironment: true});
    t.after(async function() {
        await host.close();
    });
    const config = await host.container.get(host.configToken);
    const missing = [];
    if (!config.testBotToken) missing.push('PDE_DESK_TELEGRAM__TEST_BOT_TOKEN');
    if (!config.testChatId) missing.push('PDE_DESK_TELEGRAM__TEST_CHAT_ID');
    if (missing.length > 0) {
        t.skip(`not executed: missing Bot API acceptance prerequisite(s): ${missing.join(', ')}`);
        return;
    }

    const adapter = BotApiAdapter({token: config.testBotToken});
    const botIdentity = await adapter.getMe();
    assert.equal(botIdentity.isBot, true);
    assert.match(botIdentity.userId, /^\d+$/);

    const router = await host.container.get(ROUTER_TOKEN);
    router.bind(TEST_RESOURCE_CONNECTION, {kind: 'bot', adapter});
    const desk = await host.container.get(host.deskToken);
    const text = `Personal Digital Embassy PDE Telegram Desk bot acceptance test ${new Date().toISOString()}`;
    const sent = await desk.execute('telegram.message.send', {chatId: config.testChatId, text}, {resourceConnection: TEST_RESOURCE_CONNECTION});
    assert.equal(sent.status, 'success');
    assert.equal(sent.result.chatId, config.testChatId);
    assert.match(sent.result.messageId, /^-?\d+$/);
    assert.equal(sent.result.senderUserId, botIdentity.userId);
    assert.equal(sent.result.text, text);
});

test('Bot API acceptance sends exactly one test message to the configured channel', async (t) => {
    const host = await createHost({loadEnvironment: true});
    t.after(async function() {
        await host.close();
    });
    const config = await host.container.get(host.configToken);
    const missing = [];
    if (!config.testBotToken) missing.push('PDE_DESK_TELEGRAM__TEST_BOT_TOKEN');
    if (!config.testChannelId) missing.push('PDE_DESK_TELEGRAM__TEST_CHANNEL_ID');
    if (missing.length > 0) {
        t.skip(`not executed: missing Bot API channel acceptance prerequisite(s): ${missing.join(', ')}`);
        return;
    }
    const adapter = BotApiAdapter({token: config.testBotToken});
    await adapter.getMe();
    const router = await host.container.get(ROUTER_TOKEN);
    const resourceConnection = `${TEST_RESOURCE_CONNECTION}-channel`;
    router.bind(resourceConnection, {kind: 'bot', adapter});
    const desk = await host.container.get(host.deskToken);
    const text = `Personal Digital Embassy PDE Telegram Desk bot channel acceptance test ${new Date().toISOString()}`;
    const sent = await desk.execute('telegram.message.send', {chatId: config.testChannelId, text}, {resourceConnection});
    assert.equal(sent.status, 'success');
    assert.equal(sent.result.chatId, config.testChannelId);
    assert.match(sent.result.messageId, /^-?\d+$/);
    assert.equal(sent.result.senderUserId, config.testChannelId);
    assert.equal(sent.result.text, text);
});
