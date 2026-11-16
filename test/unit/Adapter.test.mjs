import test from 'node:test';
import assert from 'node:assert/strict';
import Adapter from '../../src/Adapter.mjs';
import Session from '../../src/Session.mjs';
import {MtPeerNotFoundError} from '@mtcute/web';
import {definitions} from '../../web/definition.mjs';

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
        getContacts:async()=>[user(13,'Grace Hopper','grace'),user(14,'Graceful')],
        iterDialogs:async function* (params={}) { const start=params.offsetPeer?.peerId===31?1:params.offsetPeer?.peerId===32?2:0; for(const value of dialogs.slice(start,start+(params.limit??50))) yield value; },
        getHistory:async(_peer,params={})=>{ const out=/** @type {any} */ (history.filter(item=>!params.offset||item.id<params.offset.id).slice(0,params.limit??50)); if(out.length) out.next={id:out.at(-1).id,date:0}; return out; },
        getMessages:async(_peer,ids)=>ids.map(id=>id===8?history[1]:null),
        searchMessages:async params=>{ const out=/** @type {any} */ (search.filter(item=>!params.offset||item.id<params.offset).slice(0,params.limit??50)); if(out.length) out.next=out.at(-1).id; return out; },
        searchGlobal:async params=>{ const out=/** @type {any} */ (search.filter(item=>!params.offset||item.id<params.offset.id).slice(0,params.limit??50)); if(out.length) out.next={rate:1,peer:{peerId:21},id:out.at(-1).id}; return out; },
    };
}
const success = result => { assert.equal(result.outcome,'execution-success'); assert.equal(result.evidence.effects,'none'); return result.data; };

test('Resource Adapter exposes exactly seven read-only Operations with JSON Schema 2020-12 Definitions',()=>{
    const adapter=new Adapter({session:new Session(),definitions});
    assert.deepEqual(adapter.operations.map(operation=>operation.code),['get_me','get_peer','find_peers','list_dialogs','list_messages','get_messages','search_messages']);
    assert.deepEqual(Object.keys(definitions),adapter.operations.map(operation=>operation.code));
    const required={get_me:[],get_peer:['peerId'],find_peers:['query'],list_dialogs:[],list_messages:['peerId'],get_messages:['peerId','messageIds'],search_messages:['query']};
    const properties={get_me:[],get_peer:['peerId'],find_peers:['query','limit'],list_dialogs:['unreadOnly','limit','cursor'],list_messages:['peerId','limit','cursor'],get_messages:['peerId','messageIds'],search_messages:['query','peerId','limit','cursor']};
    for(const operation of adapter.operations){
        const doc=/** @type {any} */ (operation.definition.document);
        assert.equal(operation.definition.format,'urn:pde:definition:json-schema:1');
        assert.equal(doc.inputSchema.$schema,'https://json-schema.org/draft/2020-12/schema');
        assert.equal(doc.outputSchema.$schema,'https://json-schema.org/draft/2020-12/schema');
        assert.equal(doc.annotations.readOnlyHint,true);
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
    const session=new Session(); session.attach(provider()); const adapter=new Adapter({session,definitions});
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
    const session=new Session(); session.attach(provider()); const adapter=new Adapter({session,definitions});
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
    const session=new Session(); const adapter=new Adapter({session,definitions});
    const codes=/** @type {any} */ (Object.fromEntries(adapter.operations.map(op=>[op.code,op])));
    assert.equal((await codes.get_me.execute({})).outcome,'not-executed');
    let calls=0; const telegram=provider();
    for(const key of ['getMe','getUser','getChat','getContacts','iterDialogs','getHistory','getMessages','searchMessages','searchGlobal']) {
        const original=telegram[key]; telegram[key]=(...args)=>{calls++; return original(...args);};
    }
    session.attach(telegram);
    for(const [code,args] of /** @type {Array<[string,Record<string,unknown>]>} */ ([['get_peer',{peerId:'user:01'}],['find_peers',{query:'x'}],['get_messages',{peerId:'user:1',messageIds:['1','1']}],['search_messages',{query:' '}],['search_messages',{query:'valid',unexpected:true}],['search_messages',{peerId:'user:1'}],['list_messages',{}]]))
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
    const session=new Session(); const telegram=provider();
    telegram.getContacts=async()=>[user(90,'Public user','public')];
    telegram.getUser=async()=>{throw new MtPeerNotFoundError('No public username match');};
    session.attach(telegram);
    const adapter=new Adapter({session,definitions});
    const find=adapter.operations.find(operation=>operation.code==='find_peers');
    assert.deepEqual(success(await find.execute({query:'@public'})).items.map(peer=>peer.id),['user:90']);

    telegram.getContacts=async()=>[];
    assert.deepEqual(success(await find.execute({query:'@missing'})).items,[]);
    telegram.getUser=async()=>{throw new Error('private provider detail');};
    const failed=await find.execute({query:'@unknown'});
    assert.equal(failed.outcome,'execution-error');
    assert.equal(JSON.stringify(failed).includes('private provider detail'),false);
});
