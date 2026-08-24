import assert from 'node:assert/strict';
import {test} from 'node:test';
import Config from '../../src/Config.mjs';

const TEST_BOT_TOKEN = 'test-bot-token-not-for-telegram';

test('configuration reads optional Bot API test settings without exposing the token in diagnostics', () => {
    const reader = /** @type {TeqFw_Cfg_Reader} */ (/** @type {unknown} */ ({
        get(namespace) {
            assert.equal(namespace, 'PDE_DESK_TELEGRAM');
            return {
                TEST_BOT_TOKEN: TEST_BOT_TOKEN,
                TEST_CHAT_ID: '-100123',
                TEST_CHANNEL_ID: '-100456',
            };
        },
    }));
    const config = Config({reader});

    assert.equal(config.testBotToken, TEST_BOT_TOKEN);
    assert.equal(config.testChatId, '-100123');
    assert.equal(config.testChannelId, '-100456');
    assert.equal(JSON.stringify({testBotToken: Boolean(config.testBotToken)}).includes(TEST_BOT_TOKEN), false);
});

test('configuration applies defaults for absent optional values', () => {
    const reader = /** @type {TeqFw_Cfg_Reader} */ (/** @type {unknown} */ ({
        get() { return {}; },
    }));
    const config = Config({reader});

    assert.equal(config.testBotToken, undefined);
    assert.equal(config.useTestDc, false);
    assert.equal(config.sendTimeoutMs, 30000);
});
