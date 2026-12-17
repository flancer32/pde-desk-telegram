import test from 'node:test';
import assert from 'node:assert/strict';
import {HELP_PAGES, HELP_ROUTES, renderHelpPage} from '../../web/app/help.mjs';

test('shared PDE routes and contextual help routes are complete', () => {
    assert.deepEqual(HELP_ROUTES, [
        '/help', '/help/getting-started', '/help/connect', '/help/security', '/help/ai-access', '/help/troubleshooting',
    ]);
    assert.deepEqual(Object.keys(HELP_PAGES), HELP_ROUTES);
});

test('each help page renders the approved local links and English content', () => {
    for (const route of HELP_ROUTES) {
        const page = renderHelpPage(route);
        assert.equal(page.route, route);
        assert.ok(page.heading);
        assert.match(page.html, /href="\/help\/(getting-started|connect|ai-access|troubleshooting)"/);
    }
});

test('Telegram setup and operation help describe the current owner-controlled route', () => {
    const gettingStarted = renderHelpPage('/help/getting-started').html;
    assert.match(gettingStarted, /href="\/account"/);
    assert.doesNotMatch(gettingStarted, /href="\/"[^>]*>Telegram account/);
    assert.ok(gettingStarted.indexOf('review and save starting access') < gettingStarted.indexOf('Connect your AI'));
    assert.match(gettingStarted, /https:\/\/pde\.network\/docs\/add-desk/);
    const connect = renderHelpPage('/help/connect').html;
    assert.match(connect, /https:\/\/my\.telegram\.org\//);
    const access = renderHelpPage('/help/ai-access').html;
    assert.match(access, /new attachment initially defaults to all eleven operations/);
    assert.match(access, /existing Policies/);
    assert.match(access, /no per-chat restriction/);

});

test('unknown help routes are rejected without producing a page', () => {
    assert.throws(() => renderHelpPage('/help/unknown'), /Unknown help route/);
});

test('security help is shareable and explains verification and independent control',()=>{
    const page=renderHelpPage('/help/security');
    assert.equal(page.heading,'Telegram access: risks and control');
    for (const text of ['third-party user client','Settings → Devices','does not by itself prove revocation','already disclosed']) assert.ok(page.html.includes(text),text);
    assert.ok(renderHelpPage('/help').html.includes('href="/help/security"'));
});
