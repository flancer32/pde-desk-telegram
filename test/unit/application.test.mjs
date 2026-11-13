import test from 'node:test';
import assert from 'node:assert/strict';
import {adapters,defaultExposition,presentation} from '../../web/application.mjs';

test('standalone Resource composition provides six Operations and only get_me as default',()=>{
    assert.equal(adapters.length,1);
    assert.deepEqual(adapters[0].operations.map(operation=>operation.code),['get_me','search_contacts','get_chat','list_chats','get_chat_history','send_message']);
    assert.deepEqual(defaultExposition,['get_me']);
    assert.equal(typeof presentation.mount,'function');
    assert.equal(typeof presentation.settings,'function');
});
