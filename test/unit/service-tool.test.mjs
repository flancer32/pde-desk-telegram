import assert from 'node:assert/strict';
import {test} from 'node:test';
import TelegramService from '../../src/Service/Telegram.mjs';
import ToolService from '../../src/Service/Tool.mjs';

function makeService(adapter) {
    return TelegramService({adapter});
}

function makeTool(telegram) {
    return ToolService({telegram});
}

test('Tool declares and dispatches the two implemented operations', async () => {
    let received;
    const telegram = {
        getMe: async function() {
            return {status: 'success', result: {userId: '42', firstName: 'Ada'}};
        },
        send: async function(input) {
            received = input;
            return {status: 'success', result: {chatId: input.chatId, messageId: '9', senderUserId: '42', text: input.text}};
        },
    };
    const tool = makeTool(telegram);
    assert.deepEqual(tool.operations().map((item) => item.operationId), ['telegram.account.getMe', 'telegram.message.send']);
    assert.equal((await tool.execute('telegram.account.getMe')).status, 'success');
    const result = await tool.execute('telegram.message.send', {chatId: 123, text: 'hello'});
    assert.equal(result.status, 'success');
    assert.deepEqual(received, {chatId: '123', text: 'hello'});
});

test('Tool rejects unknown operations and invalid inputs deterministically', async () => {
    const tool = makeTool({getMe: async function() { return {status: 'unavailable'}; }, send: async function() { return {status: 'success'}; }});
    await assert.rejects(tool.execute('telegram.unknown'), {code: 'UNKNOWN_OPERATION'});
    await assert.rejects(tool.execute('telegram.message.send', {chatId: 'not-an-id', text: 'x'}), {code: 'INVALID_INPUT'});
    await assert.rejects(tool.execute('telegram.message.send', {chatId: '1', text: '   '}), {code: 'INVALID_INPUT'});
    await assert.rejects(tool.execute('telegram.message.send', {chatId: '1', text: 'x', extra: true}), {code: 'INVALID_INPUT'});
});

test('Telegram service normalizes identity and unavailable state', async () => {
    const ready = makeService({getMe: async function() { return {userId: '42', username: 'ada'}; }});
    assert.deepEqual(await ready.getMe(), {status: 'success', result: {userId: '42', username: 'ada'}});
    const unavailable = makeService({getMe: async function() { throw Object.assign(new Error('not ready'), {code: 'TELEGRAM_NOT_READY'}); }});
    assert.deepEqual(await unavailable.getMe(), {status: 'unavailable', error: {code: 'TELEGRAM_NOT_READY', message: 'not ready'}});
});

test('Malformed adapter success cannot become a public success', async () => {
    const telegram = makeService({sendMessage: async function() { return {status: 'success', result: {chatId: '1'}}; }});
    const result = await telegram.send({chatId: '1', text: 'hello'});
    assert.equal(result.status, 'failed');
    assert.equal(result.error.code, 'ADAPTER_INVALID_RESULT');
});
