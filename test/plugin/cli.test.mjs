import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {test} from 'node:test';

const projectRoot = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
test('package metadata contains only the lifecycle plugin and no interactive CLI command', async () => {
    const manifest = JSON.parse(await fs.readFile(path.join(projectRoot, 'package.json'), 'utf8'));
    const cli = manifest.teqfw?.fw?.cli;
    assert.equal(cli?.plugin, 'Pde_Desk_Telegram_Lifecycle$');
    assert.equal(cli?.commands, undefined);
});
