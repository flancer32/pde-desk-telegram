import test from 'node:test';
import assert from 'node:assert/strict';
import Session from '../../src/Session.mjs';

const client=()=>({getMe:async()=>({id:123,firstName:'Ada',privateField:'omit'}),getContacts:async()=>[],
    getPeer:async id=>({id,type:'user',displayName:'Ada'}),iterDialogs:async function*(){},getHistory:async()=>[],
    sendText:async(id,text)=>({id:9,chat:{id},text})});

test('session is disconnected until attached and returns a bounded identity projection',async()=>{
    const session=new Session();
    assert.equal(session.isReady(),false);
    await assert.rejects(session.getMe(),{code:'unavailable'});
    session.attach(client());
    assert.equal(session.isReady(),true);
    assert.deepEqual(await session.getMe(),{userId:'123',firstName:'Ada'});
    session.detach();
    assert.equal(session.isReady(),false);
});

test('read operations validate and project only bounded data',async()=>{
    const session=new Session(); const telegram=client(); session.attach(telegram);
    assert.deepEqual(await session.searchContacts('Ada'),{contacts:[]});
    assert.deepEqual(await session.getChat('123'),{chatId:'123',kind:'user',title:'Ada'});
    assert.deepEqual(await session.listChats(10),{chats:[]});
    assert.deepEqual(await session.getHistory('123',10),{messages:[]});
    await assert.rejects(session.getChat('01'),{code:'invalid_input'});
    await assert.rejects(session.getHistory('123',11),{code:'invalid_input'});
});

test('send validates before dispatch and distinguishes confirmed from unknown effects',async()=>{
    const session=new Session();
    assert.equal((await session.sendMessage('123','hello')).outcome,'not-executed');
    let calls=0; const telegram=client(); telegram.sendText=async(id,text)=>{calls++;return {id:9,chat:{id},text};}; session.attach(telegram);
    await assert.rejects(session.sendMessage('01','hello'),{code:'invalid_input'});
    assert.equal(calls,0);
    assert.deepEqual(await session.sendMessage('123','hello'),{outcome:'execution-success',data:{chatId:'123',messageId:'9'},evidence:{origin:'desk',effects:'confirmed',reason:'Telegram confirmed the message.'}});
    telegram.sendText=async()=>{calls++;throw new Error('private provider marker');};
    const result=await session.sendMessage('123','hello');
    assert.equal(result.outcome,'unknown-outcome');
    assert.equal(JSON.stringify(result).includes('private provider marker'),false);
    telegram.sendText=async()=>({id:9,chat:{id:456},text:'hello'});
    assert.equal((await session.sendMessage('123','hello')).outcome,'unknown-outcome');
});

test('detaching during a send makes a late acknowledgment unknown',async()=>{
    const session=new Session(); let finish=/** @type {(value:unknown)=>void} */ (()=>{});
    const telegram=client(); telegram.sendText=()=>new Promise(resolve=>{finish=resolve;}); session.attach(telegram);
    const pending=session.sendMessage('123','hello');
    session.detach(); finish({id:9,chat:{id:123},text:'hello'});
    assert.equal((await pending).outcome,'unknown-outcome');
});
