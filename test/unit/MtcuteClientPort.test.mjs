import assert from 'node:assert/strict';
import test from 'node:test';
import MtcuteClientPort from '../../src/Telegram/MtcuteClientPort.mjs';
import Session from '../../src/Session.mjs';
import {messageIdFromMtcute, peerIdFromMtcute, peerIdToMtcute, projectMessage} from '../../src/Telegram/Models.mjs';

const user = (id, displayName, username = null) => ({type: 'user', id, displayName, username});
const group = (id, title) => ({type: 'chat', chatType: 'group', id, title, username: null});
const channel = (id, title) => ({type: 'chat', chatType: 'supergroup', id, title, username: 'room'});
const message = (id, chat, sender, values = {}) => ({
    id, chat, sender, date: new Date('2026-11-16T10:00:00.000Z'), text: 'hello', media: null, ...values,
});

test('canonical peer IDs convert mtcute marked user, basic group and channel IDs', () => {
    assert.equal(peerIdFromMtcute(17, 'user'), 'user:17');
    assert.equal(peerIdFromMtcute(-18, 'group'), 'group:18');
    assert.equal(peerIdFromMtcute(-1000000000019, 'channel'), 'channel:19');
    assert.equal(peerIdToMtcute('user:17'), 17);
    assert.equal(peerIdToMtcute('group:18'), -18);
    assert.equal(peerIdToMtcute('channel:19'), -1000000000019);
    assert.throws(() => peerIdToMtcute('group:018'), /Invalid Telegram peer ID/u);
    assert.throws(() => peerIdToMtcute('channel:9007199254740991'), /Unsupported Telegram peer ID/u);
    assert.equal(messageIdFromMtcute(2147483647), '2147483647');
});

test('message projection keeps text and flags non-text content', () => {
    const projected = projectMessage(message(21, channel(-1000000000021, 'Room'), user(23, 'Sam'), {
        media: {kind: 'opaque'}, replyToMessage: {id: 20},
    }));
    assert.deepEqual(projected, {
        id: '21', peerId: 'channel:21', sender: {id: 'user:23', kind: 'user', name: 'Sam', username: null},
        sentAt: '2026-11-16T10:00:00.000Z', text: 'hello', hasNonText: true, replyToMessageId: '20',
    });
    assert.equal(Object.hasOwn(projected, 'raw'), false);
    assert.equal(projectMessage(message(22, channel(-1000000000021, 'Room'), user(23, 'Sam'), {
        media: null, raw: {media: {_:'messageMediaUnsupported'}},
    })).hasNonText, true);
    assert.equal(projectMessage(message(23, channel(-1000000000021, 'Room'), user(23, 'Sam'), {text: ''})).text, '');
    assert.equal(projectMessage(message(24, channel(-1000000000021, 'Room'), user(23, 'Sam'), {text: undefined})).text, null);
});

test('mtcute port reads connected identity, resolves peer, dialog and one history page', async () => {
    const calls = [];
    const client = {
        getMe: async () => user(7, 'Ada', 'ada'),
        getUser: async id => { calls.push(['getUser', id]); return user(id, 'Sam'); },
        getChat: async id => { calls.push(['getChat', id]); return channel(id, 'Room'); },
        async *iterDialogs(params) {
            calls.push(['iterDialogs', params.limit]);
            yield {peer: group(-9, 'Friends'), unreadCount: 2, lastMessage: message(31, group(-9, 'Friends'), user(7, 'Ada'))};
        },
        getHistory: async id => { calls.push(['getHistory', id]); return [message(41, channel(id, 'Room'), user(7, 'Ada'), {media: {}})]; },
    };
    const port = new MtcuteClientPort(/** @type {any} */ (client));
    assert.deepEqual(Object.keys(port), []);
    assert.deepEqual(await port.getIdentity(), {id: 'user:7', name: 'Ada', username: 'ada'});
    assert.deepEqual(await port.resolvePeer('user:23'), {id: 'user:23', kind: 'user', name: 'Sam', username: null});
    assert.deepEqual(await port.resolvePeer('channel:12'), {id: 'channel:12', kind: 'channel', name: 'Room', username: 'room'});
    const dialogs = await port.listDialogs(1);
    assert.equal(dialogs.items[0].peer.id, 'group:9');
    assert.equal(dialogs.items[0].lastMessage.text, 'hello');
    const history = await port.listHistory('channel:12', 1);
    assert.equal(history.items[0].hasNonText, true);
    assert.deepEqual(calls, [['getUser', 23], ['getChat', -1000000000012], ['iterDialogs', 1], ['getHistory', -1000000000012]]);
});

test('session supplies only a live port and refuses use after detach', async () => {
    const client = {
        getMe: async () => user(7, 'Ada'), getChat: async id => channel(id, 'Room'),
        getUser: async id => user(id, 'Sam'), async *iterDialogs() {}, getHistory: async () => [],
    };
    const session = new Session();
    assert.throws(() => session.getMtcutePort(), {code: 'unavailable'});
    session.attach(/** @type {any} */ (client));
    const port = session.getMtcutePort();
    assert.deepEqual(Object.keys(port), []);
    assert.equal((await port.getIdentity()).id, 'user:7');
    session.detach();
    await assert.rejects(port.getIdentity(), {code: 'unavailable'});
});

test('port sanitizes provider failures without exposing SDK errors', async () => {
    const client = {
        getMe: async () => {throw Object.assign(new Error('secret provider detail'), {code: 'MT_PRIVATE_ERROR'});},
        getChat: async () => {}, getUser: async () => {}, async *iterDialogs() {}, getHistory: async () => [],
    };
    await assert.rejects(new MtcuteClientPort(/** @type {any} */ (client)).getIdentity(), error => {
        const safe = /** @type {Error & {code?: string}} */ (error);
        assert.equal(safe.message, 'Telegram provider request failed.');
        assert.equal(Object.hasOwn(safe, 'code'), false);
        return true;
    });
});
