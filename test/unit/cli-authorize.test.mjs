import assert from 'node:assert/strict';
import {test} from 'node:test';
import Authorize from '../../src/Cli/Command/Telegram/Authorize.mjs';
import Interactive from '../../src/Cli/Interactive.mjs';

function createLogger(records) {
    return /** @type {TeqFw_Log_Provider} */ (/** @type {unknown} */ ({
        forSource(source) {
            return {
                info(message, data) {
                    records.push({source, message, data});
                },
            };
        },
    }))
}

function createInteractive() {
    return {
        async chooseMethod() { return /** @type {'qr'} */ ('qr'); },
        async showQrLoginLink() {},
        async requestPhoneNumber() { return '+10000000000'; },
        async requestAuthenticationCode() { return '12345'; },
        async requestPassword() { return 'password'; },
        async requestEmailAddress() { return 'owner@example.test'; },
        async requestEmailCode() { return '123456'; },
        async requestRegistration() { return JSON.stringify({firstName: 'Ada', lastName: 'Lovelace'}); },
    };
}

test('pde:desk:telegram:authorize delegates local authorization and reports only safe identity', async () => {
    const records = [];
    let calls = 0;
    const adapter = /** @type {Pde_Desk_Telegram_Adapter_Tdlib} */ (/** @type {unknown} */ ({
            isReady() { return false; },
            async authorizeInteractive() {
                calls += 1;
                return {userId: '42', firstName: 'Ada'};
            },
        }));
    const command = Authorize({
        adapter,
        interactive: createInteractive(),
        logger: createLogger(records),
    });

    assert.equal(command.id, 'pde:desk:telegram:authorize');
    assert.equal(command.lifetime, 'finite');
    assert.deepEqual(await command.execute({}), {userId: '42'});
    assert.equal(calls, 1);
    assert.deepEqual(records, [{
        source: 'Pde_Desk_Telegram_Cli_Command_Telegram_Authorize',
        message: 'Telegram authorization is ready.',
        data: {userId: '42'},
    }]);
});

test('pde:desk:telegram:authorize rejects an invalid authorization identity', async () => {
    const adapter = /** @type {Pde_Desk_Telegram_Adapter_Tdlib} */ (/** @type {unknown} */ ({
        isReady() { return false; },
        async authorizeInteractive() { return {}; },
    }));
    const command = Authorize({
        adapter,
        interactive: createInteractive(),
        logger: createLogger([]),
    });
    await assert.rejects(command.execute({}), {code: 'TELEGRAM_INVALID_AUTHORIZATION_RESULT'});
});

test('pde:desk:telegram:authorize forwards the transient QR link only to the interactive layer', async () => {
    const records = [];
    const links = [];
    const interactive = {...createInteractive(), showQrLoginLink: async function(link, details) { links.push({link, details}); }};
    const adapter = /** @type {Pde_Desk_Telegram_Adapter_Tdlib} */ (/** @type {unknown} */ ({
        isReady() { return false; },
        async authorizeInteractive(options) {
            assert.equal(options.method, 'qr');
            await options.onQrLoginLink('tg://login?token=temporary-secret', {replaced: false});
            return {userId: '42'};
        },
    }));
    const command = Authorize({adapter, interactive, logger: createLogger(records)});

    assert.deepEqual(await command.execute({}), {userId: '42'});
    assert.deepEqual(links, [{link: 'tg://login?token=temporary-secret', details: {replaced: false}}]);
    assert.equal(JSON.stringify(records).includes('temporary-secret'), false);
});

test('interactive CLI prints a QR link directly and marks a refreshed link as replacement', async () => {
    const output = [];
    const interactive = Interactive({
        io: {write(value) { output.push(String(value)); }, error() {}},
        processModule: {default: {}},
        readlineModule: {default: {}},
    });

    await interactive.showQrLoginLink('tg://login?token=temporary-secret', {replaced: false});
    await interactive.showQrLoginLink('tg://login?token=refreshed-secret', {replaced: true});
    assert.equal(output.join('').includes('tg://login?token=temporary-secret'), true);
    assert.equal(output.join('').includes('tg://login?token=refreshed-secret'), true);
    assert.equal(output.join('').includes('previous temporary login link is expired'), true);
});
