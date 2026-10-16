import assert from 'node:assert/strict';
import {test} from 'node:test';
import BotApiAdapter from '../../../src/Adapter/BotApi.mjs';

const TOKEN = '123456:unit-secret-token';

function response(body, status = 200) {
    return {ok: status >= 200 && status < 300, status, async json() { return body; }};
}

function adapterWith(fetch) {
    return BotApiAdapter({token: TOKEN, fetch});
}

function assertNoToken(value) {
    assert.equal(JSON.stringify(value).includes(TOKEN), false);
}

test('Bot API getMe normalizes a bot identity', async () => {
    const adapter = adapterWith(async (url, init) => {
        assert.match(url, new RegExp(`bot${TOKEN}/getMe$`));
        return response({ok: true, result: {id: 42, is_bot: true, username: 'unit_bot', first_name: 'Unit'}});
    });
    assert.deepEqual(await adapter.getMe(), {userId: '42', username: 'unit_bot', firstName: 'Unit', isBot: true});
});

test('Bot API getMe omits optional identity fields that Telegram does not provide', async () => {
    const adapter = adapterWith(async () => response({ok: true, result: {id: 42, is_bot: true}}));
    assert.deepEqual(await adapter.getMe(), {userId: '42', isBot: true});
});

test('Bot API getMe rejects malformed and API error responses without the token', async () => {
    const malformed = adapterWith(async () => response({ok: true, result: {is_bot: true}}));
    await assert.rejects(malformed.getMe(), {code: 'TELEGRAM_BOT_INVALID_IDENTITY'});
    const rejected = adapterWith(async () => response({ok: false, error_code: 401, description: 'Unauthorized'}));
    await assert.rejects(rejected.getMe(), {code: 'TELEGRAM_BOT_API_401'});
    const network = adapterWith(async () => { throw new Error(`failed ${TOKEN}`); });
    await assert.rejects(network.getMe(), {code: 'TELEGRAM_BOT_NETWORK_FAILED'});
    assertNoToken(await rejected.getMe().catch((error) => error));
});

test('Bot API sendMessage sends only operation input and normalizes Message', async () => {
    const adapter = adapterWith(async (url, init) => {
        assert.match(url, new RegExp(`bot${TOKEN}/sendMessage$`));
        assert.deepEqual(JSON.parse(init.body), {chat_id: '-1007', text: 'hello'});
        return response({ok: true, result: {message_id: 9, chat: {id: -1007}, from: {id: 42, is_bot: true}, text: 'hello'}});
    });
    assert.deepEqual(await adapter.sendMessage({chatId: '-1007', text: 'hello'}), {
        status: 'success',
        result: {chatId: '-1007', messageId: '9', senderUserId: '42', text: 'hello'},
    });
});

test('Bot API sendMessage accepts a channel Message identified by sender_chat', async () => {
    const adapter = adapterWith(async (url, init) => {
        assert.match(url, new RegExp(`bot${TOKEN}/sendMessage$`));
        assert.deepEqual(JSON.parse(init.body), {chat_id: '-1008', text: 'channel hello'});
        return response({ok: true, result: {message_id: 10, chat: {id: -1008}, sender_chat: {id: -1008, type: 'channel'}, text: 'channel hello'}});
    });
    assert.deepEqual(await adapter.sendMessage({chatId: '-1008', text: 'channel hello'}), {
        status: 'success',
        result: {chatId: '-1008', messageId: '10', senderUserId: '-1008', text: 'channel hello'},
    });
});

test('Bot API sendMessage forwards spoiler entities with UTF-16 offsets', async () => {
    const adapter = adapterWith(async (url, init) => {
        const payload = JSON.parse(init.body);
        assert.deepEqual(payload, {
            chat_id: '-1009',
            text: 'A😀secret',
            entities: [{type: 'spoiler', offset: 3, length: 6}],
        });
        return response({ok: true, result: {message_id: 11, chat: {id: -1009}, from: {id: 42}, text: 'A😀secret'}});
    });
    assert.deepEqual(await adapter.sendMessage({
        chatId: '-1009', text: 'A😀secret', entities: [{type: 'spoiler', offset: 3, length: 6}],
    }), {status: 'success', result: {chatId: '-1009', messageId: '11', senderUserId: '42', text: 'A😀secret'}});
});

test('Bot API sendMessage returns failed for API/malformed responses and uncertain for network failure', async () => {
    const rejected = adapterWith(async () => response({ok: false, error_code: 400, description: 'bad request'}));
    const rejectedResult = await rejected.sendMessage({chatId: '7', text: 'hello'});
    assert.equal(rejectedResult.status, 'failed');
    assert.equal(rejectedResult.error.code, 'TELEGRAM_BOT_API_400');

    const malformed = adapterWith(async () => response({ok: true, result: {message_id: 1}}));
    const malformedResult = await malformed.sendMessage({chatId: '7', text: 'hello'});
    assert.equal(malformedResult.error.code, 'TELEGRAM_BOT_INVALID_SEND_RESPONSE');

    const network = adapterWith(async () => { throw new Error(`network ${TOKEN}`); });
    const networkResult = await network.sendMessage({chatId: '7', text: 'hello'});
    assert.equal(networkResult.status, 'uncertain');
    assert.equal(networkResult.error.code, 'TELEGRAM_BOT_NETWORK_UNCERTAIN');
    assertNoToken({rejectedResult, malformedResult, networkResult});
});

test('Bot API link preview suppression is opt-in and independent of formatting', async () => {
    const text = 'https://example.com';
    const formats = /** @type {Array<Partial<Pde_Desk_Telegram_Message_Input>>} */ ([{}, {parseMode: 'HTML'}, {entities: [{type: 'bold', offset: 0, length: text.length}]}]);
    for (const disableLinkPreview of [undefined, false, true]) for (const format of formats) {
        const input = {chatId: '-1007', text, ...format, ...(disableLinkPreview === undefined ? {} : {disableLinkPreview})};
        let payload;
        const adapter = adapterWith(async (_url, init) => {
            payload = JSON.parse(init.body);
            return response({ok: true, result: {message_id: 9, chat: {id: -1007}, from: {id: 42}, text}});
        });
        assert.equal((await adapter.sendMessage(input)).status, 'success');
        assert.deepEqual(payload, {
            chat_id: '-1007', text,
            ...(format.parseMode ? {parse_mode: format.parseMode} : {}),
            ...(format.entities ? {entities: format.entities} : {}),
            ...(disableLinkPreview === true ? {link_preview_options: {is_disabled: true}} : {}),
        });
    }
});

test('Bot API rejects invalid disableLinkPreview without an API request', async () => {
    let calls = 0;
    const adapter = adapterWith(async () => { calls += 1; throw new Error('must not send'); });
    for (const value of [null, 0, 1, 'true', 'false', [], {}]) {
        const outcome = await adapter.sendMessage(/** @type {Pde_Desk_Telegram_Message_Input} */ (/** @type {unknown} */ ({chatId: '-1007', text: 'https://example.com', disableLinkPreview: value})));
        assert.equal(outcome.status, 'failed');
        assert.equal(outcome.error.code, 'INVALID_INPUT');
    }
    assert.equal(calls, 0);
});
