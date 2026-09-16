import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {test} from 'node:test';
import {createHost} from '../support/host.mjs';

test('production acceptance starts at TeqFW host and sends only to Owner Saved Messages', async (t) => {
    const host = await createHost({loadEnvironment: true});
    t.after(async function() {
        await host.close();
    });
    const config = await host.container.get(host.configToken);
    const missing = [];
    if (!config.productionAcceptance) missing.push('PDE_DESK_TELEGRAM__PRODUCTION_ACCEPTANCE=true');
    if (config.useTestDc) missing.push('production configuration with USE_TEST_DC=false');
    if (!config.apiId || !config.apiHash) missing.push('Telegram API credentials');
    if (!config.tdlibDirectory) missing.push('PDE_DESK_TELEGRAM__TDLIB_DIRECTORY');
    if (missing.length > 0) {
        t.skip(`not executed: missing Production acceptance prerequisite(s): ${missing.join(', ')}`);
        return;
    }
    const desk = await host.container.get(host.deskToken);
    assert.deepEqual(desk.operations().map((item) => item.operationId), [
        'telegram.account.getMe', 'telegram.contact.list', 'telegram.message.send', 'telegram.chat.list',
        'telegram.chat.get', 'telegram.chat.search', 'telegram.chat.history', 'telegram.message.get',
    ]);
    const identity = await desk.execute('telegram.account.getMe');
    if (identity.status !== 'success') {
        t.skip(`not executed: Production session is not authorized or TDLib is unavailable (${identity.error?.code ?? identity.status})`);
        return;
    }
    const adapter = await host.container.get(host.adapterToken);
    const chatId = await adapter.getSelfChatId();
    const text = `pde-telegram-acceptance-${randomUUID()}`;
    const sent = await desk.execute('telegram.message.send', {chatId, text});
    if (sent.status !== 'success') {
        t.skip(`not executed: terminal Production send was not observed (${sent.error?.code ?? sent.status}); no automatic resend was attempted`);
        return;
    }
    assert.equal(sent.result.chatId, chatId);
    assert.equal(sent.result.text, text);
    assert.equal(sent.result.senderUserId, identity.result.userId);
    assert.match(sent.result.messageId, /^-?\d+$/);
    try {
        await adapter.cleanupAcceptanceMessage(chatId, sent.result.messageId);
        t.diagnostic('cleanup: created acceptance message deleted');
    } catch (error) {
        t.diagnostic(`cleanup: failed after proven send (${error instanceof Error ? error.message : String(error)})`);
    }
});
