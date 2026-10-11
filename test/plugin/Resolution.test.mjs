import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import Container from '@teqfw/di';
import NamespaceRegistry from '@teqfw/di/node/registry/namespace';

const appRoot = fileURLToPath(new URL('../../', import.meta.url));
test('production namespace resolves the new Adapter with real SDK contracts and no legacy Runtime', async () => {
    const mappings = await new NamespaceRegistry({fs, path, appRoot}).build();
    const container = new Container({namespaces: mappings.map(({prefix, dirAbs, ext}) => ({prefix, target: dirAbs, defaultExt: ext}))});
    const adapter = await container.get('Pde_Desk_Telegram_Adapter$');
    const session = await container.get('Pde_Desk_Telegram_Session$');
    const capability = await container.get('Pde_Sdk_Desk_Capability$');
    const policy = await container.get('Pde_Sdk_Core_Policy$');
    const descriptor = capability.inspectAdapter(adapter);
    assert.equal(descriptor.adapterCode, 'telegram');
    assert.ok(Object.isFrozen(descriptor.operations.find(value => value.operationCode === 'get_me').outputSchema.properties));
    assert.equal(adapter.isAvailable('get_me'), false);
    const events = [];
    const unsubscribe = adapter.subscribe(event => events.push(event));
    session.attach({getMe: async () => ({id: 123, firstName: 'Alice', privateField: 'excluded'})});
    assert.equal(adapter.isAvailable('get_me'), true);
    const output = await adapter.invoke('get_me', {}, {invocationId: crypto.randomUUID(), bindingId: crypto.randomUUID(), deadline: Date.now() + 30000, signal: new AbortController().signal});
    assert.deepEqual(output, {userId: '123', firstName: 'Alice'});
    assert.equal(policy.validateInput(descriptor.operations.find(value => value.operationCode === 'get_me').outputSchema, output), true);
    session.detach(); unsubscribe();
    assert.deepEqual(events.map(e => e.kind), ['availability', 'availability']);
    assert.deepEqual(adapter.describe(), descriptor);
});

test('chat membership policies reject other targets and reads/sends use bounded public contracts', async () => {
    const mappings = await new NamespaceRegistry({fs, path, appRoot}).build();
    const container = new Container({namespaces: mappings.map(({prefix, dirAbs, ext}) => ({prefix, target: dirAbs, defaultExt: ext}))});
    const adapter = await container.get('Pde_Desk_Telegram_Adapter$');
    const session = await container.get('Pde_Desk_Telegram_Session$');
    const policy = await container.get('Pde_Sdk_Core_Policy$');
    const calls = [];
    session.attach({getMe: async () => ({id: 1}), getPeer: async id => {calls.push(id); return {id, type: 'user', displayName: 'Target'};},
        sendText: async (id, text) => {calls.push(id); return {id: 4, chat: {id}, text};}});
    const context = () => ({invocationId: crypto.randomUUID(), bindingId: crypto.randomUUID(), deadline: Date.now() + 5000, signal: new AbortController().signal});
    for (const code of ['get_chat', 'get_chat_history', 'send_message']) {
        const op = adapter.describe().operations.find(value => value.operationCode === code);
        const grant = {version: 1, allowed: true, constraints: {chatId: {kind: 'membership', values: ['123']}}};
        const input = code === 'send_message' ? {chatId: '123', text: 'hello'} : code === 'get_chat_history' ? {chatId: '123', limit: 1} : {chatId: '123'};
        assert.equal(policy.allows(grant, op.restrictions, op.inputSchema, input), true);
        assert.equal(policy.allows(grant, op.restrictions, op.inputSchema, {...input, chatId: '999'}), false);
        assert.deepEqual(policy.restrictSchema(grant, op.restrictions, op.inputSchema).properties.chatId.enum, ['123']);
    }
    assert.deepEqual(await adapter.invoke('get_chat', {chatId: '123'}, context()), {chatId: '123', kind: 'user', title: 'Target'});
    assert.deepEqual(await adapter.invoke('send_message', {chatId: '123', text: 'hello'}, context()), {status: 'confirmed', chatId: '123', messageId: '4'});
    for (const input of [{chatId: '01'}, {chatId: '123', credentials: 'private-marker'}]) await assert.rejects(adapter.invoke('get_chat', input, context()), {code: 'invalid_input'});
    assert.deepEqual(calls, [123, 123]);
    assert.deepEqual(adapter.describe().operations.find(value => value.operationCode === 'list_chats').restrictions, {});
    session.detach();
});
