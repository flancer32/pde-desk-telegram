import assert from 'node:assert/strict';
import {test} from 'node:test';
import Authorize from '../../src/Cli/Command/Telegram/Authorize.mjs';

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

test('dcr:tool:telegram:authorize delegates local authorization and reports only safe identity', async () => {
    const records = [];
    let calls = 0;
    const adapter = /** @type {Alarisa_Dcr_Tool_Telegram_Adapter_Tdlib} */ (/** @type {unknown} */ ({
            async authorizeInteractive() {
                calls += 1;
                return {userId: '42', firstName: 'Ada'};
            },
        }));
    const command = Authorize({
        adapter,
        logger: createLogger(records),
    });

    assert.equal(command.id, 'dcr:tool:telegram:authorize');
    assert.equal(command.lifetime, 'finite');
    assert.deepEqual(await command.execute({}), {userId: '42'});
    assert.equal(calls, 1);
    assert.deepEqual(records, [{
        source: 'Alarisa_Dcr_Tool_Telegram_Cli_Command_Telegram_Authorize',
        message: 'Telegram authorization is ready.',
        data: {userId: '42'},
    }]);
});

test('dcr:tool:telegram:authorize rejects an invalid authorization identity', async () => {
    const adapter = /** @type {Alarisa_Dcr_Tool_Telegram_Adapter_Tdlib} */ (/** @type {unknown} */ ({
        async authorizeInteractive() { return {}; },
    }));
    const command = Authorize({
        adapter,
        logger: createLogger([]),
    });
    await assert.rejects(command.execute({}), {code: 'TELEGRAM_INVALID_AUTHORIZATION_RESULT'});
});
