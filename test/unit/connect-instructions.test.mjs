import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

test('Telegram Connect describes deliberate Desk Add and separate Gate and Consumer authority',async()=>{
    const source=await readFile(new URL('../../web/app/application.mjs',import.meta.url),'utf8');
    assert.match(source,/Copy the Desk address above/);
    assert.match(source,/paste the address and review the proposed attachment/);
    assert.match(source,/Adding Desk starts the authenticated Office–Desk connection/);
    assert.doesNotMatch(source,/identity and trust approvals shown in Office and Telegram/);
    assert.doesNotMatch(source,/label and route requested by Office/);
});
