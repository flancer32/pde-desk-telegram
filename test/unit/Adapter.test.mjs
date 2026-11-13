import test from 'node:test';
import assert from 'node:assert/strict';
import Adapter from '../../src/Adapter.mjs';
import Session from '../../src/Session.mjs';
import {definitions} from '../../web/definition.mjs';

function provider(){return {getMe:async()=>({id:12,firstName:'Ada'}),getContacts:async()=>[{id:13,firstName:'Grace',username:'grace'}],
    getPeer:async id=>({id,type:'user',displayName:'Ada'}),
    iterDialogs:async function*(){yield {peer:{id:14,type:'user',displayName:'Lin',inputPeer:{userId:14}},raw:{topMessage:21},lastMessage:{raw:{date:123}}};},
    getHistory:async()=>[{id:20,chat:{id:12},date:new Date('2026-11-13T12:00:00.000Z'),text:'history text'}],
    sendText:async(id,text)=>({id:23,chat:{id},text})};}

test('Resource Adapter exposes six stable Operations with complete JSON Schema Definitions',()=>{
    const adapter=new Adapter({session:new Session(),definitions});
    assert.deepEqual(adapter.operations.map(operation=>operation.code),['get_me','search_contacts','get_chat','list_chats','get_chat_history','send_message']);
    for(const operation of adapter.operations){
        assert.equal(operation.definition.format,'urn:pde:definition:json-schema:1');
        const doc=/** @type {any} */ (operation.definition.document);
        assert.equal(doc.inputSchema.$schema,'https://json-schema.org/draft/2020-12/schema');
        assert.equal(doc.outputSchema.$schema,'https://json-schema.org/draft/2020-12/schema');
    }
    assert.deepEqual(adapter.operations.at(-1).definition.document.annotations,{readOnlyHint:false,destructiveHint:false,idempotentHint:false,openWorldHint:true});
});

test('validation and unavailable state return confirmed nonexecution before provider calls',async()=>{
    let calls=0; const telegram=provider();
    for(const key of ['getMe','getContacts','getPeer','iterDialogs','getHistory','sendText']){
        const original=telegram[key]; telegram[key]=async(...args)=>{calls++; return original(...args);};
    }
    const session=new Session(); const adapter=new Adapter({session,definitions});
    assert.equal((await adapter.operations[0].execute({})).outcome,'not-executed');
    session.attach(telegram);
    const invalid=/** @type {Array<[number,Record<string,unknown>]>} */ ([
        [1,{query:'x'}],[2,{chatId:'01'}],[3,{limit:0}],[4,{chatId:'12',limit:11}],
    ]);
    for(const [index,args] of invalid) assert.equal((await adapter.operations[index].execute(/** @type {*} */ (args))).outcome,'not-executed');
    assert.equal((await adapter.operations[2].execute({chatId:'01'})).outcome,'not-executed');
    assert.equal((await adapter.operations[5].execute({chatId:'1',text:''})).outcome,'not-executed');
    assert.equal(calls,0);
});

test('all four read Operations return nonempty projected results through the Resource Adapter',async()=>{
    const session=new Session(); session.attach(provider());
    const adapter=new Adapter({session,definitions});
    assert.deepEqual(await adapter.operations[0].execute({}),{outcome:'execution-success',data:{userId:'12',firstName:'Ada'},evidence:{origin:'desk',effects:'none',reason:'Telegram read completed.'}});
    assert.deepEqual(await adapter.operations[1].execute({query:'Grace'}),{outcome:'execution-success',data:{contacts:[{userId:'13',firstName:'Grace',username:'grace'}]},evidence:{origin:'desk',effects:'none',reason:'Telegram read completed.'}});
    assert.deepEqual(await adapter.operations[2].execute({chatId:'12'}),{outcome:'execution-success',data:{chatId:'12',kind:'user',title:'Ada'},evidence:{origin:'desk',effects:'none',reason:'Telegram read completed.'}});
    const listed=await adapter.operations[3].execute({limit:1});
    assert.equal(listed.outcome,'execution-success'); assert.deepEqual(listed.data.chats,[{chatId:'14',kind:'user',title:'Lin'}]);
    assert.equal(typeof listed.data.nextCursor,'string');
    assert.deepEqual(await adapter.operations[4].execute({chatId:'12',limit:1}),{outcome:'execution-success',data:{messages:[{messageId:'20',chatId:'12',date:'2026-11-13T12:00:00.000Z',text:'history text'}],nextBeforeMessageId:'20'},evidence:{origin:'desk',effects:'none',reason:'Telegram read completed.'}});
    const search=/** @type {any} */ (adapter.operations[1].definition.document);
    const list=/** @type {any} */ (adapter.operations[3].definition.document);
    assert.match(search.description,/account-wide/u);
    assert.match(list.description,/no chat-level access filter/u);
});

test('send success, pre-dispatch refusal and ambiguous outcomes remain explicit',async()=>{
    const adapterFor=session=>new Adapter({session,definitions}).operations[5];
    const unavailable=await adapterFor(new Session()).execute({chatId:'12',text:'hello'});
    assert.equal(unavailable.outcome,'not-executed');

    const session=new Session(); const telegram=provider(); session.attach(telegram);
    assert.deepEqual(await adapterFor(session).execute({chatId:'12',text:'hello'}),{
        outcome:'execution-success',data:{chatId:'12',messageId:'23'},
        evidence:{origin:'desk',effects:'confirmed',reason:'Telegram confirmed the message.'}});
    telegram.sendText=async()=>{throw Object.assign(new Error('provider refusal'),{code:'unavailable'});};
    const ambiguous=await adapterFor(session).execute({chatId:'12',text:'hello'});
    assert.equal(ambiguous.outcome,'unknown-outcome');
    assert.equal(ambiguous.evidence.effects,'unknown');

    const throwsAfterStart={sendMessage:async()=>{throw Object.assign(new Error('dispatch marker'),{code:'invalid_input'});}};
    const adapterWithUnexpectedThrow=adapterFor(/** @type {*} */ (throwsAfterStart));
    assert.equal((await adapterWithUnexpectedThrow.execute({chatId:'12',text:'hello'})).outcome,'unknown-outcome');
});
