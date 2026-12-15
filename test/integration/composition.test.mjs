import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
import Container from '@teqfw/di';
import NamespaceRegistry from '@teqfw/di/node/registry/namespace';

test('Desk CLI plugin configures the TeqFW Web pipeline for web:start', async t => {
    const root = new URL('../../', import.meta.url);
    const appRoot = fileURLToPath(root);
    const rows = await new NamespaceRegistry({fs, path, appRoot}).build();
    assert.equal(rows.filter(row => row.prefix === 'TeqFw_Di_').length, 1);
    const namespaces = rows.map(row => ({prefix: row.prefix, target: pathToFileURL(row.dirAbs + path.sep).href, defaultExt: row.ext}));
    const container = new Container({namespaces, preprocessors: ['Fl32_Cms_Back_Di_Preprocessor$']});
    const dotenv = await container.get('TeqFw_Cfg_Source_DotenvFile$');
    const loader = await container.get('TeqFw_Cfg_Loader$');
    await loader.load([dotenv.create({path: path.join(appRoot, '.env.example'), id: 'desk-env-example'})]);
    const cli = await container.get('TeqFw_Cli_Config$');
    cli.init({applicationRoot: appRoot, cwd: appRoot, argv: [], dotenvPath: undefined, dotenvExplicit: false});

    await (await container.get('Fl32_Cms_Back_Cli_Plugin$')).onStartup();
    const tmplConfig = await container.get('Fl32_Tmpl_Back_Config$');
    const render = await container.get('Fl32_Tmpl_Back_Service_Render_Web$');
    const locale = tmplConfig.getDefaultLocale();
    /** @param {string} name @param {string} route @param {Record<string, any>} [extra] */
    const renderDeskDocument = async(name, route, extra = {}) => {
        const rendered = await render.perform({name, pkg: '@flancer32/pde-desk-app-web',
            locales: {user: locale, app: locale}, data: {deskName:'Telegram Desk', documentTitle:name === 'index.html' ? 'Telegram Desk · PDE' : name === 'public-document.html' ? 'Telegram Desk · Telegram Desk' : name === 'resource-document.html' ? 'Telegram Desk · Telegram Account' : 'Help · Telegram Desk Help', currentRoute:route, resourceEntryPoint:'/account', brandHref:'/', resourceLabel:'Telegram account', ...extra}});
        assert.equal(rendered.resultCode, 'SUCCESS');
        return rendered.content;
    };

    await (await container.get('Pde_Desk_Telegram_Cli_Plugin$')).onStartup();
    const runtime = await container.get('TeqFw_Web_Back_Config_Runtime__Factory$');
    runtime.configure({host: '127.0.0.1', port: 0, type: 'http'});
    runtime.freeze();
    const server = await container.get('TeqFw_Web_Back_Server$');
    t.after(() => server.stop());
    await server.start();
    const address = server.getInstance().address();
    assert.ok(address && typeof address !== 'string');
    const origin = `http://127.0.0.1:${address.port}`;

    const rootPage = await fetch(origin);
    assert.equal(rootPage.status, 200);
    const rootMarkup = await rootPage.text();
    const styles = [...rootMarkup.matchAll(/<style>([\s\S]*?)<\/style>/g)];
    assert.equal(styles.length, 3, 'public landing includes the critical canvas, shared and application styles inline');
    assert.doesNotMatch(rootMarkup, /<link rel="stylesheet"/);
    const policy = rootPage.headers.get('content-security-policy') ?? '';
    for (const [,css] of styles) assert.ok(policy.includes(`'sha256-${createHash('sha256').update(css).digest('base64')}'`));
    assert.doesNotMatch(policy, /unsafe-inline/);
    assert.match(rootMarkup, /Let your AI work with your Telegram\. Stay in control of access\./);
    assert.match(rootMarkup, /Personal Digital Embassy/);
    assert.match(rootMarkup, /Your Telegram credentials stay in your browser/);
    assert.match(rootMarkup, /class="telegram-diagram"[^>]+role="img" aria-labelledby="diagram-title diagram-desc"/);
    assert.match(rootMarkup, /M207 42 V73 H120 V109 M116 104 L120 109 L124 104/);
    assert.match(rootMarkup, /<title id="diagram-title">Your AI, your Office and Telegram Desk<\/title>/);
    for (const label of ['You','Your AI','via PDE Gate','Your browser','Your Office','Telegram Desk','Your credentials','Control','Telegram'])
        assert.ok(rootMarkup.includes(`>${label}</text>`), `diagram includes ${label}`);
    assert.match(rootMarkup, /Your personal Office connects your AI to your digital resources through specialized Desks/);
    assert.match(rootMarkup, /existing Telegram account, not a bot account/);
    assert.match(rootMarkup, /class="desk-public telegram-home"/);
    assert.match(rootMarkup, /\.telegram-home-hero \{display:grid;grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/);
    assert.match(rootMarkup, /\.telegram-brand-name \{display:inline-block/);
    assert.match(rootMarkup, /\.telegram-home-hero \.telegram-eyebrow \{display:inline-block/);
    assert.match(rootMarkup, /\.telegram-diagram \{display:block;width:100%;height:auto/);
    assert.match(rootMarkup, /\.telegram-example-grid article \{display:flex;flex-direction:column/);
    assert.match(rootMarkup, /\.telegram-example-grid h3 \{min-height:2\.7em/);
    assert.match(rootMarkup, /\.telegram-example-grid article>a:first-child \{display:block;width:100%;min-height:0/);
    assert.match(rootMarkup, /\.telegram-example-grid figcaption \{min-height:3\.2em/);
    assert.match(rootMarkup, /\.telegram-example-grid article>p:last-child \{margin-top:auto\}/);
    assert.match(rootMarkup, /\.telegram-principle h2 \{max-width:none/);
    assert.match(rootMarkup, /\.telegram-principle p \{max-width:none\}/);
    assert.match(rootMarkup, /\.telegram-diagram \.diagram-telegram \{fill:#087cae;stroke:#075b85\}/);
    assert.match(rootMarkup, /delegate capabilities/i);
    for (const principle of ['Define access','Observe activity','Withdraw access']) assert.ok(rootMarkup.includes(`<h3>${principle}</h3>`));
    assert.match(rootMarkup, /all 11 currently supported operations are selected by default/);
    assert.match(rootMarkup, /does not give AI access or change existing AI permissions/);
    assert.match(rootMarkup, /records are limited and incomplete/);
    assert.match(rootMarkup, /does not undo completed work or necessarily stop an operation already underway/);
    assert.match(rootMarkup, /Invitation-only experiment/);
    assert.doesNotMatch(rootMarkup, /<main id="resource-app"|<script[^>]*(?:resource-entry|desk-entry)\.mjs|<script type="importmap"|Starting the Telegram Resource/);
    for (const image of [
        'https://pde.network/assets/examples/parallel-conversations/read.webp',
        'https://pde.network/assets/examples/agent-notifications/telegram-notifications.webp',
        'https://pde.network/assets/examples/multilingual-publishing/03-publishing.webp',
    ]) {
        assert.ok(rootMarkup.includes(image), image);
        assert.ok(rootMarkup.includes(`<a href="${image}"><img src="${image}"`), `original image is linked: ${image}`);
    }
    const exampleMarkup = rootMarkup.match(/<section class="telegram-examples"[\s\S]*?<\/section>/)?.[0] ?? '';
    assert.equal((exampleMarkup.match(/<article\b/g) ?? []).length, 3);
    assert.equal((exampleMarkup.match(/<img[^>]+alt="[^"]+"[^>]+loading="lazy"/g) ?? []).length, 3);
    assert.match(rootMarkup, /\.telegram-example-grid img \{display:block;width:100%;height:100%;object-fit:contain/);
    assert.doesNotMatch(rootMarkup, /aspect-ratio:16\/10|object-fit:cover|max-height:22rem/);
    assert.match(rootMarkup, /ChatGPT reading test messages and comparing three proposals/);
    assert.match(rootMarkup, /Codex reports its own progress and readiness/);
    assert.match(rootMarkup, /Claude confirms three successful publications/);
    assert.doesNotMatch(rootMarkup, /mock Telegram conversations|agent notice important updates/i);
    assert.match(policy, /img-src 'self' https:\/\/pde\.network/);
    assert.match(rootMarkup, /href="\/account"/);
    assert.doesNotMatch(rootMarkup, /href="\/telegram"/);
    assert.match(rootMarkup, /href="\/help\/getting-started"/);
    assert.match(rootMarkup, /class="telegram-ai-access-link" href="\/pde\/access">AI Access/);
    assert.match(rootMarkup, /body:not\(\[data-desk-context="pde"\]\) \.desk-nav-pde \{display:grid\}/);
    assert.match(rootMarkup, /<footer[\s\S]*href="\/legal">Legal<\/a><a href="\/contacts">Contacts<\/a>/);
    const rootNav = rootMarkup.match(/<nav aria-label="Desk pages">([\s\S]*?)<\/nav>/)?.[1] ?? '';
    assert.equal((rootNav.match(/href="\/account"/g) ?? []).length, 1, 'Telegram account has one menu entry');
    assert.doesNotMatch(rootNav, /href="\/(?:legal|contacts)"/);
    assert.doesNotMatch(rootMarkup, /desk-entry\.mjs|pde-pages-template/);
    assert.match(rootMarkup, /href="\/account"/);

    for (let reload = 0; reload < 2; reload++) {
        const page = await fetch(`${origin}/`);
        assert.equal(page.status, 200);
        assert.match(await page.text(), /Let your AI work with your Telegram/);
    }
    const accountPage = await fetch(`${origin}/account`);
    assert.equal(accountPage.status, 200);
    const accountMarkup = await accountPage.text();
    assert.match(accountMarkup, /<a class="desk-brand" href="\/"/);
    assert.match(accountMarkup, /id="resource-app"/);
    assert.match(accountMarkup, /resource-entry\.mjs/);
    assert.match(accountMarkup, /Starting the Telegram Resource/);
    assert.match(accountMarkup, /@mtcute\/web/);
    assert.doesNotMatch(accountMarkup, /telegram-example-grid|Request an invitation/);
    assert.match(accountPage.headers.get('content-security-policy') ?? '', /img-src 'self'(?:;|$)/);
    const accountReload = await fetch(`${origin}/account`);
    assert.equal(accountReload.status, 200);
    assert.equal(await accountReload.text(), accountMarkup, 'account reload serves the same Resource entry document');

    const sharedLayoutFallback = await render.perform({name:'index.html', pkg:'@flancer32/pde-desk-app-web',
        locales:{user:locale,app:locale}, data:{deskName:'Other Desk',resourceEntryPoint:'/resource',resourceLabel:'Resource'}});
    assert.equal(sharedLayoutFallback.resultCode, 'SUCCESS');
    assert.match(sharedLayoutFallback.content, /class="desk-brand" href="\/resource"/,
        'hosts without a brand override retain the resource entry point as their brand destination');

    let markup, pdePage;
    for (const route of ['/pde/overview', '/pde/access', '/pde/connections', '/pde/activity', '/pde/installation']) {
        const page = await fetch(`${origin}${route}`);
        assert.equal(page.status, 200, route);
        const body = await page.text();
        assert.match(body, /<a class="desk-brand" href="\/"/);
        assert.match(body, /href="\/help">Help<\/a>/, `${route} has a direct contextual help link`);
        assert.equal(body, await renderDeskDocument('index.html', route, {pageContext:'pde'}), route);
        assert.match(body, /<template id="pde-pages-template">/);
        if (route === '/pde/access') {markup = body; pdePage = page;}
    }
    assert.match(markup, /"@mtcute\/web":"\/own\/vendor\/Mtcute\.mjs"/);
    assert.match(markup, /<template id="pde-pages-template">/);
    for (const route of ['/pde/overview', '/pde/access', '/pde/connections', '/pde/activity', '/pde/installation'])
        assert.match(markup, new RegExp(`<section[^>]*data-pde-page="${route}"`), route);
    assert.match(pdePage.headers.get('content-security-policy'), /script-src.*sha256-/);
    assert.match(pdePage.headers.get('content-security-policy'), /(?:^|;\s*)worker-src 'self'(?:;|$)/);
    assert.match(pdePage.headers.get('content-security-policy'), /connect-src 'self' wss:\/\/pluto\.web\.telegram\.org/);

    const bridgePage = await fetch(`${origin}/pde/bridge`);
    assert.equal(bridgePage.status, 200);
    const bridgeMarkup = await bridgePage.text();
    assert.match(bridgeMarkup, /"@mtcute\/web":"\/own\/vendor\/Mtcute\.mjs"/);
    assert.match(bridgeMarkup, /"@mtcute\/wasm":"\/vendor\/mtcute\/index\.js"/);
    assert.match(bridgeMarkup, /<script type="module" src="\/pde\/desk\/desk-entry\.mjs"><\/script>/);
    assert.doesNotMatch(bridgeMarkup, /pde-pages-template|id="desk-app"|data-pde-page=/);
    assert.match(bridgePage.headers.get('content-security-policy'), /script-src.*sha256-/);

    for (const route of ['/legal','/contacts']) {
        const page=await fetch(`${origin}${route}`);
        assert.equal(page.status,200,route);
        const html=await page.text();
        assert.match(html,/class="desk-brand" href="\/"/);
        assert.match(html,/SIA F\. Lancer/);
        assert.match(html,/company\.lursoft\.lv\/lv\/f-lancer\/40103303120/);
        assert.doesNotMatch(html,/desk-entry\.mjs|resource-entry\.mjs|pde-pages-template/);
        assert.match(html,/href="\/legal"/);assert.match(html,/href="\/contacts"/);
        if (route === '/contacts') assert.match(html,/alex@wiredgeese\.com/);
    }
    const icon=await fetch(`${origin}/pde/desk/img/teqcms.ico`);
    assert.equal(icon.status,200);assert.match(icon.headers.get('content-type'),/image\/(?:x-icon|vnd\.microsoft\.icon)/);
    assert.equal((await fetch(`${origin}/telegram`)).status,404,'the redundant Telegram-prefixed route is removed');
    assert.match(rootMarkup, /<style>[\s\S]*\.desk-header[\s\S]*<\/style>/);

    const helpIndex = await fetch(`${origin}/help`);
    assert.equal(helpIndex.status, 200);
    assert.match(await helpIndex.text(), /Getting started/);

    for (const route of ['/help/getting-started', '/help/connect', '/help/ai-access', '/help/troubleshooting']) {
        const help = await fetch(`${origin}${route}`);
        assert.equal(help.status, 200);
        assert.match(help.headers.get('content-type'), /text\/html/);
        const helpMarkup = await help.text();
        assert.match(helpMarkup,/class="desk-brand" href="\/"/);
        assert.match(helpMarkup, /<main class="desk-public">/);
        assert.match(helpMarkup, /href="\/pde\/(access|installation|connections|activity)"/);
        assert.doesNotMatch(helpMarkup, /desk-entry\.mjs|resource-entry\.mjs/);
    }

    const deskEntry = await fetch(`${origin}/pde/desk/desk-entry.mjs`);
    assert.equal(deskEntry.status, 200);
    assert.match(deskEntry.headers.get('content-type'), /javascript/);
    const deskRoutes = await fetch(`${origin}/pde/src/Routes.mjs`);
    assert.equal(deskRoutes.status, 200);
    assert.match(deskRoutes.headers.get('content-type'), /javascript/);
    assert.match(await deskRoutes.text(), /PDE_ADMIN_ROUTE/);
    const deskStyles = await fetch(`${origin}/pde/desk/desk.css`);
    assert.equal(deskStyles.status, 200);
    assert.match(deskStyles.headers.get('content-type'), /text\/css/);
    assert.equal(deskStyles.headers.get('cache-control'), 'no-store');
    for (const name of ['bg-light.webp', 'bg-dark.webp']) {
        const deskBackground = await fetch(`${origin}/pde/desk/img/${name}`);
        assert.equal(deskBackground.status, 200);
        assert.match(deskBackground.headers.get('content-type'), /image\/webp/);
        assert.equal(deskBackground.headers.get('cache-control'), 'public, max-age=3600');
        assert.equal(Buffer.from(await deskBackground.arrayBuffer()).toString('ascii', 0, 4), 'RIFF');
    }
    const logPolicy = await fetch(`${origin}/pde/desk/log-policy.mjs`);
    assert.equal(logPolicy.status, 200);
    assert.match(logPolicy.headers.get('content-type'), /javascript/);
    assert.match(await logPolicy.text(), /^export default /);

    const application = await fetch(`${origin}/own/app/application.mjs`);
    assert.equal(application.status, 200);
    assert.match(application.headers.get('content-type'), /javascript/);
    const applicationMarkup = await application.text();
    assert.match(applicationMarkup, /resourcePresentation/);
    assert.match(applicationMarkup, /Telegram account/);
    assert.match(applicationMarkup, /createSetup/);
    const wasmLoader = await fetch(`${origin}/vendor/mtcute/index.js`);
    assert.equal(wasmLoader.status, 200);
    assert.match(await wasmLoader.text(), /mtcute\.wasm/);
    const wasm = await fetch(`${origin}/vendor/mtcute/mtcute.wasm`);
    assert.equal(wasm.status, 200);
    assert.equal(Buffer.from(await wasm.arrayBuffer()).toString('hex', 0, 4), '0061736d');
    const mtcute = await fetch(`${origin}/own/vendor/Mtcute.mjs`);
    assert.equal(mtcute.status, 200);
    assert.match(await mtcute.text(), /MtPeerNotFoundError/);

    const release = await fetch(`${origin}/.well-known/pde-release`);
    assert.deepEqual(await release.json(), {application: 'pde-desk-telegram', release: 'unpackaged'});

    const manifestResponse = await fetch(`${origin}/own/manifest.webmanifest`);
    assert.equal(manifestResponse.status, 200);
    const manifest = await manifestResponse.json();
    assert.equal(manifest.id, '/');
    assert.equal(manifest.start_url, '/');
    assert.equal(manifest.scope, '/');
});
