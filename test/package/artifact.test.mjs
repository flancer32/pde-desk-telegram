import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import test from 'node:test';

const root = fileURLToPath(new URL('../../', import.meta.url));
const manifest = JSON.parse(await readFile(new URL('../../package.json', import.meta.url), 'utf8'));

test('actual package artifacts preserve runtime namespace and exclude development/private state', () => {
    const [artifact] = JSON.parse(execFileSync('npm', ['pack', '--dry-run', '--json'], {cwd: root, encoding: 'utf8'}));
    const paths = artifact.files.map((/** @type {{path: string}} */ file) => file.path);
    assert.equal(manifest.teqfw.namespaces, undefined);
    const [mapping] = manifest.teqfw.fw.di.namespaces;
    assert.equal(mapping.ext, '.mjs');
    assert.equal(mapping.path, './src');
    assert.ok(paths.includes('src/Api/Desk.mjs'));
    assert.ok(paths.includes('src/Lifecycle.mjs'));
    for (const entry of paths) {
        assert.ok(!/^(ctx|test|node_modules|var|\.agents|\.codex|\.github)\//.test(entry), entry);
        assert.ok(!/(^|\/)\.env(\.|$)/.test(entry) || entry === '.env.example', entry);
        assert.ok(!entry.endsWith('.tgz'), entry);
    }
    for (const dependency of Object.keys({...manifest.dependencies, ...manifest.peerDependencies})) {
        assert.ok(!/^@flancer32\/pde-prt-/.test(dependency), dependency);
    }
});
