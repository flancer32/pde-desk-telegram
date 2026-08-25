import assert from 'node:assert/strict';
import {test} from 'node:test';
import DeskService from '../../../src/Service/Desk.mjs';

function makeDesk(telegram) {
    return DeskService({telegram});
}

test('Desk declares and dispatches the three implemented operations', async () => {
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
    assert.deepEqual(desk.operations().map((item) => item.operationId), ['telegram.account.getMe', 'telegram.contact.list', 'telegram.message.send']);
    const account = desk.operations()[0];
    const contacts = desk.operations()[1];
    const send = desk.operations()[2];
    assert.equal(account.authorization.capabilityId, 'telegram.account.getMe');
    assert.equal(account.authorization.resource({}), 'telegram:account');
    assert.equal(contacts.authorization.resource({}), 'telegram:contacts');
    assert.equal(send.authorization.resource({chatId: '-100123'}), 'telegram:chat:-100123');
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
});

test('Desk rejects unknown operations and invalid inputs deterministically', async () => {
    const desk = makeDesk({getMe: async function() { return {status: 'unavailable'}; }, send: async function() { return {status: 'success'}; }});
    await assert.rejects(desk.execute('telegram.unknown'), {code: 'UNKNOWN_OPERATION'});
    await assert.rejects(desk.execute('telegram.message.send', {chatId: 'not-an-id', text: 'x'}), {code: 'INVALID_INPUT'});
    await assert.rejects(desk.execute('telegram.message.send', {chatId: '1', text: '   '}), {code: 'INVALID_INPUT'});
    await assert.rejects(desk.execute('telegram.message.send', {chatId: '1', text: 'x', extra: true}), {code: 'INVALID_INPUT'});
});
