import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import test from 'node:test';

test('Telegram setup obtains the Person CSRF token from the Runtime control session', async () => {
    const source = await readFile(fileURLToPath(new URL('../../../web/app.js', import.meta.url)), 'utf8');
    assert.match(source, /fetch\('\/api\/v1\/control\/session'/);
    assert.doesNotMatch(source, /\/api\/v1\/owner\/session/);
    assert.match(source, /Person session is unavailable/);
});
