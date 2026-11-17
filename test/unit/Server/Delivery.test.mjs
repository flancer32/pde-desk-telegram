import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL,fileURLToPath} from 'node:url';
import Delivery from '../../../src/Server/Delivery.mjs';
test('Delivery registers filesystem sources for browser and installed dependency resources',async()=>{
    let received;
    const sources=[];
    const service=Delivery({readFile:async()=>JSON.stringify({application:'pde-desk-telegram',release:'unpackaged'}),fileURLToPath,
        sourceFactory:{create:value=>value},staticHandler:{init:async value=>sources.push(...value.sources)},development:{},
        web:{startProduction:async o=>{received=o;return {close(){}};}},
        render:{perform:async()=>({resultCode:'SUCCESS',content:'<html></html>'})},tmplConfig:{getDefaultLocale:()=>undefined}});
    await service.startDelivery({root:new URL('file:///app/'),environment:{DELIVERY_ORIGIN:'https://desk.test',DELIVERY_PORT:'4321'}});
    const first=/** @type {any} */ (received);
    assert.equal(first.assets,undefined); assert.equal(first.publicOrigin,'https://desk.test'); assert.equal(first.port,4321);
    assert.deepEqual(sources.map(({prefix})=>prefix),['/own/','/vendor/mtcute/']);
    assert.deepEqual(sources[1].allow,{'.':['index.js','mtcute.wasm','mtcute-simd.wasm']});
    assert.deepEqual(first.document,Buffer.from('<html></html>'));
});
test('Delivery uses the packaged release identity',async t=>{
    const directory=await mkdtemp(join(tmpdir(),'telegram-release-'));
    t.after(()=>rm(directory,{recursive:true,force:true}));
    const release='a'.repeat(40)+'-1-1';
    await writeFile(join(directory,'release.json'),JSON.stringify({application:'pde-desk-telegram',release}));
    let received;
    const service=Delivery({readFile:async()=>JSON.stringify({application:'pde-desk-telegram',release}),fileURLToPath,
        sourceFactory:{create:value=>value},staticHandler:{init:async()=>{}},development:{},
        web:{startProduction:async options=>{received=options;return {close(){}};}},
        render:{perform:async()=>({resultCode:'SUCCESS',content:'<html></html>'})},tmplConfig:{getDefaultLocale:()=>undefined}});
    await service.startDelivery({root:pathToFileURL(directory+'/'),environment:{DELIVERY_ORIGIN:'https://desk.test'}});
    const second=/** @type {any} */ (received);
    assert.equal(second.release,release);
    assert.deepEqual(second.document,Buffer.from('<html></html>'));
});
