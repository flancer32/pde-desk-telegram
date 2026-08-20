import assert from 'node:assert/strict';
import {test} from 'node:test';
import IdentityRouter from '../../src/Service/IdentityRouter.mjs';
import TelegramService from '../../src/Service/Telegram.mjs';
import ToolService from '../../src/Service/Tool.mjs';

const USER_IDENTITY = 'test-fixture-user-identity';
const BOT_IDENTITY = 'test-fixture-bot-identity';

function makeTool() {
    const calls = [];
    const user = {
        async getMe() { calls.push(['user', 'getMe']); return {userId: '10', firstName: 'User'}; },
        async sendMessage(input) { calls.push(['user', 'sendMessage', input]); return {status: 'success', result: {chatId: input.chatId, messageId: '11', senderUserId: '10', text: input.text}}; },
    };
    const bot = {
        async getMe() { calls.push(['bot', 'getMe']); return {userId: '20', firstName: 'Bot', isBot: true}; },
        async sendMessage(input) { calls.push(['bot', 'sendMessage', input]); return {status: 'success', result: {chatId: input.chatId, messageId: '21', senderUserId: '20', text: input.text}}; },
    };
    const router = IdentityRouter();
    router.bind(USER_IDENTITY, {kind: 'user', adapter: user});
    router.bind(BOT_IDENTITY, {kind: 'bot', adapter: bot});
    const telegram = TelegramService({router, adapter: user});
    return {tool: ToolService({telegram}), calls};
}

test('shared operation IDs route through the explicitly selected user or bot identity', async () => {
    const {tool, calls} = makeTool();
    const getMe = tool.operations().find((item) => item.operationId === 'telegram.account.getMe');
    assert.equal(typeof getMe.handler, 'function');
    assert.equal(getMe.inputSchema.type, 'object');
    assert.equal(getMe.outputSchema.type, 'object');
    const user = /** @type {Alarisa_Dcr_Tool_Telegram_ToolOutcome} */ (await getMe.handler({}, {externalIdentity: USER_IDENTITY, context: {source: 'unit'}}));
    const bot = await tool.invoke('telegram.account.getMe', {}, {externalIdentity: BOT_IDENTITY});
    assert.equal(user.result.userId, '10');
    assert.equal(bot.result.userId, '20');
    assert.deepEqual(calls, [['user', 'getMe'], ['bot', 'getMe']]);
});

test('invocation identity is separate from operation input and no identity fallback occurs', async () => {
    const {tool, calls} = makeTool();
    const result = await tool.execute('telegram.message.send', {chatId: 7, text: 'bot only'}, {externalIdentity: BOT_IDENTITY});
    assert.equal(result.result.senderUserId, '20');
    assert.deepEqual(calls[0], ['bot', 'sendMessage', {chatId: '7', text: 'bot only'}]);

    const unknown = await tool.invoke('telegram.account.getMe', {}, {externalIdentity: 'unknown-fixture-identity'});
    assert.equal(unknown.status, 'unavailable');
    assert.equal(unknown.error.code, 'TELEGRAM_EXTERNAL_IDENTITY_NOT_CONFIGURED');
    assert.equal(calls.length, 1);

    const missing = await tool.invoke('telegram.account.getMe', {}, {});
    assert.equal(missing.status, 'unavailable');
    assert.equal(missing.error.code, 'TELEGRAM_EXTERNAL_IDENTITY_REQUIRED');
    assert.equal(calls.length, 1);
});

test('identity without operation capability returns a capability failure', async () => {
    const router = IdentityRouter();
    router.bind('get-me-only-fixture', {kind: 'user', adapter: {async getMe() { return {userId: '30'}; }}});
    const telegram = TelegramService({router, adapter: /** @type {Alarisa_Dcr_Tool_Telegram_Adapter_Any} */ (/** @type {unknown} */ ({async getMe() { return {userId: '99'}; }}))});
    const tool = ToolService({telegram});
    const result = await tool.invoke('telegram.message.send', {chatId: '7', text: 'unsupported'}, {externalIdentity: 'get-me-only-fixture'});
    assert.equal(result.status, 'unavailable');
    assert.equal(result.error.code, 'TELEGRAM_CAPABILITY_UNSUPPORTED');
});
