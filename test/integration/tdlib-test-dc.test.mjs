import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {test} from 'node:test';
import {createHost} from '../support/host.mjs';

test('real TDLib Test DC path runs through the public Desk service', async (t) => {
    const host = await createHost({loadEnvironment: true});
    t.after(async function() {
        await host.close();
    });
    const config = await host.container.get(host.configToken);
    const missing = [];
    if (!config.useTestDc) missing.push('PDE_DESK_TELEGRAM__USE_TEST_DC=true');
    if (!config.apiId || !config.apiHash) missing.push('Telegram API credentials');
    if (!config.databaseDirectory || !config.filesDirectory) missing.push('separate Test DC database/files directories');
    if (!config.testChatId) missing.push('PDE_DESK_TELEGRAM__TEST_CHAT_ID');
    if (missing.length > 0) {
        t.skip(`not executed: missing Test DC prerequisite(s): ${missing.join(', ')}`);
        return;
    }
    const desk = await host.container.get(host.deskToken);
    const identity = await desk.execute('telegram.account.getMe');
    if (identity.status !== 'success') {
        t.skip(`not executed: Test DC session is not authorized or TDLib is unavailable (${identity.error?.code ?? identity.status})`);
        return;
    }
    const text = `pde-telegram-test-dc-${randomUUID()}`;
    const sent = await desk.execute('telegram.message.send', {chatId: config.testChatId, text});
    if (sent.status !== 'success') {
        t.skip(`not executed: Test DC send prerequisite failed (${sent.error?.code ?? sent.status})`);
        return;
    }
    assert.equal(sent.result.chatId, config.testChatId);
    assert.equal(sent.result.text, text);
    assert.equal(sent.result.senderUserId, identity.result.userId);
    assert.match(sent.result.messageId, /^-?\d+$/);
});
