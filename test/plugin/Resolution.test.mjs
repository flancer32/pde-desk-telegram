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

test('public history schema and real DI omit provider reactions and reject old fields', async () => {
    const mappings = await new NamespaceRegistry({fs, path, appRoot}).build();
    const container = new Container({namespaces: mappings.map(({prefix, dirAbs, ext}) => ({prefix, target: dirAbs, defaultExt: ext}))});
    const adapter = await container.get('Pde_Desk_Telegram_Adapter$');
    const session = await container.get('Pde_Desk_Telegram_Session$');
    const policy = await container.get('Pde_Sdk_Core_Policy$');
    let reads = 0;
    session.attach({getMe: async () => ({id: 1}), getHistory: async () => {
        reads++;
        return [{id: 3, chat: {id: -123}, date: new Date('2026-10-11T00:00:00Z'), text: 'hello',
            reactions: {results: [{emoji: '👍', count: 7}]}, interaction_info: {reactions: {count: 7}}}];
    }});
    const operation = adapter.describe().operations.find(value => value.operationCode === 'get_chat_history');
    assert.equal(operation.outputSchema.properties.messages.items.additionalProperties, false);
    assert.equal(Object.hasOwn(operation.outputSchema.properties.messages.items.properties, 'reactions'), false);
    const context = () => ({invocationId: crypto.randomUUID(), bindingId: crypto.randomUUID(), deadline: Date.now() + 5000, signal: new AbortController().signal});
    const result = await adapter.invoke('get_chat_history', {chatId: '-123', limit: 2}, context());
    assert.deepEqual(result, {messages: [{messageId: '3', chatId: '-123', date: '2026-10-11T00:00:00.000Z', text: 'hello'}]});
    assert.equal(policy.validateInput(operation.outputSchema, {...result,
        messages: [{...result.messages[0], reactions: []}]}), false);
    await assert.rejects(adapter.invoke('get_chat_history', {chatId: '-123', limit: 2, includeReactions: true}, context()), {code: 'invalid_input'});
    assert.equal(reads, 1);
    assert.equal(adapter.describe().operations.some(value => value.operationCode.includes('reaction')), false);
    session.detach();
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

test('contact Operation integrates with real SDK descriptor, validation and independently revocable policy', async () => {
    const mappings = await new NamespaceRegistry({fs, path, appRoot}).build();
    const container = new Container({namespaces: mappings.map(({prefix, dirAbs, ext}) => ({prefix, target: dirAbs, defaultExt: ext}))});
    const adapter = await container.get('Pde_Desk_Telegram_Adapter$');
    const session = await container.get('Pde_Desk_Telegram_Session$');
    const policy = await container.get('Pde_Sdk_Core_Policy$');
    const capability = await container.get('Pde_Sdk_Desk_Capability$');
    const descriptor = capability.inspectAdapter(adapter);
    assert.deepEqual(descriptor.operations.map(op => op.operationCode).sort(), ['get_chat', 'get_chat_history', 'get_me', 'list_chats', 'search_contacts', 'send_message']);
    const op = descriptor.operations.find(value => value.operationCode === 'search_contacts');
    assert.ok(Object.isFrozen(op.outputSchema.properties.contacts.items));
    assert.deepEqual(op.restrictions, {});
    assert.equal(adapter.isAvailable('search_contacts'), false);
    let calls = 0;
    let provider = async () => [{id: 123, firstName: 'Татьяна', phone: 'private-marker', accessHash: 'private-marker', raw: {private: 'private-marker'}}];
    session.attach({getMe: async () => ({id: 1}), getContacts: () => {calls += 1; return provider();}});
    assert.equal(adapter.isAvailable('search_contacts'), true);
    const context = () => ({invocationId: crypto.randomUUID(), bindingId: crypto.randomUUID(), deadline: Date.now() + 30000, signal: new AbortController().signal});
    const input = {query: 'татьяна'};
    const allow = {version: 1, allowed: true, constraints: {}};
    const deny = {version: 1, allowed: false, constraints: {}};
    assert.equal(policy.allows(allow, op.restrictions, op.inputSchema, input), true);
    assert.equal(policy.allows(deny, op.restrictions, op.inputSchema, input), false);
    assert.equal(policy.restrictSchema(deny, op.restrictions, op.inputSchema), null);
    assert.deepEqual(policy.intersect(allow, deny, op.restrictions, op.inputSchema), deny);
    const output = await adapter.invoke('search_contacts', input, context());
    assert.deepEqual(output, {contacts: [{userId: '123', firstName: 'Татьяна'}]});
    assert.equal(policy.validateInput(op.outputSchema, output), true);
    assert.equal(JSON.stringify(output).includes('private-marker'), false);
    for (const output of [{contacts: Array(21).fill({userId: '1'})}, {contacts: [{userId: '1', phone: 'private-marker'}]}, {contacts: [{userId: '1', firstName: null}]}, {contacts: [{userId: '1', username: 'x'.repeat(257)}]}, {contacts: [{firstName: 'Alice'}]}])
        assert.equal(policy.validateInput(op.outputSchema, output), false);
    const count = calls;
    for (const input of [null, [], {}, {query: null}, {query: 12}, {query: ''}, {query: ' '}, {query: 'x'}, {query: 'x'.repeat(101)},
        {query: 'ab', limit: 0}, {query: 'ab', limit: 21}, {query: 'ab', limit: 1.5}, {query: 'ab', limit: '10'}, {query: 'ab', raw: 'private-marker'}])
        await assert.rejects(adapter.invoke('search_contacts', input, context()), {code: 'invalid_input'});
    const abort = new AbortController(); abort.abort();
    await assert.rejects(adapter.invoke('search_contacts', input, {...context(), signal: abort.signal}), {code: 'unavailable'});
    await assert.rejects(adapter.invoke('search_contacts', input, {...context(), deadline: Date.now() - 1}), {code: 'unavailable'});
    assert.equal(calls, count);
    for (const kind of ['abort', 'expiry']) {
        /** @type {(value: any) => void} */
    let finish = value => {throw new Error("Deferred call not started.");};
        provider = () => new Promise(resolve => {finish = resolve;});
        const abort = new AbortController();
        const ctx = {...context(), signal: abort.signal};
        const reading = adapter.invoke('search_contacts', input, ctx);
        if (kind === 'abort') abort.abort(); else ctx.deadline = Date.now() - 1;
        finish([{id: 123, firstName: 'Татьяна'}]);
        await assert.rejects(reading, {code: 'unavailable'});
    }
    provider = async () => {throw new Error('private-marker');};
    await assert.rejects(adapter.invoke('search_contacts', input, context()), (/** @type {*} */ error) => error.code === 'execution_failed' && !String(error).includes('private-marker') && !JSON.stringify(error).includes('private-marker'));
    const chatOp = descriptor.operations.find(value => value.operationCode === 'get_chat');
    assert.equal(policy.allows(deny, chatOp.restrictions, chatOp.inputSchema, {chatId: '123'}), false);
    session.detach();
    await assert.rejects(adapter.invoke('search_contacts', input, context()), {code: 'unavailable'});
    assert.deepEqual(adapter.describe(), descriptor);
});
