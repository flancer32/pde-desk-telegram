import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {test} from 'node:test';
import {createHost} from '../support/host.mjs';

const projectRoot = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const COMMAND_TOKEN = 'Pde_Desk_Telegram_Cli_Command_Telegram_Authorize$';

test('package metadata exposes a finite authorization command to TeqFW CLI', async () => {
    const manifest = JSON.parse(await fs.readFile(path.join(projectRoot, 'package.json'), 'utf8'));
    const cli = manifest.teqfw?.fw?.cli;
    assert.equal(cli?.plugin, 'Pde_Desk_Telegram_Lifecycle$');
    assert.deepEqual(cli?.commands, [{
        id: 'pde:desk:telegram:authorize',
        summary: 'Authorize the local Telegram session.',
        component: COMMAND_TOKEN,
    }]);

    const host = await createHost({mocks: {
        'Pde_Desk_Telegram_Adapter_Tdlib$': {
            async authorizeInteractive() { return {userId: '42'}; },
            async getMe() { return {userId: '42'}; },
            async sendMessage() { return {status: 'failed'}; },
            async close() {},
        },
    }});
    try {
        const command = await host.container.get(COMMAND_TOKEN);
        assert.equal(command.id, 'pde:desk:telegram:authorize');
        assert.equal(command.lifetime, 'finite');
        assert.deepEqual(command.arguments, []);
        assert.deepEqual(command.options, []);
    } finally {
        await host.close();
    }
});
