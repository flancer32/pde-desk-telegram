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

test('unknown help routes are rejected without producing a page', () => {
    assert.throws(() => renderHelpPage('/help/unknown'), /Unknown help route/);
});
