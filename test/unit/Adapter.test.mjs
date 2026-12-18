import test from 'node:test';
import assert from 'node:assert/strict';
import Adapter from '../../web/resource/Adapter.mjs';
import {createSession} from '../helpers/telegram-components.mjs';
import {MtPeerNotFoundError} from '@mtcute/web';
import {definitions} from '../../web/app/definition.mjs';

const user = (id,name,username=null) => ({type:'user',id,displayName:name,username});
const chat = (id,name) => ({type:'chat',chatType:'supergroup',id,title:name,username:null});
const message = (id,peer,text='text') => ({id,chat:peer,sender:user(7,'Ada'),date:new Date('2026-11-16T10:00:00.000Z'),text,media:null});
function provider() {
    const dialogPeer = {type:'chat',chatType:'group',id:-31,title:'Work',username:null,inputPeer:{peerId:31}};
    const dialogs = [{peer:dialogPeer,unreadCount:2,lastMessage:message(50,dialogPeer),raw:{topMessage:50}},
        {peer:{...dialogPeer,id:-32,title:'Friends',inputPeer:{peerId:32}},unreadCount:0,lastMessage:message(40,{...dialogPeer,id:-32,title:'Friends'}),raw:{topMessage:40}}];
    const history = [message(9,chat(-1000000000012,'Room'),'new'),message(8,chat(-1000000000012,'Room'),'old')];
    const search = [message(9,chat(-1000000000012,'Room'),'found'),message(8,chat(-1000000000012,'Room'),'found again')];
    return {
        getMe:async()=>user(12,'Ada','ada'),
        getUser:async id => typeof id==='string'?user(90,'Public user',id):user(id,'Grace','grace'),
        getChat:async id=>chat(id,'Room'),
        getPeer:async username=>user(90,'Public user',username),
        getContacts:async()=>[user(13,'Grace Hopper','grace'),user(14,'Graceful')],
        iterDialogs:async function* (params={}) { const start=params.offsetPeer?.peerId===31?1:params.offsetPeer?.peerId===32?2:0; for(const value of dialogs.slice(start,start+(params.limit??50))) yield value; },
        getHistory:async(_peer,params={})=>{ const out=/** @type {any} */ (history.filter(item=>!params.offset||item.id<params.offset.id).slice(0,params.limit??50)); if(out.length) out.next={id:out.at(-1).id,date:0}; return out; },
        getMessages:async(_peer,ids)=>ids.map(id=>id===8?history[1]:null),
        searchMessages:async params=>{ const out=/** @type {any} */ (search.filter(item=>!params.offset||item.id<params.offset).slice(0,params.limit??50)); if(out.length) out.next=out.at(-1).id; return out; },
        searchGlobal:async params=>{ const out=/** @type {any} */ (search.filter(item=>!params.offset||item.id<params.offset.id).slice(0,params.limit??50)); if(out.length) out.next={rate:1,peer:{peerId:21},id:out.at(-1).id}; return out; },
        sendText:async(peer,text,params)=>Object.assign(message(101,peer,text),{replyToMessage:params.replyTo?{id:params.replyTo}:null}),
        editMessage:async({chatId,message:id,text})=>message(id,chatId,text),
        forwardMessagesById:async({toChatId,messages})=>messages.map((id,index)=>message(110+index,toChatId,`forward ${id}`)),
        readHistory:async()=>undefined,
    };
}
const success = result => { assert.equal(result.outcome,'execution-success'); assert.equal(result.evidence.effects,'none'); return result.data; };

test('Resource Adapter exposes all eleven Operations with JSON Schema 2020-12 Definitions',()=>{
    const adapter=new Adapter({session:createSession(),definitions});
    assert.deepEqual(adapter.operations.map(operation=>operation.code),['get_me','get_peer','find_peers','list_dialogs','list_messages','get_messages','search_messages','send_text','edit_message','forward_messages','mark_read']);
    assert.deepEqual(Object.keys(definitions),adapter.operations.map(operation=>operation.code));
    const required={get_me:[],get_peer:['peerId'],find_peers:['query'],list_dialogs:[],list_messages:['peerId'],get_messages:['peerId','messageIds'],search_messages:['query'],send_text:['peerId','text'],edit_message:['peerId','messageId','text'],forward_messages:['sourcePeerId','messageIds','targetPeerId'],mark_read:['peerId','throughMessageId']};
    const properties={get_me:[],get_peer:['peerId'],find_peers:['query','limit'],list_dialogs:['unreadOnly','limit','cursor'],list_messages:['peerId','limit','cursor'],get_messages:['peerId','messageIds'],search_messages:['query','peerId','limit','cursor'],send_text:['peerId','text','replyToMessageId'],edit_message:['peerId','messageId','text'],forward_messages:['sourcePeerId','messageIds','targetPeerId'],mark_read:['peerId','throughMessageId']};
    for(const operation of adapter.operations){
        const doc=/** @type {any} */ (operation.definition.document);
        assert.equal(operation.definition.format,'urn:pde:definition:json-schema:1');
        assert.equal(doc.inputSchema.$schema,'https://json-schema.org/draft/2020-12/schema');
        assert.equal(doc.outputSchema.$schema,'https://json-schema.org/draft/2020-12/schema');
        assert.equal(doc.annotations.readOnlyHint,!['send_text','edit_message','forward_messages','mark_read'].includes(operation.code));
        assert.deepEqual(doc.inputSchema.required??[],required[operation.code]);
        assert.deepEqual(Object.keys(doc.inputSchema.properties??{}).sort(),properties[operation.code].sort());
        assert.equal(doc.inputSchema.additionalProperties,false);
    }
    const pageInputs=['list_dialogs','list_messages','search_messages'];
    for(const code of pageInputs) {
        assert.equal(definitions[code].document.inputSchema.properties.limit.default,20);
        assert.equal(definitions[code].document.inputSchema.properties.limit.minimum,1);
        assert.equal(definitions[code].document.inputSchema.properties.limit.maximum,50);
        assert.equal(definitions[code].document.inputSchema.properties.cursor.maxLength,256);
    }
    assert.equal(definitions.find_peers.document.inputSchema.properties.limit.default,20);
    assert.equal(definitions.list_dialogs.document.inputSchema.properties.unreadOnly.default,false);
    assert.equal(definitions.send_text.document.inputSchema.properties.text.minLength,1);
    assert.equal(definitions.send_text.document.inputSchema.properties.text.maxLength,4096);
    const messageTextPattern=new RegExp(definitions.send_text.document.inputSchema.properties.text.pattern);
    for(const value of ['line one\nline two','line one\r\nline two','column one\tcolumn two','Unicode: Привет 😀']) assert.match(value,messageTextPattern);
    for(const value of ['bad\u0000control','bad\u000bcontrol','bad\u007fcontrol','bad\ud800']) assert.doesNotMatch(value,messageTextPattern);
    assert.equal(definitions.forward_messages.document.inputSchema.properties.messageIds.minItems,1);
    assert.equal(definitions.forward_messages.document.inputSchema.properties.messageIds.maxItems,10);
    assert.equal(definitions.forward_messages.document.inputSchema.properties.messageIds.uniqueItems,true);
    const searchQueryPattern=new RegExp(definitions.search_messages.document.inputSchema.properties.query.pattern);
    const findQueryPattern=new RegExp(definitions.find_peers.document.inputSchema.properties.query.pattern);
    assert.equal(searchQueryPattern.test(' query '),true);
    assert.equal(searchQueryPattern.test('   '),false);
    assert.equal(searchQueryPattern.test('bad\nquery'),false);
    assert.equal(findQueryPattern.test(' a '),false);
    assert.equal(findQueryPattern.test(' a b '),true);
    for(const id of ['user:1','group:9007199254740991','channel:9006199254740991'])
        assert.match(id,new RegExp(definitions.get_me.document.outputSchema.$defs.peerId.pattern));
    for(const id of ['user:9007199254740992','channel:9006199254740992','user:01'])
        assert.doesNotMatch(id,new RegExp(definitions.get_me.document.outputSchema.$defs.peerId.pattern));
    for(const id of ['1','2147483647']) assert.match(id,new RegExp(definitions.get_me.document.outputSchema.$defs.messageId.pattern));
    assert.doesNotMatch('2147483648',new RegExp(definitions.get_me.document.outputSchema.$defs.messageId.pattern));
    assert.match(definitions.search_messages.document.description,/does not cover a complete archive/u);
});

test('the actual Adapter executes account identity, exact/fuzzy peer reads and direct IDs',async()=>{
    const session=createSession(); session.attach(provider()); const adapter=new Adapter({session,definitions});
    const codes=/** @type {any} */ (Object.fromEntries(adapter.operations.map(op=>[op.code,op])));
    assert.deepEqual(success(await codes.get_me.execute({})),{id:'user:12',name:'Ada',username:'ada'});
    assert.deepEqual(success(await codes.get_peer.execute({peerId:'channel:12'})),{peer:{id:'channel:12',kind:'channel',name:'Room',username:null}});
    const found=success(await codes.find_peers.execute({query:'grace'}));
    assert.deepEqual(found.items.map(peer=>peer.id),['user:13','user:14']);
    assert.deepEqual(success(await codes.find_peers.execute({query:'@public',limit:1})).items.map(peer=>peer.id),['user:90']);
    const retrieved=success(await codes.get_messages.execute({peerId:'channel:12',messageIds:['8','9']}));
    assert.deepEqual(retrieved.items.map(item=>item.id),['8']);
    assert.equal(retrieved.items[0].hasNonText,false);
});

test('dialogs, history and global search page through opaque session-bound cursors',async()=>{
    const session=createSession(); session.attach(provider()); const adapter=new Adapter({session,definitions});
    const codes=/** @type {any} */ (Object.fromEntries(adapter.operations.map(op=>[op.code,op])));
    const first=success(await codes.list_dialogs.execute({limit:1,unreadOnly:true}));
    assert.deepEqual(first.items.map(item=>item.peer.id),['group:31']); assert.ok(first.nextCursor);
    const second=success(await codes.list_dialogs.execute({limit:1,unreadOnly:true,cursor:first.nextCursor}));
    assert.deepEqual(second.items,[]); assert.ok(second.nextCursor);
    const exhausted=success(await codes.list_dialogs.execute({limit:1,unreadOnly:true,cursor:second.nextCursor}));
    assert.deepEqual(exhausted.items,[]); assert.equal(exhausted.nextCursor,null);
    assert.equal((await codes.list_dialogs.execute({limit:1,cursor:first.nextCursor})).outcome,'not-executed');

    const history=success(await codes.list_messages.execute({peerId:'channel:12',limit:1}));
    assert.deepEqual(history.items.map(item=>item.id),['9']); assert.ok(history.nextCursor);
    const older=success(await codes.list_messages.execute({peerId:'channel:12',limit:1,cursor:history.nextCursor}));
    assert.deepEqual(older.items.map(item=>item.id),['8']);

    const search=success(await codes.search_messages.execute({query:'found',limit:1}));
    assert.deepEqual(search.items.map(item=>item.id),['9']); assert.ok(search.nextCursor);
    const searchNext=success(await codes.search_messages.execute({query:'found',limit:1,cursor:search.nextCursor}));
    assert.deepEqual(searchNext.items.map(item=>item.id),['8']);
    const peerSearch=success(await codes.search_messages.execute({query:'found',peerId:'channel:12',limit:1}));
    assert.deepEqual(peerSearch.items.map(item=>item.peerId),['channel:12']);
});

test('validation, session reset and sanitized read failures fail fast',async()=>{
    const session=createSession(); const adapter=new Adapter({session,definitions});
    const codes=/** @type {any} */ (Object.fromEntries(adapter.operations.map(op=>[op.code,op])));
    assert.equal((await codes.get_me.execute({})).outcome,'not-executed');
    let calls=0; const telegram=provider();
    for(const key of ['getMe','getUser','getChat','getPeer','getContacts','iterDialogs','getHistory','getMessages','searchMessages','searchGlobal','sendText','editMessage','forwardMessagesById','readHistory']) {
        const original=telegram[key]; telegram[key]=(...args)=>{calls++; return original(...args);};
    }
    session.attach(telegram);
    for(const [code,args] of /** @type {Array<[string,Record<string,unknown>]>} */ ([['get_peer',{peerId:'user:01'}],['find_peers',{query:'x'}],['get_messages',{peerId:'user:1',messageIds:['1','1']}],['search_messages',{query:' '}],['search_messages',{query:'valid',unexpected:true}],['search_messages',{peerId:'user:1'}],['list_messages',{}],['send_text',{peerId:'user:1',text:''}],['edit_message',{peerId:'user:1',messageId:'1',text:'ok',unexpected:true}],['forward_messages',{sourcePeerId:'user:1',messageIds:['1','1'],targetPeerId:'user:2'}],['mark_read',{peerId:'user:1'}]]))
        assert.equal((await codes[code].execute(args)).outcome,'not-executed');
    assert.equal((await codes.get_peer.execute({peerId:'channel:9007199254740991'})).outcome,'not-executed');
    assert.equal(calls,0);
    const page=success(await codes.list_messages.execute({peerId:'channel:12',limit:1}));
    session.detach(); session.attach(provider());
    assert.equal((await codes.list_messages.execute({peerId:'channel:12',limit:1,cursor:page.nextCursor})).outcome,'not-executed');
    const failing=provider(); failing.getMe=async()=>{throw new Error('private provider detail');};
    session.detach(); session.attach(failing);
    const result=await codes.get_me.execute({});
    assert.equal(result.outcome,'execution-error'); assert.equal(JSON.stringify(result).includes('private provider detail'),false);
});

test('exact username misses are empty matches while unrelated provider errors remain errors',async()=>{
    const session=createSession(); const telegram=provider();
    telegram.getContacts=async()=>[user(90,'Public user','public')];
    telegram.getPeer=async()=>{throw new MtPeerNotFoundError('No public username match');};
    session.attach(telegram);
    const adapter=new Adapter({session,definitions});
    const find=adapter.operations.find(operation=>operation.code==='find_peers');
    assert.deepEqual(success(await find.execute({query:'@public'})).items.map(peer=>peer.id),['user:90']);

    telegram.getContacts=async()=>[];
    assert.deepEqual(success(await find.execute({query:'@missing'})).items,[]);
    telegram.getPeer=async()=>{throw new Error('private provider detail');};
    const failed=await find.execute({query:'@unknown'});
    assert.equal(failed.outcome,'execution-error');
    assert.equal(JSON.stringify(failed).includes('private provider detail'),false);
});

test('text effects return matching acknowledgments and mark-read completion',async()=>{
    const session=createSession(); const telegram=provider(); const calls=[];
    for(const name of ['sendText','editMessage','forwardMessagesById','readHistory']) {
        const original=telegram[name]; telegram[name]=(...args)=>{calls.push([name,args]);return original(...args);};
    }
    session.attach(telegram); const adapter=new Adapter({session,definitions});
    const operations=Object.fromEntries(adapter.operations.map(item=>[item.code,item]));
    const sent=await operations.send_text.execute({peerId:'channel:12',text:'hello',replyToMessageId:'8'});
    assert.equal(sent.outcome,'execution-success'); assert.equal(sent.evidence.effects,'confirmed');
    assert.equal(sent.data.message.replyToMessageId,'8');
    const sentWithoutReply=await operations.send_text.execute({peerId:'channel:12',text:'standalone'});
    assert.equal(sentWithoutReply.outcome,'execution-success'); assert.equal(sentWithoutReply.data.message.replyToMessageId,undefined);
    const edited=await operations.edit_message.execute({peerId:'channel:12',messageId:'8',text:'updated'});
    assert.equal(edited.outcome,'execution-success'); assert.equal(edited.data.message.id,'8');
    assert.equal(edited.data.message.peerId,'channel:12'); assert.equal(edited.data.message.text,'updated');
    const forwarded=await operations.forward_messages.execute({sourcePeerId:'channel:12',messageIds:['8'],targetPeerId:'channel:13'});
    assert.equal(forwarded.outcome,'execution-success'); assert.equal(forwarded.data.messages.length,1);
    const marked=await operations.mark_read.execute({peerId:'channel:12',throughMessageId:'9'});
    assert.deepEqual(marked.data,{peerId:'channel:12',throughMessageId:'9'});
    assert.equal(marked.evidence.effects,'confirmed');
    assert.deepEqual(calls.map(([name])=>name),['sendText','sendText','editMessage','forwardMessagesById','readHistory']);
    for(const operation of adapter.operations.filter(item=>['send_text','edit_message','forward_messages','mark_read'].includes(item.code))) {
        const meta=/** @type {any} */ (operation.definition.document.annotations);
        assert.equal(meta.readOnlyHint,false); assert.equal(meta.idempotentHint,false);
        assert.equal(meta.destructiveHint,operation.code==='edit_message');
    }
});

test('send and edit accept ordinary multiline text and reject unsupported controls before dispatch',async()=>{
    const session=createSession(); const telegram=provider(); let dispatches=0;
    for(const name of ['sendText','editMessage']) {
        const original=telegram[name]; telegram[name]=(...args)=>{dispatches++;return original(...args);};
    }
    session.attach(telegram); const adapter=new Adapter({session,definitions});
    const operations=Object.fromEntries(adapter.operations.map(item=>[item.code,item]));
    for(const text of ['line one\nline two','line one\r\nline two','column one\tcolumn two','Unicode: Привет 😀']) {
        assert.equal((await operations.send_text.execute({peerId:'channel:12',text})).outcome,'execution-success');
        assert.equal((await operations.edit_message.execute({peerId:'channel:12',messageId:'8',text})).outcome,'execution-success');
    }
    const beforeInvalid=dispatches;
    for(const text of ['', 'bad\u0000control', 'bad\u000bcontrol', 'bad\ud800']) {
        assert.equal((await operations.send_text.execute({peerId:'channel:12',text})).outcome,'not-executed');
        assert.equal((await operations.edit_message.execute({peerId:'channel:12',messageId:'8',text})).outcome,'not-executed');
    }
    assert.equal(dispatches,beforeInvalid);
});

test('published text schemas and Adapter reject controls and malformed surrogates after line breaks',async()=>{
    const session=createSession(); session.attach(provider()); const adapter=new Adapter({session,definitions});
    const operations=Object.fromEntries(adapter.operations.map(operation=>[operation.code,operation]));
    const sendSchema=definitions.send_text.document.inputSchema;
    const editSchema=definitions.edit_message.document.inputSchema;
    const textSchema=sendSchema.properties.text;
    assert.equal(sendSchema.additionalProperties,false); assert.equal(editSchema.additionalProperties,false);
    assert.equal(textSchema.minLength,1); assert.equal(textSchema.maxLength,4096);
    assert.deepEqual(editSchema.properties.text,textSchema);
    const textPattern=new RegExp(textSchema.pattern);
    for(const text of ['line one\nline two','line one\r\nline two','Unicode 😀']) {
        assert.equal(textPattern.test(text),true);
        assert.equal((await operations.send_text.execute({peerId:'channel:12',text})).outcome,'execution-success');
        assert.equal((await operations.edit_message.execute({peerId:'channel:12',messageId:'8',text})).outcome,'execution-success');
    }
    for(const text of ['line one\n\u0000bad','line one\r\n\u0085bad','line one\n\ud800','line one\r\n\udc00']) {
        assert.equal(textPattern.test(text),false,JSON.stringify(text));
        assert.equal((await operations.send_text.execute({peerId:'channel:12',text})).outcome,'not-executed',JSON.stringify(text));
        assert.equal((await operations.edit_message.execute({peerId:'channel:12',messageId:'8',text})).outcome,'not-executed',JSON.stringify(text));
    }
    for(const text of ['', 'x'.repeat(4097)]) {
        assert.equal((await operations.send_text.execute({peerId:'channel:12',text})).outcome,'not-executed');
        assert.equal((await operations.edit_message.execute({peerId:'channel:12',messageId:'8',text})).outcome,'not-executed');
    }
    assert.equal((await operations.send_text.execute({peerId:'channel:12',text:'ok',unexpected:true})).outcome,'not-executed');
});

test('forwarding preflight rejects missing and non-text sources before dispatch',async()=>{
    const session=createSession(); const telegram=provider(); let dispatches=0;
    telegram.getMessages=async(_peer,ids)=>ids.map(id=>id===8?Object.assign(message(8,chat(-1000000000012,'Room'),'text'),{media:{photo:true}})
        :id===9?message(9,chat(-1000000000012,'Room'),null):id===10?message(10,chat(-1000000000012,'Room'), ''):null);
    telegram.forwardMessagesById=async()=>{dispatches++;return [];};
    session.attach(telegram); const adapter=new Adapter({session,definitions});
    const forward=adapter.operations.find(operation=>operation.code==='forward_messages');
    for(const messageIds of [['8'],['9'],['10'],['11'],['9','8']]) {
        const result=await forward.execute({sourcePeerId:'channel:12',messageIds,targetPeerId:'channel:13'});
        assert.equal(result.outcome,'not-executed',JSON.stringify(result)); assert.equal(result.evidence.effects,'none');
    }
    assert.equal(dispatches,0);
});

test('ambiguous effect acknowledgments remain unknown and are never repeated',async()=>{
    const session=createSession(); const telegram=provider(); let dispatches=0;
    telegram.sendText=async()=>{dispatches++;session.detach();throw new Error('transport dropped');};
    session.attach(telegram); const adapter=new Adapter({session,definitions});
    const send=adapter.operations.find(operation=>operation.code==='send_text');
    const result=await send.execute({peerId:'channel:12',text:'hello'});
    assert.equal(result.outcome,'unknown-outcome'); assert.equal(result.evidence.effects,'unknown');
    assert.equal(dispatches,1); assert.equal(JSON.stringify(result).includes('transport dropped'),false);
});

test('partial forward acknowledgment is unknown and does not resend',async()=>{
    const session=createSession(); const telegram=provider(); let dispatches=0;
    telegram.getMessages=async(_peer,ids)=>ids.map(id=>message(id,chat(-1000000000012,'Room')));
    telegram.forwardMessagesById=async({toChatId})=>{dispatches++;return [message(120,toChatId)];};
    session.attach(telegram); const adapter=new Adapter({session,definitions});
    const forward=adapter.operations.find(operation=>operation.code==='forward_messages');
    const result=await forward.execute({sourcePeerId:'channel:12',messageIds:['8','9'],targetPeerId:'channel:13'});
    assert.equal(result.outcome,'unknown-outcome'); assert.equal(result.evidence.effects,'unknown');
    assert.equal(dispatches,1);
});

test('an explicit Telegram client rejection is reported separately from uncertainty',async()=>{
    class RpcError extends Error {
        constructor() { super('private Telegram rejection'); this.code=403; this.text='CHAT_WRITE_FORBIDDEN'; }
    }
    const session=createSession(); const telegram=provider(); let dispatches=0;
    telegram.editMessage=async()=>{
        dispatches++;
        throw new RpcError();
    };
    session.attach(telegram); const adapter=new Adapter({session,definitions});
    const edit=adapter.operations.find(operation=>operation.code==='edit_message');
    const result=await edit.execute({peerId:'channel:12',messageId:'8',text:'updated'});
    assert.equal(result.outcome,'execution-error'); assert.equal(result.evidence.effects,'none');
    assert.equal(dispatches,1); assert.equal(JSON.stringify(result).includes('private Telegram rejection'),false);
});
