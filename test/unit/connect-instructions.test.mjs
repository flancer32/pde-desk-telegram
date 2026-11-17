import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

test('Telegram Connect tells users to copy the Desk URL and complete explicit approvals in Office',async()=>{
    const source=await readFile(new URL('../../web/app/application.mjs',import.meta.url),'utf8');
    assert.match(source,/Copy the Desk address above/);
    assert.match(source,/paste the address and review the proposed attachment/);
    assert.match(source,/Complete the identity and trust approvals shown in Office and Telegram/);
    assert.doesNotMatch(source,/label and route requested by Office/);
});
