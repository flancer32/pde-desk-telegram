import test from 'node:test';
import assert from 'node:assert/strict';
import Adapter from '../../src/Adapter.mjs';

function fixture() {
    const calls = [];
    let ready = true;
    const session = {isReady: () => ready, supports: code => code === 'get_me' && ready, subscribe: () => () => {}, getMe: async () => {calls.push('read'); return {userId: '123'};}};
    const adapter = new Adapter(/** @type {*} */ ({session, capability: {normalize: value => value},
        policy: {validateInput: (schema, value) => value !== null && typeof value === 'object' && !Array.isArray(value)
            && (schema.required.length === 0 ? Object.keys(value).length === 0 : typeof value.userId === 'string' && Object.keys(value).length === 1)}}));
    return {adapter, calls, session, disable: () => {ready = false;}};
}
function context() {return {invocationId: crypto.randomUUID(), bindingId: crypto.randomUUID(), deadline: Date.now() + 30000, signal: new AbortController().signal};}

test('unknown, offline, invalid, expired and aborted calls never reach Telegram', async () => {
    const {adapter, calls, disable} = fixture();
    const descriptor = adapter.describe();
    await assert.rejects(adapter.invoke('send_message', {}, context()), {code: 'unavailable'});
    for (const input of [null, [], {phone: 'generated-marker'}, {chatId: '1'}]) {
        await assert.rejects(adapter.invoke('get_me', /** @type {*} */ (input), context()), {code: 'invalid_input'});
    }
    await assert.rejects(adapter.invoke('get_me', {}, {...context(), deadline: Date.now() - 1}), {code: 'unavailable'});
    const abort = new AbortController(); abort.abort();
    await assert.rejects(adapter.invoke('get_me', {}, {...context(), signal: abort.signal}), {code: 'unavailable'});
    disable();
    await assert.rejects(adapter.invoke('get_me', {}, context()), {code: 'unavailable'});
    assert.equal(adapter.describe(), descriptor);
    assert.deepEqual(calls, []);
});

test('direct JSON completion requires valid output and a still-active invocation', async () => {
    const {adapter, session} = fixture();
    assert.deepEqual(await adapter.invoke('get_me', {}, context()), {userId: '123'});
    session.getMe = async () => /** @type {*} */ ({raw: 'omitted'});
    await assert.rejects(adapter.invoke('get_me', {}, context()), {code: 'execution_failed'});
    const abort = new AbortController();
    session.getMe = async () => {abort.abort(); return {userId: '123'};};
    await assert.rejects(adapter.invoke('get_me', {}, {...context(), signal: abort.signal}), {code: 'unavailable'});
    session.getMe = async () => {throw new Error('generated-private-marker');};
    await assert.rejects(adapter.invoke('get_me', {}, context()), (/** @type {*} */ error) => error.code === 'execution_failed' && !error.message.includes('marker'));
});


test('send acknowledgment cannot remain confirmed after the invocation is aborted before Adapter completion', async () => {
    const abort = new AbortController();
    const session = {supports: () => true, subscribe: () => () => {}, sendMessage: async () => {abort.abort(); return {status: 'confirmed', chatId: '123', messageId: '9'};}};
    const adapter = new Adapter(/** @type {*} */ ({session, capability: {normalize: value => value}, policy: {validateInput: () => true}}));
    assert.deepEqual(await adapter.invoke('send_message', {chatId: '123', text: 'hello'}, {...context(), signal: abort.signal}), {status: 'uncertain', chatId: '123'});
});
