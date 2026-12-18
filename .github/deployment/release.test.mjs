import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp, readFile, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join, resolve} from 'node:path';
import {execFileSync, spawn} from 'node:child_process';
import {fileURLToPath, pathToFileURL} from 'node:url';
import net from 'node:net';

const root = fileURLToPath(new URL('../../', import.meta.url));

test('release archive contains the Telegram delivery, browser modules and release identity', async () => {
    const temp = await mkdtemp(join(tmpdir(), 'telegram-release-test-'));
    const suppliedArchive = process.env.RELEASE_ARCHIVE;
    const release = suppliedArchive ? process.env.RELEASE_ID : `${'a'.repeat(40)}-1-1`;
    assert.ok(release, 'RELEASE_ID is required with RELEASE_ARCHIVE');
    const archive = suppliedArchive ? resolve(root, suppliedArchive) : join(temp, 'telegram.tar.gz');
    const extracted = join(temp, 'extracted');
    const revisions = join(root, 'source-revisions.txt');
    let createdRevisions = false;
    try {
        if (!suppliedArchive) {
            await writeFile(revisions, 'node_modules/@flancer32/pde-desk-api git:abc\n', {flag: 'wx'});
            createdRevisions = true;
            execFileSync('node', ['.github/deployment/build-release.mjs', release, archive], {cwd: root, stdio: 'inherit'});
        }
        execFileSync('mkdir', ['-p', extracted]);
        execFileSync('tar', ['-xzf', archive, '-C', extracted]);
        const manifest = JSON.parse(await readFile(join(extracted, 'release.json'), 'utf8'));
        assert.deepEqual(manifest, {format: 1, application: 'pde-desk-telegram', release});
        assert.ok((await readFile(join(extracted, 'source-revisions.txt'), 'utf8')).length > 0);
        for (const path of [
            'src/Cli/Plugin.mjs', 'web/app/application.mjs', 'web/app/resource.mjs', 'web/app/definition.mjs', 'web/vendor/QrCode.mjs', 'web/vendor/qrcode-license.txt', 'web/vendor/dijkstrajs-license.txt', 'web/app/CodeDelivery.mjs',
            '.env.example',
            'web/assets/application.css', 'web/manifest.webmanifest', 'web/favicon.ico', 'web/resource/Models.mjs', 'web/resource/MtcuteClientPort.mjs',
            'node_modules/@mtcute/web/package.json',
            'node_modules/@mtcute/web/index.js', 'node_modules/@mtcute/wasm/mtcute.wasm',
            'node_modules/@mtcute/wasm/mtcute-simd.wasm',
            'node_modules/@flancer32/pde-desk-app-web/package.json',
            'node_modules/@flancer32/pde-desk-app-web/web/desk.mjs',
            'node_modules/@flancer32/pde-desk-app-web/web/log-console/Writer.mjs',
            'node_modules/@teqfw/log/src/Provider.mjs',
        ]) assert.ok((await readFile(join(extracted, path))).length > 0, path);
        const deskDocument = await readFile(join(extracted, 'node_modules/@flancer32/pde-desk-app-web/web/desk.mjs'), 'utf8');
        assert.match(deskDocument, /logger:diagnosticLogger/);
        const {sanitizeDiagnosticRecord} = await import(pathToFileURL(join(extracted,
            'node_modules/@flancer32/pde-desk-app-web/web/diagnostics.mjs')).href);
        const time = new Date();
        const qrRecord = sanitizeDiagnosticRecord({source:'Pde_Desk_Telegram_Application',level:'error',message:'safe phase only',time,
            data:{stage:'telegram.resource',outcome:'failed',phase:'auth: qr_failed',subphase:'qr_password_verification',
                reason:'telegram_password_challenge_failed',diagnosticId:'telegram-attempt-01',errorName:'AbortError',elapsedMs:1234,
                password:'must-not-ship'}});
        assert.deepEqual(qrRecord,{time:time.toISOString(),component:'telegram',level:'error',stage:'telegram.resource',outcome:'failed',
            reason:'telegram_password_challenge_failed',diagnosticId:'telegram-attempt-01',errorName:'AbortError',phase:'auth: qr_failed',
            subphase:'qr_password_verification',elapsedMs:1234});
        const cspRecord = sanitizeDiagnosticRecord({source:'Pde_Desk_Telegram_Application',level:'warn',message:'safe CSP facts only',time,
            data:{stage:'telegram.resource',outcome:'failed',phase:'csp: violation',directive:'connect-src',resource:'network',
                blockedOrigin:'wss://pluto.web.telegram.org'}});
        assert.equal(cspRecord?.blockedOrigin,'wss://pluto.web.telegram.org');

        const probe = net.createServer();
        await new Promise(resolve => probe.listen(0, '127.0.0.1', resolve));
        const port = probe.address().port;
        await new Promise(resolve => probe.close(resolve));
        const child = spawn(process.execPath, ['node_modules/@teqfw/cli/bin/teq.mjs', 'web:start'], {
            cwd: extracted,
            env: {...process.env, TEQFW_TMPL__ENGINE: 'nunjucks', TEQFW_WEB__HOST: '127.0.0.1', TEQFW_WEB__PORT: String(port)},
            stdio: ['ignore', 'pipe', 'pipe'],
        });
        let logs = '';
        child.stdout.on('data', chunk => logs += chunk);
        child.stderr.on('data', chunk => logs += chunk);
        try {
            let response;
            for (let attempt = 0; attempt < 30; attempt++) {
                try {
                    response = await fetch(`http://127.0.0.1:${port}/.well-known/pde-release`);
                    if (response.ok) break;
                } catch { /* The local listener is still starting. */ }
                await new Promise(resolve => setTimeout(resolve, 300));
            }
            assert.equal(response?.status, 200, `packaged app did not start: ${logs}`);
            assert.deepEqual(await response.json(), {application: 'pde-desk-telegram', release});
            for (const route of ['/own/app/diagnostics.mjs', '/own/app/CodeDelivery.mjs', '/vendor/mtcute/index.js']) {
                const asset = await fetch(`http://127.0.0.1:${port}${route}`);
                assert.equal(asset.status, 200, route);
                assert.match(asset.headers.get('content-type') ?? '', /javascript/);
            }
            assert.equal((await fetch(`http://127.0.0.1:${port}/vendor/mtcute/mtcute.wasm`)).status, 200);
        } finally {
            child.kill('SIGTERM');
            await Promise.race([new Promise(resolve => child.once('exit', resolve)), new Promise(resolve => setTimeout(resolve, 2_000))]);
            if (child.exitCode === null) child.kill('SIGKILL');
        }
    } finally {
        if (createdRevisions) await rm(revisions, {force: true});
        await rm(temp, {recursive: true, force: true});
    }
});
