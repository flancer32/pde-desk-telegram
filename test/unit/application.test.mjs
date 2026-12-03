import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {adapters, defaultExposition, presentation} from '../../web/app/application.mjs';

test('Telegram Resource composition preserves its eleven-operation catalog', () => {
    assert.equal(adapters.length, 1);
    assert.deepEqual(defaultExposition, adapters[0].operations.map(operation => operation.code));
    assert.equal(defaultExposition.length, 11);
    assert.equal(typeof presentation.mount, 'function');
    assert.equal(Object.hasOwn(presentation, 'settings'), false);
});

test('Telegram presentation delegates standard PDE pages and owns only its Resource route', async() => {
    const source = await readFile(new URL('../../web/app/application.mjs', import.meta.url), 'utf8');
    assert.match(source, /mountPdePages\(\{/);
    assert.match(source, /resourceRoot/);
    assert.match(source, /createSetup\(/);
    assert.match(source, /href = '\/help\/connect'/);
    assert.doesNotMatch(source, /renderSettings|renderConnect|renderDashboard|renderMonitor/);
    assert.doesNotMatch(source, /mountPolicyEditor|removeOfficeAttachment|approveGateKey/);
});
