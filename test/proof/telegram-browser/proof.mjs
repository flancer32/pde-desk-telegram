import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {mkdtemp,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {spawn,spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const root = fileURLToPath(new URL('../../../',import.meta.url));
const missing = [];
const server = createServer(async(request,response) => {
    const pathname = new URL(request.url ?? '/', 'http://127.0.0.1').pathname;
    const relative = pathname.startsWith('/own/') ? path.join('web',pathname.slice('/own/'.length))
        : pathname.startsWith('/pde/desk/di/') ? path.join('node_modules/@teqfw/di/dist',pathname.slice('/pde/desk/di/'.length))
        : pathname.startsWith('/vendor/mtcute/') ? path.join('node_modules/@mtcute/wasm',pathname.slice('/vendor/mtcute/'.length))
        : pathname.startsWith('/pde/desk/') ? path.join('node_modules/@flancer32/pde-desk-app-web/web',pathname.slice('/pde/desk/'.length))
        : pathname.startsWith('/__harness/') ? path.join('test/proof/telegram-browser',pathname.slice('/__harness/'.length))
            : undefined;
    if (!relative) {missing.push(pathname); response.writeHead(404).end(); return;}
    try {
        const file = path.resolve(root,relative);
        if (!file.startsWith(root)) {missing.push(pathname); response.writeHead(404).end(); return;}
        const body = await readFile(file);
        const type = /\.(?:mjs|js)$/u.test(file) ? 'text/javascript; charset=utf-8'
            : file.endsWith('.html') ? 'text/html; charset=utf-8' : file.endsWith('.wasm') ? 'application/wasm' : 'application/octet-stream';
        response.writeHead(200,{'Content-Type':type,'Cache-Control':'no-store'}).end(body);
    } catch {missing.push(pathname); response.writeHead(404).end();}
});
await new Promise(resolve => server.listen({port:0,host:'127.0.0.1'},() => resolve()));
const address = server.address();
assert.ok(address && typeof address !== 'string');
const chromium = process.env.CHROMIUM ?? 'chromium';
const profile = await mkdtemp(path.join(tmpdir(),'pde-telegram-chromium-'));
const child = spawn(chromium,[
    '--headless','--no-sandbox','--disable-gpu','--disable-dev-shm-usage',
    `--user-data-dir=${profile}`,'--remote-debugging-port=0',`http://127.0.0.1:${address.port}/__harness/index.html`,
],{stdio:['ignore','pipe','pipe']});
const stderr = [];
child.stdout.resume();
child.stderr.on('data',value => stderr.push(value));
const timeout = setTimeout(() => child.kill('SIGKILL'),20000);
let socket;
let browserOutput='';
try {
    const activePortPath=path.join(profile,'DevToolsActivePort');
    let port;
    for(let attempt=0;attempt<100;attempt++) {
        try {port=Number((await readFile(activePortPath,'utf8')).split('\n')[0]);} catch {}
        if(!port){const match=Buffer.concat(stderr).toString('utf8').match(/DevTools listening on ws:\/\/127\.0\.0\.1:(\d+)/u);if(match)port=Number(match[1]);}
        if(port)break;
        await new Promise(resolve=>setTimeout(resolve,50));
    }
    assert.ok(port,`Chromium DevTools did not start: ${Buffer.concat(stderr).toString('utf8')}`);
    const targets=await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
    const target=targets.find(item=>item.type==='page'&&item.url.startsWith(`http://127.0.0.1:${address.port}/`));
    assert.ok(target?.webSocketDebuggerUrl,'Chromium page target is unavailable');
    socket=new WebSocket(target.webSocketDebuggerUrl);
    await new Promise((resolve,reject)=>{socket.addEventListener('open',resolve,{once:true});socket.addEventListener('error',reject,{once:true});});
    let nextId=0;
    const pending=new Map();
    socket.addEventListener('message',event=>{
        const message=JSON.parse(event.data);
        if(message.id&&pending.has(message.id)){const {resolve,reject}=pending.get(message.id);pending.delete(message.id);message.error?reject(new Error(message.error.message)):resolve(message.result);}
    });
    const send=(method,params={})=>new Promise((resolve,reject)=>{const id=++nextId;pending.set(id,{resolve,reject});socket.send(JSON.stringify({id,method,params}));});
    await send('Runtime.enable');
    const deadline=Date.now()+15000;
    while(Date.now()<deadline) {
        const result=await send('Runtime.evaluate',{expression:"document.querySelector('#result')?.textContent ?? ''",returnByValue:true});
        browserOutput=result.result?.value??'';
        if(browserOutput.startsWith('PASS')||browserOutput.startsWith('FAIL'))break;
        await new Promise(resolve=>setTimeout(resolve,50));
    }
    assert.match(browserOutput,/^(?:PASS|FAIL)/,`Browser proof did not finish before timeout. ${Buffer.concat(stderr).toString('utf8')}`);
    const html=await send('Runtime.evaluate',{expression:'document.documentElement.outerHTML',returnByValue:true});
    browserOutput=html.result?.value??'';
} finally {
    clearTimeout(timeout);
    socket?.close();
    if(child.exitCode===null){child.kill('SIGTERM');await new Promise(resolve=>child.once('close',resolve));}
    await new Promise(resolve => server.close(() => resolve()));
    await rm(profile,{recursive:true,force:true});
}
const browserErrors = Buffer.concat(stderr).toString('utf8');
assert.match(browserOutput,/PASS browser Resource composition, eleven Operations and complete Default Exposition, unavailable-session refusal, synthetic identity\/peer read, acknowledged effect, shared Session read\/effect over native BroadcastChannel, and standalone\/embedded owner-local Policy editing with non-owner refusal/,`${browserOutput}\n${browserErrors}\n404 paths: ${missing.join(', ')}`);
const version = spawnSync(chromium,['--version'],{encoding:'utf8',timeout:10000});
console.log(`PASS: ${version.stdout.trim()} loaded the actual Browser Resource modules with synthetic mtcute responses; no Telegram network was used.`);
