import test from 'node:test';
import assert from 'node:assert/strict';
import {DESK_NAVIGATION, HELP_PAGES, HELP_ROUTES, renderHelpPage} from '../../web/app/help.mjs';

test('main navigation keeps the five functional Desk routes and contextual help routes are complete', () => {
    assert.deepEqual(DESK_NAVIGATION.map(([route]) => route), [
        '/pde/about', '/pde/dashboard', '/pde/connect', '/pde/settings', '/pde/monitor',
    ]);
    assert.deepEqual(HELP_ROUTES, [
        '/help/getting-started', '/help/connect', '/help/ai-access', '/help/troubleshooting',
    ]);
    assert.deepEqual(Object.keys(HELP_PAGES), HELP_ROUTES);
});

test('each help page renders the approved local links and English content', () => {
    for (const route of HELP_ROUTES) {
        const page = renderHelpPage(route);
        assert.equal(page.route, route);
        assert.match(page.html, /<h1>Telegram Desk user help<\/h1>/);
        assert.match(page.html, /href="\/pde\/(settings|connect|monitor)"/);
        assert.match(page.html, /href="\/help\/(getting-started|connect|ai-access|troubleshooting)"/);
        assert.match(page.html, /<main class="telegram-help">/);
    }
});

test('unknown help routes are rejected without producing a page', () => {
    assert.throws(() => renderHelpPage('/help/unknown'), /Unknown help route/);
});
