import test from 'node:test';
import assert from 'node:assert/strict';
import Session from '../../src/Session.mjs';

function fixture() {
    const events = [], listeners = new Set();
    const session = new Session(/** @type {*} */ ({changes: {create: code => {
        assert.equal(code, 'telegram');
        return {subscribe: listener => {listeners.add(listener); return () => listeners.delete(listener);},
            emit: (kind, operationCode) => {const event = {kind, adapterCode: code, operationCode}; events.push(event); for (const listener of listeners) listener(event);}};
    }}}));
    return {session, events};
}

test('session starts unavailable, projects only bounded identity and emits secret-free availability', async () => {
    const {session, events} = fixture();
    assert.equal(session.isReady(), false);
    await assert.rejects(session.getMe(), {code: 'unavailable'});
    const notifications = [];
    const unsubscribe = session.subscribe(e => notifications.push(e));
    session.attach({getMe: async () => ({id: 123, firstName: 'Alice', lastName: null, username: undefined, privateField: 'omitted'})});
    assert.deepEqual(await session.getMe(), {userId: '123', firstName: 'Alice'});
    assert.ok(Object.isFrozen(await session.getMe()));
    assert.throws(() => session.attach({getMe: async () => ({id: 456})}), {code: 'unavailable'});
    session.detach(); session.detach(); unsubscribe();
    assert.deepEqual(events, Array(2).fill({kind: 'availability', adapterCode: 'telegram', operationCode: null}));
    assert.deepEqual(notifications, events);
});

test('detached or replaced session cannot publish an in-flight old-account identity', async () => {
    const {session} = fixture();
    /** @type {(value: unknown) => void} */
    let finish = (/** @type {unknown} */ value) => {throw new Error('Deferred call not started.');};
    session.attach({getMe: () => new Promise(resolve => {finish = resolve;})});
    const reading = session.getMe();
    session.detach(); session.attach({getMe: async () => ({id: 456})});
    finish({id: 123});
    await assert.rejects(reading, {code: 'unavailable'});
    assert.deepEqual(await session.getMe(), {userId: '456'});
});

test('transport failure is sanitized, retains current session and does not detach its replacement', async () => {
    const {session} = fixture();
    const marker = 'generated-private-error-marker';
    session.attach({getMe: async () => {throw new Error(marker);}});
    await assert.rejects(session.getMe(), (/** @type {*} */ error) => error.code === 'execution_failed' && !error.message.includes(marker));
    assert.equal(session.isReady(), true);
    session.detach();
    /** @type {(error: Error) => void} */
    let fail = (/** @type {Error} */ error) => {throw new Error('Deferred call not started.');};
    session.attach({getMe: () => new Promise((resolve, reject) => {fail = reject;})});
    const reading = session.getMe();
    session.detach(); session.attach({getMe: async () => ({id: 456})}); fail(new Error(marker));
    await assert.rejects(reading, {code: 'execution_failed'});
    assert.equal(session.isReady(), true);
});

test('malformed, lossy or oversized provider identity never becomes valid output', async () => {
    for (const value of [null, {}, {id: 0}, {id: -1}, {id: 1.5}, {id: Number.MAX_SAFE_INTEGER + 1},
        {id: '123'}, {id: 1, firstName: 12}, {id: 1, username: 'x'.repeat(257)}]) {
        const {session} = fixture(); session.attach({getMe: async () => value});
        await assert.rejects(session.getMe(), {code: 'execution_failed'});
    }
});

test('bounded chat discovery retains private offsets only until session teardown', async () => {
    const {session} = fixture();
    const offsets = [];
    const dialogs = [1, 2].map(id => ({peer: {id, type: 'user', displayName: `User ${id}`, inputPeer: {accessHash: 'private-marker'}}, raw: {topMessage: id}, lastMessage: {raw: {date: 123}}}));
    const client = {getMe: async () => ({id: 1}), iterDialogs: async function* (params) {offsets.push(params); yield* dialogs;}, getPeer: async id => dialogs.find(value => value.peer.id === id)?.peer};
    session.attach(client);
    const page = await session.listChats(2);
    assert.deepEqual(page.chats, [{chatId: '1', kind: 'user', title: 'User 1'}, {chatId: '2', kind: 'user', title: 'User 2'}]);
    assert.equal(JSON.stringify(page).includes('private-marker'), false);
    await session.listChats(1, page.nextCursor);
    assert.deepEqual(offsets[1].offsetPeer, {accessHash: 'private-marker'});
    assert.equal(offsets[0].limit, 2);
    assert.equal(offsets[0].chunkSize, 2);
    assert.deepEqual(await session.getChat('1'), page.chats[0]);
    for (const id of ['01', '-0', '0', '1e2', '@user', '9007199254740992']) await assert.rejects(session.getChat(id), {code: 'invalid_input'});
    await assert.rejects(session.listChats(21), {code: 'invalid_input'});
    session.detach(); session.attach(client);
    await assert.rejects(session.listChats(1, page.nextCursor), {code: 'invalid_input'});
});

test('history rejects cross-chat, noncanonical, unordered and oversized provider results', async () => {
    const {session} = fixture();
    let values = [3, 2].map(id => ({id, chat: {id: -123}, date: new Date('2026-10-11T00:00:00Z'), text: 'hello', raw: {accessHash: 'private-marker'}}));
    const calls = [];
    session.attach({getMe: async () => ({id: 1}), getHistory: async (id, params) => {calls.push({id, params}); return values;}});
    const page = await session.getHistory('-123', 2);
    assert.equal(page.nextBeforeMessageId, '2');
    assert.equal(JSON.stringify(page).includes('private-marker'), false);
    assert.deepEqual(calls[0], {id: -123, params: {limit: 2, offset: {id: 0, date: 0}}});
    await assert.rejects(session.getHistory('-123', 2, '02'), {code: 'invalid_input'});
    await assert.rejects(session.getHistory('-123', 11), {code: 'invalid_input'});
    await assert.rejects(session.getHistory('-123', 2, '2'), {code: 'execution_failed'});
    values.reverse(); await assert.rejects(session.getHistory('-123', 2), {code: 'execution_failed'});
    values = [{...values[0], chat: {id: 123}}]; await assert.rejects(session.getHistory('-123', 2), {code: 'execution_failed'});
    values = [{...values[0], chat: {id: -123}, text: 'x'.repeat(4097)}]; await assert.rejects(session.getHistory('-123', 2), {code: 'execution_failed'});
});

test('in-flight chat reads cannot complete into a replacement account', async () => {
    const {session} = fixture();
    let finish = value => {};
    session.attach({getMe: async () => ({id: 1}), getPeer: () => new Promise(resolve => {finish = resolve;})});
    const call = session.getChat('1');
    session.detach(); session.attach({getMe: async () => ({id: 2})});
    finish({id: 1, type: 'user', displayName: 'Old account'});
    await assert.rejects(call, {code: 'unavailable'});
});

function invocation() {return {invocationId: crypto.randomUUID(), bindingId: crypto.randomUUID(), deadline: Date.now() + 5000, signal: new AbortController().signal};}

test('send dispatches once, confirms only matching acknowledgment and refuses pre-dispatch expiry or replay', async () => {
    const {session} = fixture();
    const calls = [];
    session.attach({getMe: async () => ({id: 1}), sendText: async (id, text, options) => {calls.push({id, text, options}); return {id: 9, chat: {id}, text, privateData: 'private-marker'};}});
    const context = invocation();
    assert.deepEqual(await session.sendMessage('-123', 'hello', context), {status: 'confirmed', chatId: '-123', messageId: '9'});
    assert.equal(calls.length, 1); assert.equal(calls[0].options.disableWebPreview, true);
    await assert.rejects(session.sendMessage('-123', 'hello', context), {code: 'unavailable'});
    const controller = new AbortController(); controller.abort();
    await assert.rejects(session.sendMessage('-123', 'hello', {...invocation(), signal: controller.signal}), {code: 'unavailable'});
    await assert.rejects(session.sendMessage('-123', 'hello', {...invocation(), deadline: Date.now() + 100}), {code: 'unavailable'});
    await assert.rejects(session.sendMessage('01', 'hello', invocation()), {code: 'invalid_input'});
    assert.equal(calls.length, 1);
});

test('lost, mismatched, aborted and detached sends remain uncertain without automatic resend', async () => {
    for (const mode of ['error', 'mismatch', 'malformed', 'abort', 'detach', 'timeout']) {
        const {session} = fixture();
        let calls = 0;
        let signal = new AbortController().signal;
        const controller = new AbortController();
        session.attach({getMe: async () => ({id: 1}), sendText: async (id, text, options) => {
            calls += 1; signal = options.abortSignal;
            if (mode === 'error') throw new Error('private-marker');
            if (mode === 'mismatch') return {id: 9, chat: {id: 999}, text};
            if (mode === 'malformed') return Object.defineProperty({id: 9, text}, 'chat', {get() {throw new Error('private-marker');}});
            if (mode === 'abort') queueMicrotask(() => controller.abort());
            if (mode === 'detach') queueMicrotask(() => session.detach());
            return new Promise(() => {});
        }});
        const result = await session.sendMessage('123', 'hello', {...invocation(), signal: controller.signal, ...(mode === 'timeout' ? {deadline: Date.now() + 300} : {})});
        assert.deepEqual(result, {status: 'uncertain', chatId: '123'});
        assert.equal(calls, 1);
        if (['abort', 'detach', 'timeout'].includes(mode)) assert.equal(signal?.aborted, true);
    }
});


test('confirmed revoked authorization detaches while a transient failure permits recovery', async () => {
    for (const text of ['SESSION_REVOKED', 'AUTH_KEY_UNREGISTERED']) {
        const {session} = fixture();
        session.attach({getMe: async () => {throw {text};}});
        await assert.rejects(session.getMe(), {code: 'execution_failed'});
        assert.equal(session.isReady(), false);
    }
    const {session} = fixture(); let offline = true;
    session.attach({getMe: async () => {if (offline) throw new Error('network'); return {id: 123};}});
    await assert.rejects(session.getMe(), {code: 'execution_failed'});
    offline = false;
    assert.deepEqual(await session.getMe(), {userId: '123'});
});
