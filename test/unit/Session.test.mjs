import test from 'node:test';
import assert from 'node:assert/strict';
import Session from '../../src/Session.mjs';
import {iterDialogs} from '../../node_modules/@mtcute/core/highlevel/methods/dialogs/iter-dialogs.js';

function fixture(diagnostics = undefined) {
    const events = [], listeners = new Set();
    const session = new Session(/** @type {*} */ ({changes: {create: code => {
        assert.equal(code, 'telegram');
        return {subscribe: listener => {listeners.add(listener); return () => listeners.delete(listener);},
            emit: (kind, operationCode) => {const event = {kind, adapterCode: code, operationCode}; events.push(event); for (const listener of listeners) listener(event);}};
    }}}));
    session.setDiagnostics(diagnostics);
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

test('history excludes populated, absent and unreadable provider reaction metadata', async () => {
    const {session} = fixture();
    const base = {id: 3, chat: {id: -123}, date: new Date('2026-10-11T00:00:00Z'), text: 'hello'};
    const unreadable = Object.defineProperty({...base}, 'reactions', {
        get() { throw new Error('Reaction metadata must not be inspected by history.'); },
    });
    const cases = [base, {...base, reactions: {results: [{emoji: '👍', count: 7}]}},
        {...base, reactions: []}, {...base, reactions: null}, unreadable];
    let current = base;
    session.attach({getMe: async () => ({id: 1}), getHistory: async () => [current]});
    for (const value of cases) {
        current = value;
        assert.deepEqual(await session.getHistory('-123', 2), {messages: [
            {messageId: '3', chatId: '-123', date: '2026-10-11T00:00:00.000Z', text: 'hello'},
        ]});
    }
    session.detach();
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


// Exercise mtcute's actual TL parsing and date normalization, without network or account data.
function discoveryFixture(count) {
    const {session} = fixture();
    const calls = [];
    const rows = Array.from({length: count}, (_, index) => {
        const id = index + 1;
        return {id, date: 1800000000 - index};
    });
    const rpc = {call: async request => {
        calls.push(request);
        assert.equal(request._, 'messages.getDialogs');
        assert.equal(request.folderId, undefined); // Includes the archive.
        assert.equal(request.excludePinned, false);
        assert.ok(request.limit >= 1 && request.limit <= 20);
        let start = 0;
        if (request.offsetId) {
            const anchor = rows.findIndex(row => row.id === request.offsetId
                && row.id === request.offsetPeer.userId && row.date === request.offsetDate);
            start = anchor < 0 ? rows.length : anchor + 1;
        }
        const page = rows.slice(start, start + request.limit);
        return {_: 'messages.dialogsSlice', count,
            dialogs: page.map(row => ({_: 'dialog', peer: {_: 'peerUser', userId: row.id},
                topMessage: row.id, pinned: row.id % 7 === 0, folderId: row.id % 3 === 0 ? 1 : 0})),
            users: page.map(row => ({_: 'user', id: row.id, firstName: `User ${row.id}`, accessHash: 1n})),
            chats: [], messages: page.map(row => ({_: 'message', id: row.id,
                peerId: {_: 'peerUser', userId: row.id}, date: row.date, message: 'synthetic'}))};
    }};
    session.attach({getMe: async () => ({id: 1}), iterDialogs: params => iterDialogs(/** @type {*} */ (rpc), params)});
    return {session, calls, rows};
}

for (const count of [21, 40, 45]) {
    test(`mtcute discovery traverses ${count} dialogs in order without omissions or duplicates`, async () => {
        const {session, calls, rows} = discoveryFixture(count);
        const found = [];
        let cursor;
        do {
            const page = await session.listChats(20, cursor);
            assert.equal(JSON.stringify(page).includes('accessHash'), false);
            found.push(...page.chats.map(chat => chat.chatId));
            cursor = page.nextCursor;
            assert.ok(calls.length <= 4, 'pagination must terminate');
        } while (cursor);
        assert.deepEqual(found, rows.map(row => String(row.id)));
        assert.equal(calls[1].offsetDate, rows[19].date);
        const first = await session.listChats(20);
        assert.deepEqual(first.chats.map(chat => chat.chatId), found.slice(0, 20));
    });
}

test('discovery terminal cursors replay predictably and unknown or evicted cursors refuse before RPC', async () => {
    const {session, calls} = discoveryFixture(20);
    const first = await session.listChats(20);
    assert.deepEqual(await session.listChats(20, first.nextCursor), {chats: []});
    assert.deepEqual(await session.listChats(20, first.nextCursor), {chats: []});
    const before = calls.length;
    await assert.rejects(session.listChats(20, crypto.randomUUID()), {code: 'invalid_input'});
    assert.equal(calls.length, before);
    for (let i = 0; i < 64; i++) await session.listChats(20);
    const retained = calls.length;
    await assert.rejects(session.listChats(20, first.nextCursor), {code: 'invalid_input'});
    assert.equal(calls.length, retained);
    session.detach();
    await assert.rejects(session.listChats(20), {code: 'unavailable'});
});


test('discovery diagnostics contain only operation counters and sink failures cannot fail a page', async () => {
    const records = [];
    const {session} = fixture(data => {records.push(data); throw new Error('writer failure');});
    session.attach({getMe: async () => ({id: 1}), iterDialogs: async function* () {}});
    assert.deepEqual(await session.listChats(20), {chats: []});
    assert.deepEqual(records, [{operation: 'list_chats', limit: 20, continuation: false,
        yieldedCount: 0, hasNextCursor: false}]);
});

test('contact search matches Unicode names and usernames in actual contact provider order', async () => {
    const records = [];
    const {session} = fixture(record => records.push(record));
    const contacts = [
        {id: 123, firstName: 'Татьяна', lastName: 'Гусева', username: 'Example_User', phone: 'private-marker', raw: {accessHash: 'private-marker'}},
        {id: 456, firstName: 'Alice', lastName: 'Smith', username: 'alice_user'},
        {id: 789, firstName: 'ТАТЬЯНА', lastName: null},
        {id: 900, firstName: 'José'},
        {id: 901},
    ];
    let calls = 0;
    session.attach({getMe: async () => ({id: 1}), getContacts: async () => {calls += 1; return contacts;}});
    const ids = async query => (await session.searchContacts(query)).contacts.map(value => value.userId);
    for (const query of ['татьяна', 'ТАТЬЯНА', ' татьяна ', '\tтатьяна\n']) assert.deepEqual(await ids(query), ['123', '789']);
    for (const query of ['гУСЕВА', 'Татьяна Гусева', 'example', '@EXAMPLE_USER']) assert.deepEqual(await ids(query), ['123']);
    for (const query of ['ALICE', 'smith', 'ALICE SMITH', '@ALICE_USER']) assert.deepEqual(await ids(query), ['456']);
    assert.deepEqual(await ids('Jose\u0301'), ['900']);
    assert.deepEqual(await ids('ＡＬＩＣＥ'), ['456']);
    assert.deepEqual(await session.searchContacts('nobody'), {contacts: []});
    assert.deepEqual(await session.searchContacts('татьяна', 1), {contacts: [{userId: '123', firstName: 'Татьяна', lastName: 'Гусева', username: 'Example_User'}]});
    assert.deepEqual((await session.searchContacts('татьяна')).contacts[1], {userId: '789', firstName: 'ТАТЬЯНА'});
    assert.equal(JSON.stringify(await session.searchContacts('example')).includes('private-marker'), false);
    assert.ok(calls > 10);
    assert.deepEqual(records, []);
});

test('contact search defaults to 10, permits 20 and validates trimmed query and limits before provider calls', async () => {
    const {session} = fixture();
    const values = Array.from({length: 25}, (_, index) => ({id: index + 1, firstName: 'Match'}));
    let calls = 0;
    session.attach({getMe: async () => ({id: 1}), getContacts: async () => {calls += 1; return values;}});
    assert.equal((await session.searchContacts('ma')).contacts.length, 10);
    assert.equal((await session.searchContacts('ma', 20)).contacts.length, 20);
    assert.equal((await session.searchContacts('ma', 1)).contacts[0].userId, '1');
    await session.searchContacts(' ' + 'x'.repeat(100) + ' ');
    await session.searchContacts('😀'.repeat(100));
    const count = calls;
    for (const query of [undefined, null, 123, {}, '', ' ', ' a ', '@', 'x'.repeat(101), '\ud800x', 'ab\u0000', 'ab\ncd'])
        await assert.rejects(session.searchContacts(/** @type {*} */ (query)), {code: 'invalid_input'});
    for (const limit of [null, '10', 0, 21, -1, 1.5, NaN, Infinity])
        await assert.rejects(session.searchContacts('ma', /** @type {*} */ (limit)), {code: 'invalid_input'});
    assert.equal(calls, count);
});

test('contact search rejects malformed provider data and sanitizes exceptions without diagnostics', async () => {
    const records = [];
    const {session} = fixture(record => records.push(record));
    let values;
    session.attach({getMe: async () => ({id: 1}), getContacts: async () => values});
    for (values of [null, {}, [null], [{}], [{id: 0}], [{id: -1}], [{id: '1'}], [{id: 1.1}],
        [{id: Number.MAX_SAFE_INTEGER + 1}], Array(1), [{id: 1, firstName: 1}],
        [{id: 1, firstName: 'x'.repeat(257)}], [{id: 1, lastName: 'x'.repeat(257)}],
        [{id: 1, username: 'x'.repeat(257)}], [{id: 1, firstName: '\ud800'}],
        [{id: 1, firstName: 'ab\u0000'}]]) {
        await assert.rejects(session.searchContacts('ab'), (/** @type {*} */ error) => {
            assert.deepEqual(Object.keys(error), ['code']);
            assert.equal(error.code, 'execution_failed');
            assert.equal(error.cause, undefined);
            return true;
        });
    }
    values = [{id: Number.MAX_SAFE_INTEGER, username: 'ab', firstName: null, lastName: undefined}];
    assert.deepEqual(await session.searchContacts('@ab'), {contacts: [{userId: String(Number.MAX_SAFE_INTEGER), username: 'ab'}]});
    values = [{id: 1, firstName: 'ab', lastName: 'x'.repeat(256)}];
    assert.equal((await session.searchContacts('ab')).contacts[0].lastName.length, 256);
    session.detach();
    session.attach({getMe: async () => ({id: 1}), getContacts: async () => {throw Object.assign(new Error('private-marker'), {phone: 'private-marker', raw: {accessHash: 'private-marker'}});}});
    await assert.rejects(session.searchContacts('ab'), (/** @type {*} */ error) => error.code === 'execution_failed' && !String(error).includes('private-marker') && !JSON.stringify(error).includes('private-marker'));
    assert.deepEqual(records, []);
});

test('unavailable, detached and replaced sessions cannot return old-account contacts', async () => {
    const {session} = fixture();
    await assert.rejects(session.searchContacts('ab'), {code: 'unavailable'});
    session.attach({getMe: async () => ({id: 1})});
    assert.equal(session.supports('search_contacts'), false);
    await assert.rejects(session.searchContacts('ab'), {code: 'unavailable'});
    session.detach();
    /** @type {(value: any) => void} */
    let finish = value => {throw new Error("Deferred call not started.");};
    session.attach({getMe: async () => ({id: 1}), getContacts: () => new Promise(resolve => {finish = resolve;})});
    const result = session.searchContacts('ab');
    session.detach();
    session.attach({getMe: async () => ({id: 2}), getContacts: async () => [{id: 2, firstName: 'ab'}]});
    finish([{id: 1, firstName: 'ab'}]);
    await assert.rejects(result, {code: 'unavailable'});
    assert.deepEqual(await session.searchContacts('ab'), {contacts: [{userId: '2', firstName: 'ab'}]});
});
