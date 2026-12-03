import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {renderHelpDocument} from '../../../../web/app/help.mjs';
const root = fileURLToPath(new URL('../../../../', import.meta.url));
const fixtureRoot = fileURLToPath(new URL('./', import.meta.url));
const server = createServer(async(request,response) => {
    const pathname = new URL(request.url ?? '/', 'http://127.0.0.1').pathname;
    if (pathname === '/__viewport') { console.log(`VIEWPORT ${request.url}`); return response.writeHead(204).end(); }
    if (pathname.startsWith('/help/')) { try { return response.writeHead(200, {'Content-Type':'text/html; charset=utf-8'}).end(renderHelpDocument(pathname)); } catch { return response.writeHead(404).end(); } }
    let file;
    if (pathname === '/') file = path.join(fixtureRoot, 'fixture.html');
    else if (pathname.startsWith('/own/')) file = path.join(root, 'web', pathname.slice('/own/'.length));
    else if (pathname.startsWith('/vendor/mtcute/')) file = path.join(root, 'node_modules/@mtcute/wasm', pathname.slice('/vendor/mtcute/'.length));
    else if (pathname.startsWith('/pde/desk/')) file = path.join(root, 'node_modules/@flancer32/pde-desk-app-web/web', pathname.slice('/pde/desk/'.length));
    else if (pathname.startsWith('/fixture/')) file = path.join(fixtureRoot, pathname.slice('/fixture/'.length));
    if (!file) return response.writeHead(404).end();
    try { const body = await readFile(file); const type = /\.(?:mjs|js)$/u.test(file) ? 'text/javascript; charset=utf-8' : file.endsWith('.html') ? 'text/html; charset=utf-8' : file.endsWith('.css') ? 'text/css; charset=utf-8' : file.endsWith('.png') ? 'image/png' : file.endsWith('.svg') ? 'image/svg+xml' : file.endsWith('.wasm') ? 'application/wasm' : 'application/octet-stream'; response.writeHead(200, {'Content-Type':type, 'Cache-Control':'no-store'}).end(body); }
    catch (error) { response.writeHead(404).end(String(error)); }
});
await new Promise(resolve => server.listen({host:'127.0.0.1', port:0}, resolve));
console.log(`http://127.0.0.1:${server.address().port}/`);
