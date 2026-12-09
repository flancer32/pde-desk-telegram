import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

test('Telegram Connect describes deliberate Desk Add and separate Gate and Consumer authority',async()=>{
    const source=await readFile(new URL('../../web/app/help.mjs',import.meta.url),'utf8');
    assert.match(source,/copy the Desk address/);
    assert.match(source,/Resources and Desks → Add Desk, paste the address and review the attachment/);
    assert.match(source,/Gate trust is established as part of the applicable Add Desk flow/);
    assert.doesNotMatch(source,/identity and trust approvals shown in Office and Telegram/);
    assert.doesNotMatch(source,/label and route requested by Office/);
});
