import test from 'node:test';
import assert from 'node:assert/strict';
import Session from '../../web/resource/Session.mjs';

const peer=(id,name)=>({type:'chat',chatType:'group',id,title:name,username:null,inputPeer:{peerId:id}});
const message=(id,chat)=>({id,chat,sender:null,date:new Date('2026-11-16T00:00:00Z'),text:'text',media:null});
function client(){
    return {getMe:async()=>({type:'user',id:123,displayName:'Ada',username:'ada'}),getChat:async id=>peer(id,'Room'),getUser:async id=>({type:'user',id,displayName:'Grace',username:'grace'}),
        getContacts:async()=>[],async *iterDialogs(){yield {peer:peer(-12,'Room'),unreadCount:0,lastMessage:message(4,peer(-12,'Room')),raw:{topMessage:4}};},
        getHistory:async()=>[],getMessages:async()=>[],searchMessages:async()=>[],searchGlobal:async()=>[],sendText:async()=>{},editMessage:async()=>{},forwardMessagesById:async()=>[],readHistory:async()=>{}};
}

test('session attaches one existing client, caches its port and revokes it on detach',async()=>{
    const session=new Session(); assert.equal(session.isReady(),false); assert.throws(()=>session.getMtcutePort(),{code:'unavailable'});
    const telegram=client(); session.attach(/** @type {any} */ (telegram));
    assert.equal(session.isReady(),true); const port=session.getMtcutePort(); assert.equal(session.getMtcutePort(),port);
    assert.deepEqual(await session.readIdentity(),{id:'user:123',name:'Ada',username:'ada'});
    session.detach(); assert.equal(session.isReady(),false); await assert.rejects(port.getIdentity(),{code:'unavailable'});
});

test('invalid cursors fail before provider interaction and detach clears valid cursors',async()=>{
    const session=new Session(); const telegram=client(); session.attach(/** @type {any} */ (telegram));
    const first=await session.readDialogs(1); assert.equal(typeof first.nextCursor,'string');
    await assert.rejects(session.readDialogs(1,first.nextCursor,true),{code:'invalid_input'});
    session.detach(); session.attach(/** @type {any} */ (client()));
    await assert.rejects(session.readDialogs(1,first.nextCursor),{code:'invalid_input'});
});
