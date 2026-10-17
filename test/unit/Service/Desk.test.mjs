import assert from 'node:assert/strict';
import {test} from 'node:test';
import DeskService from '../../../src/Service/Desk.mjs';

function makeDesk(telegram) {
    return DeskService({telegram});
}

/** @param {string} capabilityId @param {unknown} data @param {string} [layerId] @returns {Pde_Sdk_Authorization_Layer} */
function delegationLayer(capabilityId, data, layerId = 'd1') {
    return {layerId, kind: 'delegation', permission: {capabilityId, data}, authorizationRevision: 1};
}

test('Desk declares and dispatches the implemented operations', async () => {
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
    const desk = makeDesk(telegram);
    assert.deepEqual(desk.operations().map((item) => item.operationId), [
        'telegram.account.getMe', 'telegram.contact.list', 'telegram.message.send', 'telegram.chat.list',
        'telegram.chat.get', 'telegram.chat.search', 'telegram.chat.history', 'telegram.message.get', 'telegram.message.reactions',
    ]);
    const contacts = desk.operations()[1];
    const contribution = desk.contribution();
    const sendMessage = desk.operations().find(({operationId}) => operationId === 'telegram.message.send');
    assert.match(sendMessage.inputSchema.properties.entities.items.properties.type.description, /spoiler/);
    assert.match(sendMessage.inputSchema.properties.entities.description, /UTF-16/);
    assert.deepEqual(contribution.capabilities.map(({capabilityId, title, description, operationIds, authorizationRevision}) => ({capabilityId, title, description, operationIds, authorizationRevision})), [
        {
            capabilityId: 'telegram.account.read',
            title: 'Read Telegram account information',
            description: 'Allows a Client to read identity information for the Telegram account configured in this Desk.',
            operationIds: ['telegram.account.getMe'], authorizationRevision: 1,
        },
        {
            capabilityId: 'telegram.contacts.read',
            title: 'List Telegram contacts',
            description: 'Allows a Client to list contacts from the configured Telegram user account.',
            operationIds: ['telegram.contact.list'], authorizationRevision: 1,
        },
        {
            capabilityId: 'telegram.chats.read',
            title: 'Find and view Telegram chats',
            description: 'Allows a Client to list, search, and view known chats in the configured Telegram user account.',
            operationIds: ['telegram.chat.list', 'telegram.chat.get', 'telegram.chat.search'], authorizationRevision: 1,
        },
        {
            capabilityId: 'telegram.history.read',
            title: 'Read Telegram messages',
            description: 'Allows a Client to read message history and individual messages in known Telegram chats.',
            operationIds: ['telegram.chat.history', 'telegram.message.get'], authorizationRevision: 1,
        },
        {
            capabilityId: 'telegram.reactions.read',
            title: 'Refine Telegram reaction counts',
            description: 'Allows a Client to request server-backed non-paid reaction totals and optional aggregate breakdowns for selected messages.',
            operationIds: ['telegram.message.reactions'], authorizationRevision: 1,
        },
        {
            capabilityId: 'telegram.messages.send',
            title: 'Send Telegram messages',
            description: 'Allows a Client to send messages to the chats selected by the Person.',
            operationIds: ['telegram.message.send'], authorizationRevision: 1,
        },
    ]);
    assert.ok(contribution.capabilities.some(({capabilityId}) => capabilityId === 'telegram.messages.send'));
    assert.equal((await contribution.authorize({operationId: 'telegram.message.send', input: {chatId: '-100123'}, layer: delegationLayer('telegram.messages.send', {chatIds: ['-100123']})})).allowed, true);
    assert.equal((await contribution.authorize({operationId: 'telegram.message.send', input: {chatId: '-100123'}, layer: delegationLayer('telegram.messages.read', {})})).allowed, false);
    assert.equal((await contribution.authorize(/** @type {Pde_Sdk_Authorization_Request} */ (/** @type {unknown} */ ({operationId: 'telegram.message.send', input: {chatId: '-100123'}})))).allowed, false);
    const sendCapability = contribution.capabilities.find(({capabilityId}) => capabilityId === 'telegram.messages.send');
    assert.deepEqual(sendCapability.unrestrictedPermission.create(), {allChats: true});
    assert.deepEqual(sendCapability.normalizePermission({allChats: true}), {allChats: true});
    assert.throws(() => sendCapability.normalizePermission({chatIds: []}));
    assert.equal((await contribution.authorize({operationId: 'telegram.message.send', input: {chatId: '-100999'}, layer: delegationLayer('telegram.messages.send', {allChats: true}, 'd2')})).allowed, true);
    assert.deepEqual(contacts.outputSchema, {
        type: 'object',
        additionalProperties: false,
        required: ['operation', 'status'],
        properties: {
            operation: {type: 'string'},
            status: {type: 'string'},
            result: {
                type: 'object',
                additionalProperties: false,
                required: ['totalCount', 'contacts'],
                properties: {
                    totalCount: {type: 'number'},
                    contacts: {
                        type: 'array',
                        items: {
                            type: 'object',
                            additionalProperties: false,
                            required: ['userId'],
                            properties: {
                                userId: {type: 'string'}, username: {type: 'string'}, firstName: {type: 'string'}, lastName: {type: 'string'},
                            },
                        },
                    },
                },
            },
            error: {
                type: 'object', additionalProperties: false, required: ['code', 'message'], properties: {code: {type: 'string'}, message: {type: 'string'}},
            },
        },
    });
    assert.equal((await desk.execute('telegram.account.getMe')).status, 'success');
    const result = await desk.execute('telegram.message.send', {chatId: 123, text: 'hello'});
    assert.equal(result.status, 'success');
    assert.deepEqual(received, {chatId: '123', text: 'hello'});
    const richText = 'A😀secret';
    const spoiler = await desk.execute('telegram.message.send', {
        chatId: '123', text: richText, entities: [{type: 'spoiler', offset: 3, length: 6}],
    });
    assert.equal(spoiler.status, 'success');
    assert.deepEqual(received, {chatId: '123', text: richText, entities: [{type: 'spoiler', offset: 3, length: 6}]});
    await assert.rejects(desk.execute('telegram.message.send', {
        chatId: '123', text: richText, entities: [{type: 'spoiler', offset: 2, length: 1}],
    }), {code: 'INVALID_INPUT'});
});

test('Desk validates normalized chat input and preserves optional history cursor', async () => {
    const received = [];
    const desk = makeDesk({
        async executeLegacy(operation, input) {
            received.push({operation, input});
            if (operation === 'telegram.chat.list' || operation === 'telegram.chat.search') return {status: 'success', result: {chats: []}};
            if (operation === 'telegram.chat.get') return {status: 'success', result: {chatId: input.chatId, type: 'private', title: 'Ada'}};
            return {status: 'success', result: {chatId: input.chatId, messages: []}};
        },
    });
    await desk.execute('telegram.chat.list');
    await desk.execute('telegram.chat.get', {chatId: -7});
    await desk.execute('telegram.chat.search', {query: '  Ada  ', limit: 2});
    await desk.execute('telegram.chat.history', {chatId: '-7', beforeMessageId: 8, limit: 3});
    await desk.execute('telegram.message.get', {chatId: '-7', messageId: 9});
    assert.deepEqual(received, [
        {operation: 'telegram.chat.list', input: {limit: 50}},
        {operation: 'telegram.chat.get', input: {chatId: '-7'}},
        {operation: 'telegram.chat.search', input: {query: 'Ada', limit: 2}},
        {operation: 'telegram.chat.history', input: {chatId: '-7', beforeMessageId: '8', limit: 3}},
        {operation: 'telegram.message.get', input: {chatId: '-7', messageId: '9'}},
    ]);
    await assert.rejects(desk.execute('telegram.chat.search', {query: ' '}), {code: 'INVALID_INPUT'});
    await assert.rejects(desk.execute('telegram.chat.history', {chatId: '1', beforeMessageId: 'bad'}), {code: 'INVALID_INPUT'});
    await assert.rejects(desk.execute('telegram.message.get', {chatId: '1'}), {code: 'INVALID_INPUT'});
    await assert.rejects(desk.execute('telegram.chat.list', {limit: 101}), {code: 'INVALID_INPUT'});
});

test('Desk rejects unknown operations and invalid inputs deterministically', async () => {
    const desk = makeDesk({getMe: async function() { return {status: 'unavailable'}; }, send: async function() { return {status: 'success'}; }});
    await assert.rejects(desk.execute('telegram.unknown'), {code: 'UNKNOWN_OPERATION'});
    await assert.rejects(desk.execute('telegram.message.send', {chatId: 'not-an-id', text: 'x'}), {code: 'INVALID_INPUT'});
    await assert.rejects(desk.execute('telegram.message.send', {chatId: '1', text: '   '}), {code: 'INVALID_INPUT'});
    await assert.rejects(desk.execute('telegram.message.send', {chatId: '1', text: 'x', extra: true}), {code: 'INVALID_INPUT'});
});

test('history and message descriptors publish the same optional aggregate reaction schema', () => {
    const desk = makeDesk({});
    const descriptors = desk.operations();
    const history = descriptors.find(({operationId}) => operationId === 'telegram.chat.history');
    const message = descriptors.find(({operationId}) => operationId === 'telegram.message.get');
    const historyMessage = history.outputSchema.properties.result.properties.messages.items;
    const singleMessage = message.outputSchema.properties.result;
    assert.strictEqual(historyMessage, singleMessage);
    assert.equal(historyMessage.required.includes('reactions'), false);
    assert.deepEqual(singleMessage.properties.reactions.items.required, ['type', 'count']);
    assert.equal(singleMessage.properties.reactions.type, 'array');
    assert.equal(singleMessage.properties.reactions.items.additionalProperties, false);
    assert.deepEqual(Object.keys(singleMessage.properties.reactions.items.properties), ['type', 'emoji', 'customEmojiId', 'count']);
    assert.equal(singleMessage.properties.reactions.items.properties.count.type, 'number');
    assert.equal(descriptors.length, 9);
});

test('send descriptor declares an optional boolean disableLinkPreview and validates without coercion', async () => {
    const received = [];
    const desk = makeDesk({async execute(operation, input) { received.push(input); return {status: 'success'}; }});
    const operation = desk.contribution().operations.find(item => item.operationId === 'telegram.message.send');
    assert.match(operation.description, /link preview suppression/);
    assert.equal(operation.inputSchema.properties.disableLinkPreview.type, 'boolean');
    assert.equal(operation.inputSchema.required.includes('disableLinkPreview'), false);
    const base = {chatId: '-1002446873068', text: 'https://example.com'};
    for (const flag of [{}, {disableLinkPreview: true}, {disableLinkPreview: false}]) {
        const outcome = /** @type {Pde_Desk_Telegram_DeskOutcome} */ (await operation.handler({...base, ...flag}));
        assert.equal(outcome.status, 'success');
        assert.deepEqual(received.at(-1), {...base, ...flag});
    }
    for (const disableLinkPreview of [null, 'true', 'false', 0, 1, [], {}]) {
        await assert.rejects(async () => operation.handler({...base, disableLinkPreview}), {code: 'INVALID_INPUT'});
    }
    assert.equal(received.length, 3);
    await assert.rejects(async () => operation.handler({...base, disableLinkPreview: true, parseMode: 'HTML', entities: []}), {code: 'INVALID_INPUT'});
});

test('reaction refinement has separate authority, bounded IDs and totals-only default', async () => {
    const received = [];
    const desk = makeDesk({async execute(operation, input) { received.push({operation, input}); return {status: 'success'}; }});
    const contribution = desk.contribution();
    assert.equal((await contribution.authorize({operationId: 'telegram.message.reactions', input: {chatId: '-7'}, layer: delegationLayer('telegram.history.read', {})})).allowed, false);
    assert.equal((await contribution.authorize({operationId: 'telegram.message.reactions', input: {chatId: '-7'}, layer: delegationLayer('telegram.reactions.read', {})})).allowed, true);
    await desk.invoke('telegram.message.reactions', {chatId: '-7', messageIds: ['20', '19']});
    assert.deepEqual(received, [{operation: 'telegram.message.reactions', input: {chatId: '-7', messageIds: ['20', '19'], includeBreakdown: false}}]);
    for (const invalid of [
        {messageIds: []}, {messageIds: ['20', '20']}, {messageIds: ['0']}, {messageIds: ['-1']},
        {messageIds: ['01']}, {messageIds: [20]}, {messageIds: Array.from({length: 101}, (_, i) => String(i + 1))},
        {messageIds: ['20'], includeBreakdown: 'true'}, {messageIds: ['20'], apiHash: 'not-an-input'},
    ]) await assert.rejects(desk.invoke('telegram.message.reactions', {chatId: '-7', ...invalid}), {code: 'INVALID_INPUT'});
    assert.equal(received.length, 1);
    const descriptor = desk.operations().find(d => d.operationId === 'telegram.message.reactions');
    assert.deepEqual(descriptor.inputSchema.required, ['chatId', 'messageIds']);
    assert.equal(descriptor.outputSchema.properties.result.properties.paidReactionsIncluded.type, 'boolean');
});
