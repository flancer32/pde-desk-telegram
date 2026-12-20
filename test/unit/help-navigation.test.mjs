import test from 'node:test';
import assert from 'node:assert/strict';
import {HELP_PAGES, HELP_ROUTES, renderHelpPage} from '../../web/app/help.mjs';

test('shared PDE routes and contextual help routes are complete', () => {
    assert.deepEqual(HELP_ROUTES, [
        '/help', '/help/feedback', '/help/getting-started', '/help/connect', '/help/connect-ai', '/help/security', '/help/security/revoke', '/help/security/model', '/help/security/source', '/help/ai-access', '/help/troubleshooting',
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

test('Telegram and AI help preserve setup, access and trust guidance', () => {
    const gettingStarted = renderHelpPage('/help/getting-started').html;
    assert.match(gettingStarted, /href="\/account"/);
    assert.match(gettingStarted, /href="\/help\/connect"/);
    assert.match(gettingStarted, /href="\/help\/connect-ai"/);
    assert.match(gettingStarted, /does not grant AI access/);
    const connect = renderHelpPage('/help/connect').html;
    assert.match(connect, /href="\/help\/security"/);
    assert.match(connect, /Connect an existing Telegram account to this browser/);
    assert.match(connect, /do not need a PDE account or invitation/);
    const setup = connect.match(/<ol class="telegram-setup-sequence" role="list">([\s\S]*?)<\/ol>/)?.[1] ?? '';
    assert.equal((setup.match(/<li\b/g) ?? []).length, 3);
    for (const heading of ['Get your Telegram API credentials', 'Configure Telegram Desk', 'Connect your Telegram account and verify the connection']) assert.ok(setup.includes(heading), heading);
    assert.match(setup, /https:\/\/core\.telegram\.org\/api\/obtaining_api_id/);
    assert.doesNotMatch(setup, /my\.telegram\.org|API development tools|application form/);
    for (const id of ['telegram-credentials', 'configure-telegram-desk', 'connect-telegram-account']) assert.ok(connect.includes(`id="${id}"`), id);
    assert.equal((setup.match(/class=\"telegram-step-number\"/g) ?? []).length, 3);
    assert.equal((setup.match(/<svg aria-hidden=\"true\" focusable=\"false\"/g) ?? []).length, 3);
    assert.doesNotMatch(setup, /telegram-step-icon/);
    assert.match(connect, /Telegram is connected/);
    for (const detail of ['Telegram application API ID', 'Telegram application API hash', 'Connect Telegram', 'Add Device', 'Link Desktop Device', 'two-step verification']) assert.ok(connect.includes(detail), detail);
    const access = renderHelpPage('/help/ai-access').html;
    assert.match(access, /new attachment initially defaults to all eleven operations/);
    assert.match(access, /existing Policies/);
    assert.match(access, /no per-chat restriction/);
});

test('Office relationship diagram is moved intact and Telegram control disclosures remain', () => {
    const telegram = renderHelpPage('/help/connect').html;
    const ai = renderHelpPage('/help/connect-ai').html;
    assert.doesNotMatch(telegram, /telegram-topology/);
    for (const fragment of ['telegram-topology', 'topology-svg', 'topology-text-alternative', 'Diagram in words:', 'switching accounts closes the previous Office runtime', 'deactivates its Consumer Policies', 'storage context and Office origins']) assert.ok(ai.includes(fragment), fragment);
    for (const fragment of ['restoration enabled', 'Closing that page does not itself disconnect', 'Disconnect Telegram', 'retry cleanup', 'Resetting PDE data', 'keeps Telegram settings and session']) assert.ok(telegram.includes(fragment), fragment);
    for (const fragment of ['all eleven operations', 'four state-changing actions', 'does not prove a live connection or AI authorization', 'href="https://pde.network/docs/office"', 'href="https://pde.network/docs/connect-ai"', 'href="https://pde.network/docs/using-ai"']) assert.ok(ai.includes(fragment), fragment);
    assert.ok(ai.indexOf('all eleven operations') < ai.indexOf('Authorize the AI through Gate'));
    assert.match(renderHelpPage('/help/security').html, /href="\/about">Meet the developer/);
    assert.match(renderHelpPage('/help/connect').html, /does not verify your session/);
    assert.equal((ai.match(/all eleven (?:supported )?operations/g) || []).length, 1);
    assert.equal((ai.match(/<\/section>/g) || []).length, (ai.match(/<section\b/g) || []).length);
});

test('unknown help routes are rejected without producing a page', () => {
    assert.throws(() => renderHelpPage('/help/unknown'), /Unknown help route/);
});

test('help index follows the six task cards and independent routes',()=>{
 const html=renderHelpPage('/help').html;
 for(const path of ['/help/connect','/help/connect-ai','/help/ai-access','/help/security','/help/troubleshooting','/help/feedback']) assert.ok(html.includes(`href="${path}"`));
 assert.equal((html.match(/class="help-task-card"/g)||[]).length,6);
 assert.match(renderHelpPage('/help/security').heading,/Telegram access: risks and control/);
});

test('security hub links to distinct resources and revocation uses real illustrations',()=>{
    const hub=renderHelpPage('/help/security').html;
    for (const route of ['/help/security/revoke','/help/security/model','/help/security/source']) assert.ok(hub.includes(`href="${route}"`));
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

test('Telegram credential screenshots keep approved sources, captions, alt text and section anchors', async () => {
    const {readFile} = await import('node:fs/promises');
    const {resolve} = await import('node:path');
    const {fileURLToPath} = await import('node:url');
    const connect = renderHelpPage('/help/connect').html;
    const credentials = connect.match(/<li id="telegram-credentials">([\s\S]*?)<\/li>/)?.[1] ?? '';
    assert.ok(credentials.indexOf('telegram-credential-copy') < credentials.indexOf('telegram-credential-images'));
    for (const [file, alt, caption] of [
        ['telegram-core-development-tools.webp', 'Telegram API page showing the Development Tools option', 'Select Development Tools'],
        ['telegram-core-api-credentials.webp', 'Telegram API credentials page showing the API ID and API Hash fields', 'Locate your API ID and API Hash'],
    ]) {
        assert.ok(credentials.includes(`src="/own/assets/${file}"`));
        assert.ok(credentials.includes(`href="/own/assets/${file}"`));
        assert.ok(credentials.includes(`alt="${alt}"`));
        assert.ok(credentials.includes(`<figcaption>${caption}</figcaption>`));
        const bytes = await readFile(resolve(fileURLToPath(new URL('../..', import.meta.url)), 'web/assets', file));
        assert.equal(bytes.subarray(0, 4).toString('ascii'), 'RIFF');
        assert.equal(bytes.subarray(8, 12).toString('ascii'), 'WEBP');
    }
    for (const id of ['telegram-credentials', 'configure-telegram-desk', 'connect-telegram-account']) assert.ok(connect.includes(`id="${id}"`));
    for (const file of ['telegram-desk-configure-credentials.webp', 'telegram-desk-scan-qr.webp', 'telegram-mobile-add-device.webp', 'telegram-desk-phone-login.webp', 'telegram-desk-two-step-verification.webp', 'telegram-desk-verified-account.webp', 'telegram-new-login-notification.webp']) {
        assert.ok(connect.includes(`/own/assets/${file}`), file);
        const bytes = await readFile(resolve(fileURLToPath(new URL('../..', import.meta.url)), 'web/assets', file));
        assert.equal(bytes.subarray(8, 12).toString('ascii'), 'WEBP');
    }
    assert.match(connect, /Yes, it's me/);
    assert.match(connect, /Confirm your new login in Telegram/);
    assert.match(connect, /Confirm <strong>Yes, it's me<\/strong> only if you initiated the login and recognize its details/);
    const confirm = await readFile(resolve(fileURLToPath(new URL('../..', import.meta.url)), 'web/assets/telegram-confirm-new-login.webp'));
    assert.equal(confirm.subarray(8, 12).toString('ascii'), 'WEBP');
    assert.match(connect, /<details><summary>Use phone sign-in or two-step verification/);
});

test('feedback offers public forms and private contact with a privacy warning', () => {
 const html = renderHelpPage('/help/feedback').html;
 for (const value of ['bug.yml', 'enhancement.yml', 'question.yml', 'issues and attachments are public', '/contacts', 'login codes', 'Troubleshooting']) assert.ok(html.includes(value), value);
});
