import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {adapters,defaultExposition,presentation} from '../../web/app/application.mjs';

test('standalone Resource composition provides eleven Operations and complete default exposure',()=>{
    assert.equal(adapters.length,1);
    assert.deepEqual(adapters[0].operations.map(operation=>operation.code),['get_me','get_peer','find_peers','list_dialogs','list_messages','get_messages','search_messages','send_text','edit_message','forward_messages','mark_read']);
    assert.deepEqual(defaultExposition,['get_me','get_peer','find_peers','list_dialogs','list_messages','get_messages','search_messages','send_text','edit_message','forward_messages','mark_read']);
    assert.equal(typeof presentation.mount,'function');
    assert.equal(typeof presentation.settings,'function');
});

test('functional-page copy keeps the complete catalog and moves procedural About detail to help', async() => {
    const source = await readFile(new URL('../../web/app/application.mjs', import.meta.url), 'utf8');
    assert.match(source, /eleven Telegram Operations/);
    assert.doesNotMatch(source, /Default Exposition is get_me/);
    assert.doesNotMatch(source, /Why it exists/);
    assert.doesNotMatch(source, /Open Dashboard to explore Telegram/);
});

test('functional error states expose troubleshooting help', async() => {
    const source = await readFile(new URL('../../web/app/application.mjs', import.meta.url), 'utf8');
    assert.match(source, /appendTroubleshooting\(dashboardStatus\)/);
    assert.match(source, /appendTroubleshooting\(connectStatus\)/);
    assert.match(source, /appendTroubleshooting\(monitorStatus\)/);
    assert.match(source, /appendTroubleshooting\(resourceState\)/);
    assert.match(source, /appendTroubleshooting\(policyNotice\)/);
});

test('relationship revoke failures render the refreshed state before their visible warning', async() => {
    const source = await readFile(new URL('../../web/app/application.mjs', import.meta.url), 'utf8');
    assert.match(source, /renderSettings\(\);\s*}\s*catch \(error\) \{\s*remove\.disabled = false;\s*officeInspectionStatus\.textContent/s);
    assert.match(source, /renderSettings\(\);\s*}\s*catch\(error\) \{\s*remove\.disabled=false;\s*gateInspectionStatus\.textContent/s);
});

test('relationship revoke failures re-enable the affected controls for retry', async() => {
    const source = await readFile(new URL('../../web/app/application.mjs', import.meta.url), 'utf8');
    assert.match(source, /catch \(error\) \{\s*remove\.disabled = false;\s*officeInspectionStatus\.textContent/s);
    assert.match(source, /catch\(error\) \{\s*remove\.disabled=false;\s*gateInspectionStatus\.textContent/s);
});

test('Policy editor controls stay within the Desk content width on narrow screens', async() => {
    const css = await readFile(new URL('../../web/assets/application.css', import.meta.url), 'utf8');
    assert.match(css, /\.telegram-settings \.pde-policy-editor\s*\{[^}]*min-width:\s*0[^}]*max-width:\s*100%/s);
    assert.match(css, /\.telegram-settings \.pde-policy-editor form\s*\{[^}]*width:\s*100%/s);
    assert.match(css, /\.telegram-settings \.pde-policy-editor select\s*\{[^}]*width:\s*100%[^}]*min-width:\s*0/s);
});

test('Settings target copy leads with truthful readiness and compact AI access', async() => {
    const source = await readFile(new URL('../../web/app/application.mjs', import.meta.url), 'utf8');
    assert.match(source, /Telegram account/);
    assert.match(source, /AI access/);
    assert.match(source, /Telegram is ready\./);
    assert.match(source, /Advanced administration/);
    assert.doesNotMatch(source, /Current saved Policy/);
    assert.doesNotMatch(source, /Available Operations/);
});

test('Settings readiness follows the Session coordination observation and renders only once', async() => {
    const source = await readFile(new URL('../../web/app/application.mjs', import.meta.url), 'utf8');
    assert.match(source, /session\.getCoordinationState\(\)\.ready/);
    assert.doesNotMatch(source, /text\.textContent=session\.isReady\(\)\?/);
    assert.doesNotMatch(source, /data-tg-settings-status/);
});

test('Telegram Policy labels are human-readable and remain presentation-only', async() => {
    const source = await readFile(new URL('../../web/app/application.mjs', import.meta.url), 'utf8');
    for (const label of ['View account information', 'Find contact or chat by ID', 'Search contacts',
        'List conversations', 'Read conversation history', 'Read specific messages', 'Search messages',
        'Send messages', 'Edit messages', 'Forward messages', 'Mark messages as read']) assert.ok(source.includes(label));
    assert.match(source, /operationLabels:\{/);
});

test('connected account details do not repeat the Settings section heading', async() => {
    const source = await readFile(new URL('../../web/app/setup.mjs', import.meta.url), 'utf8');
    assert.match(source, /setupHeading\.hidden = true/);
    assert.match(source, /accountDetails\.hidden = false/);
});
