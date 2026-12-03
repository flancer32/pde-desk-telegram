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
    `--user-data-dir=${profile}`,'--virtual-time-budget=5000','--dump-dom',`http://127.0.0.1:${address.port}/__harness/index.html`,
],{stdio:['ignore','pipe','pipe']});
const stdout = [], stderr = [];
child.stdout.on('data',value => stdout.push(value));
child.stderr.on('data',value => stderr.push(value));
const timeout = setTimeout(() => child.kill('SIGKILL'),15000);
let status;
try {status = await new Promise((resolve,reject) => {
    child.once('error',reject);
    child.once('close',(code,signal) => resolve({code,signal}));
});} finally {
    clearTimeout(timeout);
    await new Promise(resolve => server.close(() => resolve()));
    await rm(profile,{recursive:true,force:true});
}
const browserOutput = Buffer.concat(stdout).toString('utf8');
const browserErrors = Buffer.concat(stderr).toString('utf8');
assert.equal(status.code,0,`${status.signal ?? 'Chromium exited'}\n${browserErrors}`);
assert.match(browserOutput,/PASS browser Resource composition, eleven Operations and complete Default Exposition, unavailable-session refusal, synthetic identity\/peer read, acknowledged effect, shared Session read\/effect over native BroadcastChannel, and standalone\/embedded owner-local Policy editing with non-owner refusal/,`${browserOutput}\n${browserErrors}\n404 paths: ${missing.join(', ')}`);
const version = spawnSync(chromium,['--version'],{encoding:'utf8',timeout:10000});
console.log(`PASS: ${version.stdout.trim()} loaded the actual Browser Resource modules with synthetic mtcute responses; no Telegram network was used.`);
