import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
const root = fileURLToPath(new URL('../../', import.meta.url));
const manifest = JSON.parse(await readFile(new URL('../../package.json', import.meta.url), 'utf8'));

test('actual artifact exposes only the new package and no private state/legacy integration', () => {
    const packed = JSON.parse(execFileSync('npm', ['pack', '--dry-run', '--json', '--silent', '--cache', '/tmp/pde-telegram-npm-cache'], {cwd: root, encoding: 'utf8'}));
    const artifact = Array.isArray(packed) ? packed[0] : packed[manifest.name];
    const paths = artifact.files.map(file => file.path);
    for (const file of ['src/Adapter.mjs', 'src/Session.mjs', 'src/Cli/Plugin.mjs', 'web/init.mjs', 'web/connect.mjs', 'web/preferences.mjs', 'web/setup.mjs', 'web/authorization.mjs', 'web/CodeDelivery.mjs', 'types.d.ts']) assert.ok(paths.includes(file), file);
    assert.equal(manifest.teqfw.pde.desk, 'telegram');
    assert.equal(manifest.teqfw.fw.cli.plugin, 'Pde_Desk_Telegram_Cli_Plugin$');
    for (const file of ['web/application.mjs','web/resource.mjs','web/definition.mjs','web/Mtcute.mjs','web/QrCode.mjs','web/qrcode-license.txt','web/dijkstrajs-license.txt','web/application.css','web/manifest.webmanifest','web/application-mark.png','web/application-icon-192.png','src/Server/Delivery.mjs','src/Cli/Command/Start.mjs']) assert.ok(paths.includes(file), file);
    assert.equal(manifest.scripts.start,'teq telegram:start');
    assert.ok(manifest.scripts['build:web'].includes('scripts/build-web.mjs'));
    assert.ok(!paths.some(file=>file.startsWith('scripts/')),'source build scripts are not required by the package runtime');
    assert.ok(manifest.dependencies['@teqfw/cli']);
    assert.ok(manifest.devDependencies.esbuild);
    assert.ok(manifest.devDependencies.qrcode, 'QR encoder is bundled during build and is not a runtime dependency');
    for (const file of paths) {
        assert.ok(!/^(ctx|test|node_modules|var|\.agents|\.codex)\//.test(file), file);
        assert.ok(!/(^|\/)\.env/.test(file), file);
        assert.ok(!/src\/(Adapter\/|Service\/|Web\/|Config|Lifecycle|Api\/)/.test(file), file);
    }
    for (const name of Object.keys({...manifest.dependencies, ...manifest.peerDependencies})) {
        assert.ok(!/^@flancer32\/pde-(prt|hub|runtime)/.test(name), name);
        assert.notEqual(name, '@flancer32/pde-sdk');
        assert.ok(!['tdl', 'prebuilt-tdlib', 'qrcode'].includes(name), name);
    }
});
