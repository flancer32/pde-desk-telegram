import test from 'node:test';
import assert from 'node:assert/strict';
import {preferences} from '../../web/app/preferences.mjs';

function factory() {
    let value, restore; let closes = 0;
    const db = {close() {closes++;}, transaction(name, mode) {
        assert.equal(name, 'preferences');
        const tx = {objectStore() {return {
            get(key) {assert.ok(['connection','restore'].includes(key)); return {result:key==='connection'?value:restore};},
            put(record, key) {assert.equal(mode, 'readwrite'); assert.ok(['connection','restore'].includes(key)); if(key==='connection') value=record; else restore=record; return {};},
            delete(key) {assert.ok(['connection','restore'].includes(key)); if(key==='connection') value = undefined; else restore=undefined; return {};},
            clear() {assert.equal(mode,'readwrite'); value=undefined; return {};},
        };}};
        queueMicrotask(() => tx.oncomplete()); return tx;
    }};
    let deleted='';
    return {open() {const request = {result: db}; queueMicrotask(() => request.onsuccess()); return request;},
        deleteDatabase(name) {deleted=name; const request={}; queueMicrotask(()=>request.onsuccess()); return request;},
        deleted:()=>deleted,restoring:()=>restore,
        closes: () => closes, stored: () => value, corrupt() {value = {apiId: 0, apiHash: 'private-invalid-marker'};}};
}

test('reconnect intent contains only validated application parameters and clear removes them', async () => {
    const f = factory(), store = preferences(/** @type {*} */ (f));
    assert.equal(await store.load(), null);
    await store.save(/** @type {*} */ ({apiId: 1, apiHash: '0'.repeat(32), phone: 'never-persist', password: 'never-persist'}));
    assert.deepEqual(f.stored(), {apiId: 1, apiHash: '0'.repeat(32)});
    assert.deepEqual(await store.load(), {apiId: 1, apiHash: '0'.repeat(32), phone: ''});
    await store.clear(); assert.equal(await store.load(), null); assert.equal(f.closes(), 6);
    await assert.rejects(store.save({apiId: -1, apiHash: 'private-marker'}), /preferences unavailable/);
    f.corrupt(); await assert.rejects(store.load(), (/** @type {*} */ error) => !error.message.includes('marker'));
});

test('closing a connection disables restoration while preserving credentials for deliberate reconnect',async()=>{
    const f=factory(),store=preferences(/** @type {*} */ (f));
    await store.save({apiId:1,apiHash:'c'.repeat(32)});
    await store.disableRestoration();
    assert.equal(await store.load(),null);
    assert.deepEqual(await store.loadCredentials(),{apiId:1,apiHash:'c'.repeat(32),phone:''});
    assert.equal(f.restoring(),false);
});

test('clearing Resource data removes the separate Telegram session database and saved reconnect intent', async()=>{
    const f=factory(),store=preferences(/** @type {*} */ (f));
    await store.save({apiId:1,apiHash:'a'.repeat(32)});
    await store.clearResourceData();
    assert.equal(f.stored(),undefined);
    assert.equal(f.deleted(),'pde-telegram-desk');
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

test('disconnect marker survives Telegram cleanup and contains no credentials',async()=>{
    const original=globalThis.localStorage;const values=new Map();
    globalThis.localStorage=/** @type {any} */ ({getItem:key=>values.get(key)??null,setItem:(key,value)=>values.set(key,value),removeItem:key=>values.delete(key)});
    try {
        const f=factory(),store=preferences(/** @type {*} */ (f));
        store.markDisconnected();await store.clearResourceData();
        assert.equal(store.isDisconnected(),true);assert.deepEqual([...values.values()],['1']);
        store.clearDisconnectMarker();assert.equal(store.isDisconnected(),false);
    } finally {if(original===undefined)delete globalThis.localStorage;else globalThis.localStorage=original;}
});
