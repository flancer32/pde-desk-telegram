import test from 'node:test';
import assert from 'node:assert/strict';
import {preferences} from '../../web/preferences.mjs';

function factory() {
    let value; let closes = 0;
    const db = {close() {closes++;}, transaction(name, mode) {
        assert.equal(name, 'preferences');
        const tx = {objectStore() {return {
            get(key) {assert.equal(key, 'connection'); return {result: value};},
            put(record, key) {assert.equal(mode, 'readwrite'); assert.equal(key, 'connection'); value = record; return {};},
            delete(key) {assert.equal(key, 'connection'); value = undefined; return {};},
        };}};
        queueMicrotask(() => tx.oncomplete()); return tx;
    }};
    return {open() {const request = {result: db}; queueMicrotask(() => request.onsuccess()); return request;},
        closes: () => closes, stored: () => value, corrupt() {value = {apiId: 0, apiHash: 'private-invalid-marker'};}};
}

test('reconnect intent contains only validated application parameters and close forgets them', async () => {
    const f = factory(), store = preferences(/** @type {*} */ (f));
    assert.equal(await store.load(), null);
    await store.save(/** @type {*} */ ({apiId: 1, apiHash: '0'.repeat(32), phone: 'never-persist', password: 'never-persist'}));
    assert.deepEqual(f.stored(), {apiId: 1, apiHash: '0'.repeat(32)});
    assert.deepEqual(await store.load(), {apiId: 1, apiHash: '0'.repeat(32), phone: ''});
    await store.clear(); assert.equal(await store.load(), null); assert.equal(f.closes(), 5);
    await assert.rejects(store.save({apiId: -1, apiHash: 'private-marker'}), /preferences unavailable/);
    f.corrupt(); await assert.rejects(store.load(), (/** @type {*} */ error) => !error.message.includes('marker'));
});

test('missing, failed and blocked IndexedDB never expose input or leave a late-opened connection', async () => {
    await assert.rejects(preferences(undefined).load(), /preferences unavailable/);
    for (const event of ['onerror', 'onblocked']) {
        /** @type {*} */ let request; let closed = false;
        const store = preferences(/** @type {*} */ ({open() {request = {result: {close() {closed = true;}}}; queueMicrotask(() => request[event]()); return request;}}));
        await assert.rejects(store.load(), /preferences unavailable/);
        request.onsuccess(); assert.equal(closed, true);
    }
});
