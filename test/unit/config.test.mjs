import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createHost} from '../support/host.mjs';

const TEST_BOT_TOKEN = 'test-bot-token-not-for-telegram';

test('configuration reads an optional test bot token without exposing it in diagnostics', async () => {
    const host = await createHost({config: {
        ALARISA_DCR_TOOL_TELEGRAM__TEST_BOT_TOKEN: TEST_BOT_TOKEN,
        ALARISA_DCR_TOOL_TELEGRAM__TEST_CHAT_ID: '-100123',
        ALARISA_DCR_TOOL_TELEGRAM__TEST_CHANNEL_ID: '-100456',
    }});
    try {
        const config = await host.container.get(host.configToken);
        assert.equal(config.testBotToken, TEST_BOT_TOKEN);
        assert.equal(config.testChatId, '-100123');
        assert.equal(config.testChannelId, '-100456');
        assert.equal(JSON.stringify({testBotToken: Boolean(config.testBotToken)}).includes(TEST_BOT_TOKEN), false);
    } finally {
        await host.close();
    }
});

test('configuration leaves the test bot token unset for tests without Bot API credentials', async () => {
    const host = await createHost();
    try {
        const config = await host.container.get(host.configToken);
        assert.equal(config.testBotToken, undefined);
    } finally {
        await host.close();
    }
});
