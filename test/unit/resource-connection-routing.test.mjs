import assert from 'node:assert/strict';
import {test} from 'node:test';
import ResourceConnectionRouter from '../../src/Service/ResourceConnectionRouter.mjs';
import TelegramService from '../../src/Service/Telegram.mjs';
import DeskService from '../../src/Service/Desk.mjs';

const USER_RESOURCE_CONNECTION = 'test-fixture-user-resource-connection';
const BOT_RESOURCE_CONNECTION = 'test-fixture-bot-resource-connection';

function makeDesk() {
    const calls = [];
    const user = {
        async getMe() { calls.push(['user', 'getMe']); return {userId: '10', firstName: 'User'}; },
        async sendMessage(input) { calls.push(['user', 'sendMessage', input]); return {status: 'success', result: {chatId: input.chatId, messageId: '11', senderUserId: '10', text: input.text}}; },
    };
    const bot = {
        async getMe() { calls.push(['bot', 'getMe']); return {userId: '20', firstName: 'Bot', isBot: true}; },
        async sendMessage(input) { calls.push(['bot', 'sendMessage', input]); return {status: 'success', result: {chatId: input.chatId, messageId: '21', senderUserId: '20', text: input.text}}; },
    };
    const router = ResourceConnectionRouter();
    router.bind(USER_RESOURCE_CONNECTION, {kind: 'user', adapter: user});
    router.bind(BOT_RESOURCE_CONNECTION, {kind: 'bot', adapter: bot});
    const telegram = TelegramService({router, adapter: user});
    return {desk: DeskService({telegram}), calls};
}

test('shared operation IDs route through the explicitly selected user or bot Resource Connection', async () => {
    const {desk, calls} = makeDesk();
    const getMe = desk.operations().find((item) => item.operationId === 'telegram.account.getMe');
    assert.equal(typeof getMe.handler, 'function');
    assert.equal(getMe.inputSchema.type, 'object');
    assert.equal(getMe.outputSchema.type, 'object');
    const user = /** @type {Pde_Desk_Telegram_DeskOutcome} */ (await getMe.handler({}, {resourceConnection: USER_RESOURCE_CONNECTION, context: {source: 'unit'}}));
    const bot = await desk.invoke('telegram.account.getMe', {}, {resourceConnection: BOT_RESOURCE_CONNECTION});
    assert.equal(user.result.userId, '10');
    assert.equal(bot.result.userId, '20');
    assert.deepEqual(calls, [['user', 'getMe'], ['bot', 'getMe']]);
});

test('Resource Connection is separate from operation input and no fallback occurs', async () => {
    const {desk, calls} = makeDesk();
    const result = await desk.execute('telegram.message.send', {chatId: 7, text: 'bot only'}, {resourceConnection: BOT_RESOURCE_CONNECTION});
    assert.equal(result.result.senderUserId, '20');
    assert.deepEqual(calls[0], ['bot', 'sendMessage', {chatId: '7', text: 'bot only'}]);

    const unknown = await desk.invoke('telegram.account.getMe', {}, {resourceConnection: 'unknown-fixture-resource-connection'});
    assert.equal(unknown.status, 'unavailable');
    assert.equal(unknown.error.code, 'TELEGRAM_RESOURCE_CONNECTION_NOT_CONFIGURED');
    assert.equal(calls.length, 1);

    const missing = await desk.invoke('telegram.account.getMe', {}, {});
    assert.equal(missing.status, 'unavailable');
    assert.equal(missing.error.code, 'TELEGRAM_RESOURCE_CONNECTION_REQUIRED');
    assert.equal(calls.length, 1);
});

test('Resource Connection without operation capability returns a capability failure', async () => {
    const router = ResourceConnectionRouter();
    router.bind('get-me-only-fixture-resource-connection', {kind: 'user', adapter: {async getMe() { return {userId: '30'}; }}});
    const telegram = TelegramService({router, adapter: /** @type {Pde_Desk_Telegram_Adapter_Any} */ (/** @type {unknown} */ ({async getMe() { return {userId: '99'}; }}))});
    const desk = DeskService({telegram});
    const result = await desk.invoke('telegram.message.send', {chatId: '7', text: 'unsupported'}, {resourceConnection: 'get-me-only-fixture-resource-connection'});
    assert.equal(result.status, 'unavailable');
    assert.equal(result.error.code, 'TELEGRAM_CAPABILITY_UNSUPPORTED');
});
