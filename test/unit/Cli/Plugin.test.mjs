import test from 'node:test';
import assert from 'node:assert/strict';
import * as url from 'node:url';
import * as path from 'node:path';
import * as module from 'node:module';
import fs from 'node:fs/promises';
import Plugin from '../../../src/Cli/Plugin.mjs';

test('Node plugin mounts only browser modules and never authorizes Telegram', async () => {
    const sources = [];
    const plugin = new Plugin(/** @type {*} */ ({url, path, module, fs, staticHandler: {init: async options => {sources.push(...options.sources);}}, dtoSource: {create: source => source}}));
    await plugin.onStartup(); await plugin.onShutdown();
    assert.deepEqual(sources.slice(0,2).map(s => s.prefix), ['/desk/telegram/', '/desk/telegram/src/']);
    assert.deepEqual(sources[1].allow['.'], ['Adapter.mjs', 'Session.mjs']);
    assert.equal(sources.some(s => s.allow['.'].includes('Plugin.mjs')), false);
});
