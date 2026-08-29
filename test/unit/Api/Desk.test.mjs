import assert from 'node:assert/strict';
import {test} from 'node:test';
import DeskApi from '../../../src/Api/Desk.mjs';

test('Desk API exposes the injected Desk service contract unchanged', async () => {
    const service = /** @type {Pde_Desk_Telegram_Service_Desk} */ (/** @type {unknown} */ ({
        operations() { return ['operations']; },
        descriptors() { return ['descriptors']; },
        contribution() { return /** @type {Pde_Sdk_Desk} */ ({}); },
        async invoke(operation, input, invocation) { return {operation, input, invocation}; },
        async execute(operation, input, invocation) { return {operation, input, invocation}; },
    }));
    const api = DeskApi({service});

    assert.equal(Object.isFrozen(api), true);
    assert.equal(api.operations, service.operations);
    assert.equal(api.descriptors, service.descriptors);
    assert.equal(api.contribution, service.contribution);
    assert.equal(api.invoke, service.invoke);
    assert.equal(api.execute, service.execute);
    assert.deepEqual(await api.execute('telegram.account.getMe', {}), {
        operation: 'telegram.account.getMe', input: {}, invocation: undefined,
    });
});
