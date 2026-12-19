import test from 'node:test';
import assert from 'node:assert/strict';
import {HELP_PAGES, HELP_ROUTES, renderHelpPage} from '../../web/app/help.mjs';

test('shared PDE routes and contextual help routes are complete', () => {
    assert.deepEqual(HELP_ROUTES, [
        '/help', '/help/getting-started', '/help/connect', '/help/security', '/help/security/revoke', '/help/security/model', '/help/security/source', '/help/ai-access', '/help/troubleshooting',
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

test('security hub links to distinct resources and revocation uses real illustrations',()=>{
    const hub=renderHelpPage('/help/security').html;
    for (const route of ['/help/security/revoke','/help/security/model','/help/security/source','/about']) assert.ok(hub.includes(`href="${route}"`));
    const guide=renderHelpPage('/help/security/revoke').html;
    for (const text of ['Settings','telegram-settings.webp','telegram-active-sessions.webp','telegram-terminate-session.webp','does not prove']) assert.ok(guide.includes(text),text);
    const source=renderHelpPage('/help/security/source').html;
    assert.match(source, /before connecting Telegram/);
    assert.match(source, /does not prove which executable code/);
});


test('security model explains distribution, local authorization and remaining risks', () => {
    const html = renderHelpPage('/help/security/model').html;
    assert.ok(html.indexOf('telegram-delivery-diagram') < html.indexOf('Runtime communication model'));
    for (const text of ['Code delivery', 'does not transfer your Telegram session', 'Results returned to AI can leave the browser', 'malicious delivered JavaScript', 'href="/help/security/revoke"']) assert.ok(html.includes(text), text);
    for (const text of ['telegram-delivery-wide', 'telegram-delivery-mobile', 'Your laptop', 'Your phone', "Another user's", 'Your devices', 'Another person', 'Local authorization keys, if connected']) assert.ok(html.includes(text), text);
    assert.match(html, /role="img" aria-label="One website delivers code separately/);
    assert.match(html, /<details><summary>Runtime communication model/);
});
