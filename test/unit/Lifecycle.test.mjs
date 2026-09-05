import assert from 'node:assert/strict';
import {test} from 'node:test';
import Lifecycle from '../../src/Lifecycle.mjs';

test('CLI lifecycle keeps startup lazy and closes the adapter during shutdown', async () => {
    let closeCalls = 0;
    const adapter = /** @type {Pde_Desk_Telegram_Adapter_Tdlib} */ (/** @type {unknown} */ ({
        async close() { closeCalls += 1; },
    }));
    const registered = [];
    const editorsRegistered = [];
    const registry = /** @type {Pde_Sdk_Desk_Registry} */ (/** @type {unknown} */ ({
        register(contribution) { registered.push(contribution); return () => {}; },
        desks() { return []; },
    }));
    const desk = /** @type {Pde_Desk_Telegram_Api_Desk} */ (/** @type {unknown} */ ({
        contribution: () => ({capabilities: [{capabilityId: 'telegram.messages.send'}], operations: [{operationId: 'telegram.account.getMe'}, {operationId: 'telegram.message.send'}], authorize: () => ({allowed: true, reason: 'test'})}),
    }));
    const lifecycle = Lifecycle({
        adapter,
        router: /** @type {any} */ ({bind() {}, unbind() {}}),
        desk,
        registry,
        editors: {register(editor) { editorsRegistered.push(editor); return () => {}; }},
        pipeline: /** @type {any} */ ({addHandler() {}}),
        staticHandler: /** @type {any} */ ({init: async () => {}}),
        staticSource: {create: () => []},
        authorizationHandler: /** @type {any} */ ({}),
        delegationHandler: /** @type {any} */ ({}),
        authorization: /** @type {any} */ ({shutdown() {}}),
    });

    assert.equal(typeof lifecycle.onStartup, 'function');
    assert.equal(typeof lifecycle.onShutdown, 'function');
    await lifecycle.onStartup();
    assert.equal(closeCalls, 0);
    assert.deepEqual(registered[0].operations.map(({operationId}) => operationId), ['telegram.account.getMe', 'telegram.message.send']);
    assert.deepEqual(editorsRegistered, [{
        version: 1,
        deskId: 'telegram',
        capabilityId: 'telegram.messages.send',
        factory: 'Pde_Desk_Telegram_DelegationEditor_Factory$',
        element: 'pde-telegram-message-delegation',
        namespaces: [{prefix: 'Pde_Desk_Telegram_DelegationEditor_', root: '/desk/telegram/DelegationEditor/', ext: '.mjs'}],
    }]);
    await lifecycle.onShutdown();
    assert.equal(closeCalls, 1);
});
