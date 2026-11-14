import {readFile} from 'node:fs/promises';
import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import Delivery from '../../../src/Server/Delivery.mjs';
const readFixture = (url, ...args) => ['/web/favicon.ico','/node_modules/@mtcute/wasm/mtcute.wasm','/node_modules/@mtcute/wasm/mtcute-simd.wasm'].some(path=>url.pathname.endsWith(path)) ? Promise.resolve(Buffer.from('asset')) : readFile(url,...args);
test('Delivery supplies only concrete Resource assets to the public Desk Web host',async()=>{
    let received;
    const service=Delivery({readFile:readFixture,development:{},web:{startProduction:async o=>{received=o;return {close(){}};}},
        assetsModule:{deliveryAssets:async a=>a},render:{perform:async()=>({resultCode:'SUCCESS',content:'<html></html>'})},tmplConfig:{getDefaultLocale:()=>undefined}});
    await service.startDelivery({root:new URL('file:///app/'),environment:{DELIVERY_ORIGIN:'https://desk.test',DELIVERY_PORT:'4321'}});
    const first=/** @type {any} */ (received);
    assert.ok(first.assets.has('/own/application.mjs')); assert.equal(first.publicOrigin,'https://desk.test'); assert.equal(first.port,4321);
    assert.ok(first.assets.has('/own/resource/diagnostics.mjs'));
    assert.ok(first.assets.has('/own/resource/CodeDelivery.mjs'));
    assert.deepEqual(first.document,Buffer.from('<html></html>'));
});
test('Delivery uses the packaged release identity',async t=>{
    const directory=await mkdtemp(join(tmpdir(),'telegram-release-'));
    t.after(()=>rm(directory,{recursive:true,force:true}));
    const release='a'.repeat(40)+'-1-1';
    await writeFile(join(directory,'release.json'),JSON.stringify({application:'pde-desk-telegram',release}));
    let received;
    const service=Delivery({readFile:readFixture,development:{},web:{startProduction:async options=>{received=options;return {close(){}};}},
        assetsModule:{deliveryAssets:async assets=>assets},render:{perform:async()=>({resultCode:'SUCCESS',content:'<html></html>'})},tmplConfig:{getDefaultLocale:()=>undefined}});
    await service.startDelivery({root:pathToFileURL(directory+'/'),environment:{DELIVERY_ORIGIN:'https://desk.test'}});
    const second=/** @type {any} */ (received);
    assert.equal(second.release,release);
    assert.deepEqual(second.document,Buffer.from('<html></html>'));
});
