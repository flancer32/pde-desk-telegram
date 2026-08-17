import assert from 'node:assert/strict';
import {test} from 'node:test';
import Lifecycle from '../../src/Lifecycle.mjs';

test('CLI lifecycle keeps startup lazy and closes the adapter during shutdown', async () => {
    let closeCalls = 0;
    const adapter = /** @type {Alarisa_Dcr_Tool_Telegram_Adapter_Tdlib} */ (/** @type {unknown} */ ({
        async close() { closeCalls += 1; },
    }));
    const lifecycle = Lifecycle({
        adapter,
    });

    assert.equal(typeof lifecycle.onStartup, 'function');
    assert.equal(typeof lifecycle.onShutdown, 'function');
    await lifecycle.onStartup();
    assert.equal(closeCalls, 0);
    await lifecycle.onShutdown();
    assert.equal(closeCalls, 1);
});
