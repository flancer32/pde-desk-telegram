import assert from 'node:assert/strict';
import {test} from 'node:test';
import Lifecycle from '../../src/Lifecycle.mjs';

test('CLI lifecycle keeps startup lazy and closes the adapter during shutdown', async () => {
    let closeCalls = 0;
    const adapter = /** @type {Pde_Desk_Telegram_Adapter_Tdlib} */ (/** @type {unknown} */ ({
        async close() { closeCalls += 1; },
    }));
    const registered = [];
    const registry = /** @type {Pde_Sdk_Operation_Registry} */ (/** @type {unknown} */ ({
        register(descriptor) { registered.push(descriptor.operationId); },
        list() { return []; },
        resolve() { throw new Error('not used'); },
        lock() {},
    }));
    const desk = /** @type {Pde_Desk_Telegram_Api_Desk} */ (/** @type {unknown} */ ({
        operations: () => [
            {operationId: 'telegram.account.getMe'},
            {operationId: 'telegram.message.send'},
        ],
    }));
    const lifecycle = Lifecycle({
        adapter,
        router: /** @type {any} */ ({bind() {}, unbind() {}}),
        desk,
        registry,
        pipeline: /** @type {any} */ ({addHandler() {}}),
        staticHandler: /** @type {any} */ ({init: async () => {}}),
        staticSource: {create: () => []},
        authorizationHandler: /** @type {any} */ ({}),
        authorization: /** @type {any} */ ({shutdown() {}}),
    });

    assert.equal(typeof lifecycle.onStartup, 'function');
    assert.equal(typeof lifecycle.onShutdown, 'function');
    await lifecycle.onStartup();
    assert.equal(closeCalls, 0);
    assert.deepEqual(registered, ['telegram.account.getMe', 'telegram.message.send']);
    await lifecycle.onShutdown();
    assert.equal(closeCalls, 1);
});
