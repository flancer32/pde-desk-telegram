// Package the installed production graph and application-owned runtime files.
import {mkdtemp, rm, writeFile} from 'node:fs/promises';
import {join, resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';

const [release, output] = process.argv.slice(2);
if (!/^[a-f0-9]{40}-[1-9][0-9]*-[1-9][0-9]*$/.test(release ?? '') || !output)
    throw Error('Usage: node .github/deployment/build-release.mjs RELEASE_ID ARCHIVE');

const root = fileURLToPath(new URL('../../', import.meta.url));
const manifest = {format: 1, application: 'pde-desk-telegram', release};
const stage = await mkdtemp(join(tmpdir(), 'telegram-release-'));
try {
    await writeFile(join(stage, 'release.json'), JSON.stringify(manifest, null, 2) + '\n');
    // npm install materializes browser packages and their ESM/WASM assets in node_modules.
    execFileSync('tar', [
        '--format=ustar', '--sort=name', '--mtime=@0', '--owner=0', '--group=0', '--numeric-owner',
        '-czf', resolve(output), '-C', root, 'package.json', '.env.example', 'src', 'web', 'tmpl', 'bootstrap', 'node_modules', 'source-revisions.txt',
        '-C', stage, 'release.json',
    ], {stdio: 'inherit'});
} finally {
    await rm(stage, {recursive: true, force: true});
}
