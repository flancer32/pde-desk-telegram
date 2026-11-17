import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {createHash} from 'node:crypto';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import Container from '@teqfw/di';
import NamespaceRegistry from '@teqfw/di/node/registry/namespace';
import Delivery from '../../src/Server/Delivery.mjs';

async function verifyDelivery(environment) {
    const root=new URL('../../',import.meta.url);
    const rows=await new NamespaceRegistry({fs,path,appRoot:fileURLToPath(root)}).build();
    assert.equal(rows.filter(row=>row.prefix==='TeqFw_Di_').length,1);
    const namespaces=rows.map(row=>({prefix:row.prefix,target:pathToFileURL(row.dirAbs+path.sep).href,defaultExt:row.ext}));
    const container=new Container({namespaces,preprocessors:['Pde_Desk_Telegram_Di_Preprocessor$','Fl32_Cms_Back_Di_Preprocessor$']});
    const cli=await container.get('TeqFw_Cli_Config$');
    cli.init({applicationRoot:fileURLToPath(root),cwd:fileURLToPath(root),argv:[],dotenvPath:undefined,dotenvExplicit:false});
    await (await container.get('Fl32_Cms_Back_Cli_Plugin$')).onStartup();
    await (await container.get('Pde_Desk_Telegram_Cli_Plugin$')).onStartup();
    const renderer=await container.get('Fl32_Tmpl_Back_Service_Render_Web$');
    /** @type {string | undefined} */ let rendered;
    const render={async perform(options) {
        const result=await renderer.perform(options);
        result.content+='\n<!-- rendered TeqTmpl document marker -->';
        rendered=result.content;
        return result;
    }};
    const service=Delivery({
        web:await container.get('Pde_Desk_Web_ProductionHost$'),
        development:await container.get('Pde_Desk_Web_DevelopmentHost$'),
        readFile:fs.readFile,
        render,
        tmplConfig:await container.get('Fl32_Tmpl_Back_Config$'),
        staticHandler:await container.get('TeqFw_Web_Back_Handler_Static$'),
        sourceFactory:await container.get('TeqFw_Web_Back_Dto_Source__Factory$'),
        fileURLToPath,
    });
    const host=await service.startDelivery({root,environment});
    try {
        const response=await fetch(host.origin+'/');
        assert.equal(response.status,200,'Desk document');
        const delivered=Buffer.from(await response.arrayBuffer());
        assert.ok(typeof rendered === 'string','the template was rendered');
        assert.deepEqual(delivered,Buffer.from(rendered));
        const renderedHtml=rendered;
        assert.match(rendered,/<title>Telegram Desk<\/title>/,'the Telegram adaptation is rendered');
        assert.equal((rendered.match(/<link rel="manifest" href="\/own\/manifest\.webmanifest">/g) ?? []).length,1,
            'the shared Desk Web document supplies one application-owned PWA manifest link');
        assert.match(rendered,/<script type="importmap">\{"imports":\{"@mtcute\/wasm":"\/vendor\/mtcute\/index\.js"\}\}<\/script>/,
            'Telegram supplies its WASM mapping');
        assert.doesNotMatch(rendered,/href="\/manifest\.webmanifest"|"@teqfw\/di":"\/di\/esm\.js"|"@mtcute\/wasm":"\/resource\/Wasm\.mjs"/,
            'the rendered document has no legacy root-level resource paths');
        assert.match(rendered,/<main id="desk-app" hidden><\/main>/,'the shared document provides only an empty Resource mount');
        assert.doesNotMatch(rendered,/<nav|data-route-view|data-desk-route|<form|<textarea|Dashboard|Settings/,
            'the shared document contains no generic route UI or administrative controls');
        assert.match(rendered,/<main id="desk-owner-view" hidden/,'the shared owner view is delivered');
        assert.match(rendered,/__pdeDeskOwner = \(state, runtimeId\)/,'the shared verified owner handoff is delivered');
        assert.match(rendered,/ownerStatus\.textContent = `Desk Runtime Owner/,'verified ownership can be presented');
        assert.match(rendered,/owner\.hidden = false;[\s\S]*?loading\.hidden = true;/,
            'the verified Runtime Owner transitions to the limited view');
        assert.match(rendered,/desk-presentation-failure" role="alert" tabindex="-1" hidden><\/p>/,
            'the shared late-failure alert is delivered');
        assert.ok(renderedHtml.indexOf('id="desk-presentation-failure"') > renderedHtml.indexOf('</main>\n'),
            'the late-failure alert is outside the Resource mount container');
        assert.match(delivered.toString('utf8'),/rendered TeqTmpl document marker/,
            'the Web pipeline returns the exact result handed off by TeqTmpl');
        const csp=response.headers.get('content-security-policy');
        assert.match(csp,/script-src.*sha256-/);
        assert.match(csp,/script-src 'self' 'wasm-unsafe-eval' .*sha256-/);
        for (const host of ['pluto','venus','aurora','vesta','flora'])
            assert.ok(csp.includes(`wss://${host}.web.telegram.org`),`CSP authorizes the mtcute ${host} WebSocket`);
        assert.match(csp,/connect-src 'self' wss:\/\/pluto\.web\.telegram\.org/);
        assert.match(csp,/style-src 'self'; img-src 'self'; manifest-src 'self'/);
        assert.match(csp,/frame-ancestors 'none'; base-uri 'none'; form-action 'none'/);
        assert.doesNotMatch(csp,/'unsafe-eval'|\*\.web\.telegram\.org/);
        assert.match(csp,/manifest-src 'self'/);
        for (const [,attributes,content] of renderedHtml.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi)) {
            if (/\bsrc\s*=/i.test(attributes)) continue;
            const hash=createHash('sha256').update(Buffer.from(content,'utf8')).digest('base64');
            assert.ok(csp.includes(`'sha256-${hash}'`),`CSP authorizes inline script ${hash}`);
        }
        for (const route of ['/','/pde/about','/pde/dashboard','/pde/connect','/pde/settings','/pde/monitor']) {
            const page=await fetch(host.origin+route);
            assert.equal(page.status,200,route);
            assert.deepEqual(Buffer.from(await page.arrayBuffer()),delivered,route);
        }
        const head=await fetch(host.origin+'/pde/dashboard',{method:'HEAD'});
        assert.equal(head.status,200);
        assert.equal(head.headers.get('content-length'),String(delivered.length));
        assert.equal((await head.arrayBuffer()).byteLength,0);
        assert.equal((await fetch(host.origin+'/pde/desk/desk-entry.mjs')).status,200,'Desk entry module');
        const deskModule=await fetch(host.origin+'/pde/desk/desk.mjs');
        assert.equal(deskModule.status,200,'Desk runtime module');
        assert.match(await deskModule.text(),/from ['\"]\/pde\/desk\/di\/esm\.js['\"]/,
            'Desk runtime imports its DI module directly');
        assert.equal((await fetch(host.origin+'/pde/desk/di/esm.js')).status,200,'Desk DI module');
        assert.equal((await fetch(host.origin+'/pde/desk/capabilities.mjs')).status,200,'bounded owner-side capabilities');
        const lifecycleModule=await fetch(host.origin+'/pde/desk/document-lifecycle.mjs');
        assert.equal(lifecycleModule.status,200,'shared Desk document lifecycle module');
        assert.equal(lifecycleModule.headers.get('content-type'),'text/javascript; charset=utf-8');
        assert.equal((await fetch(host.origin+'/pde/desk/desk.css')).headers.get('content-type'),'text/css; charset=utf-8');
        const applicationCss=await fetch(host.origin+'/own/assets/application.css');
        assert.equal(applicationCss.status,200,'application stylesheet is served from its web source');
        assert.equal(applicationCss.headers.get('content-type'),'text/css; charset=utf-8');
        const telegramApplication=await fetch(host.origin+'/own/application.mjs');
        assert.equal(telegramApplication.status,200,'Telegram Resource entry module');
        const applicationSource=await fetch(host.origin+'/own/app/application.mjs');
        assert.equal(applicationSource.status,200,'application source follows its web directory path');
        assert.equal((await fetch(host.origin+'/own/diagnostics.mjs')).status,404,
            'the browser no longer requests the unpublished root diagnostics path');
        assert.equal((await fetch(host.origin+'/own/assets/application-mark.png')).headers.get('content-type'),'image/png');
        const manifestResponse=await fetch(host.origin+'/own/manifest.webmanifest');
        assert.equal(manifestResponse.headers.get('content-type'),'application/manifest+json');
        const manifest=await manifestResponse.json();
        assert.equal(manifest.id,'/');
        assert.equal(manifest.start_url,'/pde/about');
        assert.equal(manifest.scope,'/pde/');
        assert.equal(manifest.display,'standalone');
        assert.equal(manifest.name,'Telegram Desk');
        assert.equal(manifest.short_name,'Telegram');
        assert.equal(manifest.theme_color,'#174b73');
        assert.equal(manifest.background_color,'#f5f7fa');
        for (const route of ['/pde/about','/pde/dashboard','/pde/connect','/pde/settings','/pde/monitor'])
            assert.ok(new URL(route,host.origin).pathname.startsWith(manifest.scope),`${route} is within manifest scope`);
        for (const [icon,size] of manifest.icons.map(icon=>[icon,icon.sizes])) {
            const response=await fetch(new URL(icon.src,host.origin));
            assert.equal(response.headers.get('content-type'),'image/png',icon.src);
            const bytes=Buffer.from(await response.arrayBuffer());
            assert.equal(bytes.toString('hex',0,8),'89504e470d0a1a0a');
            assert.equal(bytes.readUInt32BE(16),Number(size.split('x')[0]),`${icon.src} width`);
            assert.equal(bytes.readUInt32BE(20),Number(size.split('x')[1]),`${icon.src} height`);
        }
        assert.equal((await fetch(host.origin+manifest.start_url)).status,200,'manifest start URL resolves directly');
        for (const route of ['/own/application.mjs','/own/resource.mjs','/own/definition.mjs','/own/app/application.mjs','/own/app/resource.mjs',
            '/own/resource/Adapter.mjs','/own/resource/Session.mjs','/own/resource/Models.mjs','/own/resource/MtcuteClientPort.mjs',
            '/own/app/setup.mjs','/own/app/connect.mjs','/own/app/preferences.mjs','/own/app/authorization.mjs','/own/vendor/QrCode.mjs',
            '/own/app/CodeDelivery.mjs','/own/app/diagnostics.mjs','/own/vendor/Mtcute.mjs','/vendor/mtcute/index.js'])
            assert.equal((await fetch(host.origin+route)).status,200,route);
        const wasmModule=await fetch(host.origin+'/vendor/mtcute/index.js');
        assert.equal(wasmModule.headers.get('content-type'),'application/javascript');
        assert.match(await wasmModule.text(),/mtcute\.wasm/,'the loader resolves sibling binaries from node_modules');
        const wasm=await fetch(host.origin+'/vendor/mtcute/mtcute.wasm');
        assert.equal(wasm.headers.get('content-type'),'application/wasm');
        assert.equal(Buffer.from(await wasm.arrayBuffer()).toString('hex',0,4),'0061736d');
        for (const route of ['/di/esm.js','/resource/Wasm.mjs','/vendor/mtcute/package.json'])
            assert.equal((await fetch(host.origin+route)).status,404,`${route} is no longer required`);
        assert.equal((await fetch(host.origin+'/package.json')).status,404);
        assert.equal((await fetch(host.origin+'/not-approved')).status,404);
    } finally {await host.close();}
}

test('development TeqFW Web pipeline delivers the rendered Telegram adaptation with matching CSP',async()=>{
    await verifyDelivery({PDE_DEVELOPMENT:'1',DELIVERY_HOST:'127.0.0.1',DELIVERY_PORT:'0'});
});

test('production TeqFW Web pipeline delivers the rendered Telegram adaptation with matching CSP',async()=>{
    await verifyDelivery({DELIVERY_HOST:'127.0.0.2',DELIVERY_PORT:'0',DELIVERY_ORIGIN:'https://desk.test'});
});
