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
    for (const file of ['web/resource/Adapter.mjs', 'web/resource/Session.mjs', 'src/Cli/Plugin.mjs', 'web/app/init.mjs', 'web/app/connect.mjs', 'web/app/preferences.mjs', 'web/app/setup.mjs', 'web/app/authorization.mjs', 'web/app/CodeDelivery.mjs', 'types.d.ts']) assert.ok(paths.includes(file), file);
    assert.equal(manifest.teqfw.pde.desk, 'telegram');
    assert.equal(manifest.teqfw.fw.cli.plugin, 'Pde_Desk_Telegram_Cli_Plugin$');
    assert.ok(paths.includes('.env.example'));
    for (const file of ['web/app/application.mjs','web/app/resource.mjs','web/app/definition.mjs','web/vendor/Mtcute.mjs','web/vendor/QrCode.mjs','web/vendor/qrcode-license.txt','web/vendor/dijkstrajs-license.txt','web/assets/application.css','web/manifest.webmanifest','web/assets/application-mark.png','web/assets/application-icon-192.png','web/resource/Models.mjs','web/resource/MtcuteClientPort.mjs']) assert.ok(paths.includes(file), file);
    assert.equal(manifest.scripts.start,'teq web:start');
    assert.equal(manifest.teqfw.fw.cli.command.default,'web:start');
    assert.deepEqual(manifest.teqfw.fw.cli.commands, undefined);
    assert.ok(manifest.scripts['build:web'].includes('scripts/build-web.mjs'));
    assert.ok(!paths.some(file=>file.startsWith('scripts/')),'source build scripts are not required by the package runtime');
    assert.ok(manifest.dependencies['@teqfw/cli']);
    assert.ok(manifest.devDependencies.esbuild);
    assert.ok(manifest.devDependencies.qrcode, 'QR encoder is bundled during build and is not a runtime dependency');
    for (const file of paths) {
        assert.ok(!/^(ctx|test|node_modules|var|\.agents|\.codex)\//.test(file), file);
        assert.ok(!/(^|\/)\.env($|\/)/.test(file), file);
        assert.ok(!/src\/(Adapter\/|Service\/|Web\/|Config|Lifecycle|Api\/)/.test(file), file);
    }
    for (const name of Object.keys({...manifest.dependencies, ...manifest.peerDependencies})) {
        assert.ok(!/^@flancer32\/pde-(prt|hub|runtime)/.test(name), name);
        assert.notEqual(name, '@flancer32/pde-sdk');
        assert.ok(!['tdl', 'prebuilt-tdlib', 'qrcode'].includes(name), name);
    }
});
