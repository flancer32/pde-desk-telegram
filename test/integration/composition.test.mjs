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
    let rendered;
    const render={async perform(options) {
        const result=await renderer.perform(options);
        result.content+='\n<!-- rendered TeqTmpl document marker -->';
        rendered=result.content;
        return result;
    }};
    const service=Delivery({
        web:await container.get('Pde_Desk_Web_ProductionHost$'),
        development:await container.get('Pde_Desk_Web_DevelopmentHost$'),
        assetsModule:await container.get('Pde_Desk_Web_Assets$'),
        readFile:fs.readFile,
        render,
        tmplConfig:await container.get('Fl32_Tmpl_Back_Config$'),
    });
    const host=await service.startDelivery({root,environment});
    try {
        const response=await fetch(host.origin+'/');
        assert.equal(response.status,200,'Desk document');
        const delivered=Buffer.from(await response.arrayBuffer());
        assert.deepEqual(delivered,Buffer.from(rendered));
        const renderedHtml=/** @type {any} */ (rendered);
        assert.match(rendered,/<title>Telegram Desk<\/title>/,'the Telegram adaptation is rendered');
        assert.match(rendered,/<link rel="manifest" href="\/manifest\.webmanifest">/,'Telegram supplies its PWA metadata through the template adaptation');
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
        for (const route of ['/','/about','/dashboard','/connect','/settings','/monitor']) {
            const page=await fetch(host.origin+route);
            assert.equal(page.status,200,route);
            assert.deepEqual(Buffer.from(await page.arrayBuffer()),delivered,route);
        }
        const head=await fetch(host.origin+'/dashboard',{method:'HEAD'});
        assert.equal(head.status,200);
        assert.equal(head.headers.get('content-length'),String(delivered.length));
        assert.equal((await head.arrayBuffer()).byteLength,0);
        assert.equal((await fetch(host.origin+'/desk-entry.mjs')).status,200,'Desk entry module');
        assert.equal((await fetch(host.origin+'/capabilities.mjs')).status,200,'bounded owner-side capabilities');
        const lifecycleModule=await fetch(host.origin+'/document-lifecycle.mjs');
        assert.equal(lifecycleModule.status,200,'shared Desk document lifecycle module');
        assert.equal(lifecycleModule.headers.get('content-type'),'text/javascript; charset=utf-8');
        assert.equal((await fetch(host.origin+'/desk.css')).headers.get('content-type'),'text/css; charset=utf-8');
        assert.equal((await fetch(host.origin+'/application.css')).headers.get('content-type'),'text/css; charset=utf-8');
        assert.equal((await fetch(host.origin+'/application-mark.png')).headers.get('content-type'),'image/png');
        const manifestResponse=await fetch(host.origin+'/manifest.webmanifest');
        assert.equal(manifestResponse.headers.get('content-type'),'application/manifest+json; charset=utf-8');
        const manifest=await manifestResponse.json();
        assert.equal(manifest.id,'/');
        assert.equal(manifest.start_url,'/about');
        assert.equal(manifest.scope,'/');
        assert.equal(manifest.display,'standalone');
        assert.equal(manifest.name,'Telegram Desk');
        assert.equal(manifest.short_name,'Telegram');
        assert.equal(manifest.theme_color,'#174b73');
        assert.equal(manifest.background_color,'#f5f7fa');
        for (const route of ['/about','/dashboard','/connect','/settings','/monitor'])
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
        for (const route of ['/resource-application.mjs','/resource.mjs','/definition.mjs','/resource/Adapter.mjs','/resource/Session.mjs',
            '/resource/Setup.mjs','/resource/connect.mjs','/resource/preferences.mjs','/resource/authorization.mjs','/resource/QrCode.mjs','/resource/CodeDelivery.mjs','/resource/diagnostics.mjs','/resource/Mtcute.mjs','/resource/Wasm.mjs'])
            assert.equal((await fetch(host.origin+route)).status,200,route);
        const wasm=await fetch(host.origin+'/resource/mtcute.wasm');
        assert.equal(wasm.headers.get('content-type'),'application/wasm');
        assert.equal(Buffer.from(await wasm.arrayBuffer()).toString('hex',0,4),'0061736d');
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
