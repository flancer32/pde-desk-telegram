import test from 'node:test';
import assert from 'node:assert/strict';
import {HELP_PAGES, HELP_ROUTES, renderHelpPage} from '../../web/app/help.mjs';

test('shared PDE routes and contextual help routes are complete', () => {
    assert.deepEqual(HELP_ROUTES, [
        '/help', '/help/getting-started', '/help/connect', '/help/ai-access', '/help/troubleshooting',
    ]);
    assert.deepEqual(Object.keys(HELP_PAGES), HELP_ROUTES);
});

test('each help page renders the approved local links and English content', () => {
    for (const route of HELP_ROUTES) {
        const page = renderHelpPage(route);
        assert.equal(page.route, route);
        assert.ok(page.heading);
        if (route !== '/help') assert.match(page.html, /href="\/pde\/(access|installation|connections|activity)"/);
        assert.match(page.html, /href="\/help\/(getting-started|connect|ai-access|troubleshooting)"/);
    }
});

test('Telegram setup and operation help describe the current owner-controlled route', () => {
    const gettingStarted = renderHelpPage('/help/getting-started').html;
    assert.match(gettingStarted, /href="\/account"/);
    assert.doesNotMatch(gettingStarted, /href="\/"[^>]*>Telegram account/);
    assert.match(gettingStarted, /Resources and Desks → Add Desk/);
    assert.match(gettingStarted, /origin \(scheme and host\) from the browser address bar/);

    const connect = renderHelpPage('/help/connect').html;
    assert.match(connect, /origin \(scheme and host\) from the browser address bar/);
    assert.doesNotMatch(connect, /Installation.*copy the Desk address/);

    const access = renderHelpPage('/help/ai-access').html;
    assert.match(access, /new attachment initially defaults to all eleven operations/);
    assert.match(access, /select the Office, then choose the AI under Policy/);
    assert.match(access, /Review changes/);
    assert.match(access, /New Consumer Policies use the saved Default policy/);
    assert.match(access, /existing Policies, including empty ones, remain unchanged/);
    assert.doesNotMatch(access, /A new enrollment starts with all eleven operations/);
});

test('unknown help routes are rejected without producing a page', () => {
    assert.throws(() => renderHelpPage('/help/unknown'), /Unknown help route/);
});
