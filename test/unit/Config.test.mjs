import assert from 'node:assert/strict';
import {randomBytes} from 'node:crypto';
import {test} from 'node:test';
import path from 'node:path';
import Config from '../../src/Config.mjs';

const TEST_BOT_TOKEN = randomBytes(18).toString('base64url');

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

test('configuration resolves the canonical TDLib root from the application root', () => {
    const reader = /** @type {TeqFw_Cfg_Reader} */ (/** @type {unknown} */ ({
        get() { return {TDLIB_DIRECTORY: './state', USE_TEST_DC: 'true'}; },
    }));
    const config = Config({reader, path, cliConfig: /** @type {TeqFw_Cli_Config} */ (/** @type {unknown} */ ({applicationRoot: '/app', cwd: '/', argv: [], dotenvPath: undefined, dotenvExplicit: false}))});
    assert.equal(config.tdlibDirectory, '/app/state');
    assert.equal(config.tdlibProfile, 'test-dc');
    assert.equal(config.tdlibDatabaseDirectory, '/app/state/test-dc/database');
    assert.equal(config.tdlibFilesDirectory, '/app/state/test-dc/files');
});

test('configuration preserves an absolute canonical TDLib root and selects production', () => {
    const reader = /** @type {TeqFw_Cfg_Reader} */ (/** @type {unknown} */ ({get() { return {TDLIB_DIRECTORY: '/var/lib/telegram'}; }}));
    const config = Config({reader, path, cliConfig: /** @type {TeqFw_Cli_Config} */ (/** @type {unknown} */ ({applicationRoot: '/app', cwd: '/', argv: [], dotenvPath: undefined, dotenvExplicit: false}))});
    assert.equal(config.tdlibDirectory, '/var/lib/telegram');
    assert.equal(config.tdlibProfile, 'production');
    assert.equal(config.tdlibDatabaseDirectory, '/var/lib/telegram/production/database');
    assert.equal(config.tdlibFilesDirectory, '/var/lib/telegram/production/files');
});
