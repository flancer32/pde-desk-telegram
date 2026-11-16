import assert from 'node:assert/strict';
import {mkdtemp, rm, stat, writeFile} from 'node:fs/promises';
import {join, resolve} from 'node:path';
import {spawnSync} from 'node:child_process';
import {fileURLToPath, pathToFileURL} from 'node:url';
import esbuild from 'esbuild';
import {Logger, TelegramClient, sessions} from 'teleproto';
import {mapDialog, mapIdentity, mapMessage} from './models.mjs';

const here = fileURLToPath(new URL('.', import.meta.url));
const result = {browser: 'pending', transportSession: 'pending', mapping: 'pending', retry: 'pending'};
const silentLogger = new Logger(/** @type {import('teleproto/extensions/Logger').LogLevel} */ ('none'));

try {
    const bundleDir = await mkdtemp(join(here, '.tmp-'));
    const bundle = join(bundleDir, 'browser.mjs');
    const html = join(bundleDir, 'index.html');
    try {
        const build = await esbuild.build({entryPoints: [join(here, 'browser.mjs')], outfile: bundle, bundle: true, platform: 'browser', format: 'esm', metafile: true});
        const bundleBytes = (await stat(bundle)).size;
        const nodeSpecificInputs = Object.keys(build.metafile.inputs).filter(path => /node-localstorage|\/socks\/|platform\/.*\/node\.js/.test(path));
        const bufferInputs = Object.keys(build.metafile.inputs).filter(path => /node_modules\/buffer\//.test(path));
        await writeFile(html, '<!doctype html><meta charset="utf-8"><pre id="result">WAITING</pre><script type="module" src="./browser.mjs"></script>');
        const browser = spawnSync(process.env.CHROMIUM ?? 'chromium', [
            '--headless', '--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage', '--allow-file-access-from-files',
            '--virtual-time-budget=5000', '--dump-dom', pathToFileURL(html).href,
        ], {encoding: 'utf8', timeout: 15000});
        if (browser.error) throw browser.error;
        assert.equal(browser.status, 0, browser.stderr);
        assert.match(browser.stdout, /PASS browser import, fake persistent storage, crypto initialization and client construction/, `${browser.stdout}\n${browser.stderr}`);
        result.browser = `PASS: esbuild browser bundle (${bundleBytes} bytes, ${Object.keys(build.metafile.inputs).length} inputs) imported and constructed a client in headless Chromium`;
        result.browserDependencies = `Node-specific inputs: ${nodeSpecificInputs.length}; Buffer polyfill inputs: ${bufferInputs.length}`;
    } finally {
        await rm(bundleDir, {recursive: true, force: true});
    }
} catch (error) {
    result.browser = `FAIL: ${error.message.slice(0, 1200)}`;
}

try {
    const client = new TelegramClient(new sessions.MemorySession(), 1, 'stub-api-hash', {baseLogger: silentLogger});
    assert.ok(client instanceof TelegramClient);
    result.transportSession = 'PASS: native client construction with in-memory session; no transport opened';
} catch (error) {
    result.transportSession = `FAIL: ${error.message}`;
}

try {
    const self = mapIdentity({id: 9007199254740991n, name: 'Ada Example', username: 'ada'});
    /** @type {Parameters<typeof mapDialog>[0]['peer']} */
    const peer = {id: 7000000000000001n, kind: 'channel', name: 'Sample Channel', username: null};
    const dialog = mapDialog({
        peer,
        unreadCount: 2,
        lastMessage: {id: '42', date: '2026-11-16T12:00:00Z', text: 'synthetic text', media: {kind: 'photo'}, sender: {id: '9007199254740991', kind: 'user', name: 'Ada Example', username: 'ada'}},
    });
    const history = [mapMessage({id: 41n, date: '2026-11-16T11:59:00Z', text: null}, dialog.peer)];
    assert.deepEqual(self, {id: 'user:9007199254740991', name: 'Ada Example', username: 'ada'});
    assert.equal(dialog.peer.id, 'channel:7000000000000001');
    assert.equal(dialog.lastMessage.id, '42');
    assert.equal(dialog.lastMessage.hasNonText, true);
    assert.equal(dialog.lastMessage.text, 'synthetic text');
    assert.equal(history[0].id, '41');
    assert.equal(history[0].text, null);
    result.mapping = 'PASS: identity, typed peer, dialog and history preserve string IDs and non-text presence';
} catch (error) {
    result.mapping = `FAIL: ${error.message}`;
}

async function controlledInvoke(client, retryLimit, errorFactory) {
    let attempts = 0;
    client._connectedDeferred.resolve();
    client._sender = {
        userDisconnected: false,
        addStateToQueue(state) {
            attempts++;
            queueMicrotask(() => state.reject(errorFactory(attempts)));
        },
        cancelRequest() {},
    };
    const request = {
        classType: 'request',
        className: 'messages.SendMessage',
        resolve: async () => {},
        getBytes: () => new Uint8Array([1]),
    };
    const outcome = await client.invoke(request, undefined, {maxRetryCount: retryLimit}).then(() => 'confirmed', () => 'unknown-outcome');
    return {attempts, outcome};
}

try {
    const retried = new TelegramClient(new sessions.MemorySession(), 1, 'stub-api-hash', {requestRetries: 2, baseLogger: silentLogger});
    const retryAttempts = await controlledInvoke(retried, undefined, count => new Error(count === 1 ? 'CONNECTION_NOT_INITED' : 'ambiguous acknowledgment'));
    const once = new TelegramClient(new sessions.MemorySession(), 1, 'stub-api-hash', {requestRetries: 1, baseLogger: silentLogger});
    const noRetryAttempts = await controlledInvoke(once, 0, () => new Error('ambiguous acknowledgment'));
    assert.equal(retryAttempts.attempts, 2, `retry attempts=${retryAttempts.attempts}; configured=${retried._requestRetries}`);
    assert.equal(noRetryAttempts.attempts, 1, `no-retry attempts=${noRetryAttempts.attempts}`);
    assert.equal(noRetryAttempts.outcome, 'unknown-outcome');
    result.retry = 'PASS: recognized initialization failure is retried within budget; maxRetryCount=0 produces one dispatch; ambiguous error maps to unknown-outcome';
} catch (error) {
    result.retry = `FAIL: ${error.message}`;
}

console.log(JSON.stringify({
    package: 'teleproto resolved by the proof package current npm dependency graph (version intentionally not frozen)',
    packageEntrypoint: resolve(here, 'browser.mjs'),
    defaultClientRetryPolicy: 'source default requestRetries allows 5 total invoke attempts; per-call maxRetryCount=0 disables invoke-loop retries',
    floodWait: 'default threshold sleeps through waits up to 60 seconds; set per-call floodSleepThreshold=0 to surface any positive wait',
    results: result,
}, null, 2));

if (Object.values(result).some(value => value.startsWith('pending') || value.startsWith('FAIL:'))) process.exitCode = 1;
