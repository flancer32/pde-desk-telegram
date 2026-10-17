import assert from 'node:assert/strict';
import {test} from 'node:test';
import ResourceConnectionRouter from '../../../src/Service/ResourceConnectionRouter.mjs';

const USER_RESOURCE_CONNECTION = 'test-fixture-user-resource-connection';
const BOT_RESOURCE_CONNECTION = 'test-fixture-bot-resource-connection';

function createAdapter(identity) {
    const user = {
        async getMe() { return {userId: identity}; },
        async getContacts() { return {totalCount: 0, contacts: []}; },
        async listChats() { return {chats: []}; },
        async getChat(input) { return {chatId: input.chatId, type: 'private', title: 'Test'}; },
        async getMessage(input) { return {chatId: input.chatId, messageId: input.messageId, date: 1700000000, contentType: 'text', text: 'Test'}; },
        async getMessageReactions(input) { return Object.freeze({chatId: input.chatId, paidReactionsIncluded: false, results: []}); },
        async searchChats() { return {chats: []}; },
        async getChatHistory(input) { return {chatId: input.chatId, messages: []}; },
        async sendMessage(input) { return {status: 'success', result: {chatId: input.chatId, messageId: '11', senderUserId: identity, text: input.text}}; },
    };
    return user;
}

test('Resource Connection router resolves the selected adapter for a supported operation', () => {
    const router = ResourceConnectionRouter();
    const user = createAdapter('10');
    const bot = createAdapter('20');
    router.bind(USER_RESOURCE_CONNECTION, {kind: 'user', adapter: user});
    router.bind(BOT_RESOURCE_CONNECTION, {kind: 'bot', adapter: bot});

    assert.equal(router.resolve(USER_RESOURCE_CONNECTION, 'telegram.account.getMe'), user);
    assert.equal(router.resolve(USER_RESOURCE_CONNECTION, 'telegram.contact.list'), user);
    assert.equal(router.resolve(USER_RESOURCE_CONNECTION, 'telegram.chat.list'), user);
    assert.equal(router.resolve(USER_RESOURCE_CONNECTION, 'telegram.chat.get'), user);
    assert.equal(router.resolve(USER_RESOURCE_CONNECTION, 'telegram.chat.search'), user);
    assert.equal(router.resolve(USER_RESOURCE_CONNECTION, 'telegram.chat.history'), user);
    assert.equal(router.resolve(USER_RESOURCE_CONNECTION, 'telegram.message.get'), user);
    assert.equal(router.resolve(USER_RESOURCE_CONNECTION, 'telegram.message.reactions'), user);
    assert.equal(router.resolve(BOT_RESOURCE_CONNECTION, 'telegram.message.send'), bot);
});

test('Resource Connection router rejects missing, duplicate, and unsupported bindings', () => {
    const router = ResourceConnectionRouter();
    const adapter = createAdapter('10');
    assert.throws(() => router.bind('', {kind: 'user', adapter}), {code: 'TELEGRAM_RESOURCE_CONNECTION_INVALID'});
    assert.throws(() => router.bind('invalid', /** @type {Pde_Desk_Telegram_Resource_Connection_Router_Binding} */ (/** @type {unknown} */ ({kind: 'user'}))), {code: 'TELEGRAM_RESOURCE_CONNECTION_BINDING_INVALID'});
    router.bind(USER_RESOURCE_CONNECTION, {kind: 'user', adapter});
    router.bind(BOT_RESOURCE_CONNECTION, {kind: 'bot', adapter});
    assert.throws(() => router.bind(USER_RESOURCE_CONNECTION, {kind: 'user', adapter}), {code: 'TELEGRAM_RESOURCE_CONNECTION_ALREADY_BOUND'});
    assert.throws(() => router.resolve(undefined, 'telegram.account.getMe'), {code: 'TELEGRAM_RESOURCE_CONNECTION_NOT_CONFIGURED'});
    assert.throws(() => router.resolve('unknown-fixture-resource-connection', 'telegram.account.getMe'), {code: 'TELEGRAM_RESOURCE_CONNECTION_NOT_CONFIGURED'});
    assert.throws(() => router.resolve(USER_RESOURCE_CONNECTION, 'telegram.unknown'), {code: 'TELEGRAM_CAPABILITY_UNSUPPORTED'});
    assert.throws(() => router.resolve(BOT_RESOURCE_CONNECTION, 'telegram.contact.list'), {code: 'TELEGRAM_CAPABILITY_UNSUPPORTED'});
    assert.throws(() => router.resolve(BOT_RESOURCE_CONNECTION, 'telegram.chat.history'), {code: 'TELEGRAM_CAPABILITY_UNSUPPORTED'});
    assert.throws(() => router.resolve(BOT_RESOURCE_CONNECTION, 'telegram.message.get'), {code: 'TELEGRAM_CAPABILITY_UNSUPPORTED'});
    assert.throws(() => router.resolve(BOT_RESOURCE_CONNECTION, 'telegram.message.reactions'), {code: 'TELEGRAM_CAPABILITY_UNSUPPORTED'});
});

test('Resource Connection router selects the default Telegram connection when omitted', () => {
    const router = ResourceConnectionRouter();
    const adapter = createAdapter('10');
    router.bind('telegram:primary', {kind: 'user', adapter});

    assert.equal(router.resolve(undefined, 'telegram.account.getMe'), adapter);
});

test('Resource Connection router rejects a selected adapter without the operation method', () => {
    const router = ResourceConnectionRouter();
    router.bind('get-me-only-fixture-resource-connection', {kind: 'user', adapter: {async getMe() { return {userId: '30'}; }}});
    assert.throws(() => router.resolve('get-me-only-fixture-resource-connection', 'telegram.message.send'), {code: 'TELEGRAM_CAPABILITY_UNSUPPORTED'});
});
