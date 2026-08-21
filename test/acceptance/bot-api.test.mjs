import assert from 'node:assert/strict';
import {test} from 'node:test';
import BotApiAdapter from '../../src/Adapter/BotApi.mjs';
import {createHost} from '../support/host.mjs';

const ROUTER_TOKEN = 'Alarisa_Dcr_Tool_Telegram_Service_IdentityRouter$';
const TEST_EXTERNAL_IDENTITY = 'acceptance-bot-fixture-identity';

test('Bot API acceptance gets the bot identity and sends exactly one test message', async (t) => {
    const host = await createHost({loadEnvironment: true});
    t.after(async function() {
        await host.close();
    });
    const config = await host.container.get(host.configToken);
    const missing = [];
    if (!config.testBotToken) missing.push('ALARISA_DCR_TOOL_TELEGRAM__TEST_BOT_TOKEN');
    if (!config.testChatId) missing.push('ALARISA_DCR_TOOL_TELEGRAM__TEST_CHAT_ID');
    if (missing.length > 0) {
        t.skip(`not executed: missing Bot API acceptance prerequisite(s): ${missing.join(', ')}`);
        return;
    }

    const adapter = BotApiAdapter({token: config.testBotToken});
    const botIdentity = await adapter.getMe();
    assert.equal(botIdentity.isBot, true);
    assert.match(botIdentity.userId, /^\d+$/);

    const router = await host.container.get(ROUTER_TOKEN);
    router.bind(TEST_EXTERNAL_IDENTITY, {kind: 'bot', adapter});
    const tool = await host.container.get(host.toolToken);
    const text = `Alarisa DCR Telegram Tool bot acceptance test ${new Date().toISOString()}`;
    const sent = await tool.execute('telegram.message.send', {chatId: config.testChatId, text}, {externalIdentity: TEST_EXTERNAL_IDENTITY});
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
    if (!config.testBotToken) missing.push('ALARISA_DCR_TOOL_TELEGRAM__TEST_BOT_TOKEN');
    if (!config.testChannelId) missing.push('ALARISA_DCR_TOOL_TELEGRAM__TEST_CHANNEL_ID');
    if (missing.length > 0) {
        t.skip(`not executed: missing Bot API channel acceptance prerequisite(s): ${missing.join(', ')}`);
        return;
    }
    const adapter = BotApiAdapter({token: config.testBotToken});
    await adapter.getMe();
    const router = await host.container.get(ROUTER_TOKEN);
    const identity = `${TEST_EXTERNAL_IDENTITY}-channel`;
    router.bind(identity, {kind: 'bot', adapter});
    const tool = await host.container.get(host.toolToken);
    const text = `Alarisa DCR Telegram Tool bot channel acceptance test ${new Date().toISOString()}`;
    const sent = await tool.execute('telegram.message.send', {chatId: config.testChannelId, text}, {externalIdentity: identity});
    assert.equal(sent.status, 'success');
    assert.equal(sent.result.chatId, config.testChannelId);
    assert.match(sent.result.messageId, /^-?\d+$/);
    assert.equal(sent.result.senderUserId, config.testChannelId);
    assert.equal(sent.result.text, text);
});
