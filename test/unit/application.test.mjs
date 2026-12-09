import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {adapters, defaultExposition, policyPresentation, resourcePresentation, resourceEntryPoint} from '../../web/app/application.mjs';

test('Telegram Resource composition preserves its eleven-operation catalog', () => {
    assert.equal(adapters.length, 1);
    assert.deepEqual(defaultExposition, adapters[0].operations.map((/** @type {any} */ operation) => operation.code));
    assert.equal(defaultExposition.length, 11);
    assert.equal(typeof resourcePresentation.mount, 'function');
    assert.equal(resourceEntryPoint, '/telegram');
    assert.deepEqual(Object.keys(policyPresentation.operationLabels), [...defaultExposition]);
    assert.deepEqual(new Set(Object.values(policyPresentation.operationGroups)), new Set(['read', 'write']));
    assert.equal(policyPresentation.operationGroups.send_text, 'write');
    assert.equal(policyPresentation.operationGroups.get_me, 'read');
    assert.equal(Object.hasOwn(policyPresentation.operationEffects, 'send_text'), true);
});

test('Telegram Resource presentation stays independent of PDE page composition', async() => {
    const source = await readFile(new URL('../../web/app/application.mjs', import.meta.url), 'utf8');
    assert.match(source, /resourcePresentation/);
    assert.match(source, /resourceRoot/);
    assert.match(source, /createSetup\(/);
    assert.match(source, /href = '\/help\/connect'/);
    assert.doesNotMatch(source, /mountPdePages/);
    assert.doesNotMatch(source, /renderSettings|renderConnect|renderDashboard|renderMonitor/);
    assert.doesNotMatch(source, /mountPolicyEditor|removeOfficeAttachment|approveGateKey/);
});
