import test from 'node:test';
import assert from 'node:assert/strict';
import {adapters,defaultExposition} from '../../web/app/application.mjs';
import {session} from '../../web/app/resource.mjs';

const user=(id,name)=>({type:'user',id,displayName:name,username:null});
const channel=(id,name)=>({type:'chat',chatType:'supergroup',id,title:name,username:null});
const message=(id,peer)=>({id,chat:peer,sender:null,date:new Date('2026-11-16T00:00:00Z'),text:'hello',media:null});

test('Desk Web composition exposes all eleven Operations and PDE execution evidence',async()=>{
    assert.equal(adapters.length,1);
    const adapter=adapters[0];
    assert.deepEqual(adapter.operations.map(operation=>operation.code),['get_me','get_peer','find_peers','list_dialogs','list_messages','get_messages','search_messages','send_text','edit_message','forward_messages','mark_read']);
    assert.deepEqual(defaultExposition,['get_me','get_peer','find_peers','list_dialogs','list_messages','get_messages','search_messages','send_text','edit_message','forward_messages','mark_read']);
    const provider={getMe:async()=>user(12,'Ada'),getUser:async id=>user(id,'Grace'),getChat:async id=>channel(id,'Room'),getPeer:async()=>{},getContacts:async()=>[],
        async *iterDialogs(){},getHistory:async()=>[],getMessages:async()=>[message(9,channel(-1000000000012,'Room'))],searchMessages:async()=>[],searchGlobal:async()=>[],
        sendText:async(peer,text)=>message(10,peer),editMessage:async({chatId,message:id})=>message(id,chatId),forwardMessagesById:async()=>[],readHistory:async()=>undefined};
    session.attach(/** @type {any} */ (provider));
    const identity=await adapter.operations.find(operation=>operation.code==='get_me').execute({});
    assert.deepEqual(identity,{outcome:'execution-success',data:{id:'user:12',name:'Ada',username:null},evidence:{origin:'desk',effects:'none',reason:'Telegram read completed.'}});
    const direct=await adapter.operations.find(operation=>operation.code==='get_messages').execute({peerId:'channel:12',messageIds:['9','10']});
    assert.equal(direct.outcome,'execution-success'); assert.equal(direct.evidence.effects,'none');
    assert.deepEqual(direct.data.items.map(item=>item.id),['9']);
    session.detach();
});
