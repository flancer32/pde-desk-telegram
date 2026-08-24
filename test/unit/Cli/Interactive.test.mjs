import assert from 'node:assert/strict';
import {test} from 'node:test';
import Interactive from '../../../src/Cli/Interactive.mjs';

test('interactive CLI prints a QR link directly and marks a refreshed link as replacement', async () => {
    const output = [];
    const interactive = Interactive({
        io: {write(value) { output.push(String(value)); }, error() {}},
        processModule: {default: {}},
        readlineModule: {default: {}},
    });

    await interactive.showQrLoginLink('tg://login?token=temporary-secret', {replaced: false});
    await interactive.showQrLoginLink('tg://login?token=refreshed-secret', {replaced: true});
    assert.equal(output.join('').includes('tg://login?token=temporary-secret'), true);
    assert.equal(output.join('').includes('tg://login?token=refreshed-secret'), true);
    assert.equal(output.join('').includes('previous temporary login link is expired'), true);
});
