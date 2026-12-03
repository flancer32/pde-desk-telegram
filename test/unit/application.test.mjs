import test from 'node:test';
import assert from 'node:assert/strict';
import {adapters,defaultExposition,presentation} from '../../web/app/application.mjs';

test('standalone Resource composition provides eleven Operations and complete default exposure',()=>{
    assert.equal(adapters.length,1);
    assert.deepEqual(adapters[0].operations.map(operation=>operation.code),['get_me','get_peer','find_peers','list_dialogs','list_messages','get_messages','search_messages','send_text','edit_message','forward_messages','mark_read']);
    assert.deepEqual(defaultExposition,['get_me','get_peer','find_peers','list_dialogs','list_messages','get_messages','search_messages','send_text','edit_message','forward_messages','mark_read']);
    assert.equal(typeof presentation.mount,'function');
    assert.equal(typeof presentation.settings,'function');
});
