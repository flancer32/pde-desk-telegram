import test from 'node:test';
import assert from 'node:assert/strict';
import {createSession} from '../helpers/telegram-components.mjs';

const peer=(id,name)=>({type:'chat',chatType:'group',id,title:name,username:null,inputPeer:{peerId:id}});
const message=(id,chat)=>({id,chat,sender:null,date:new Date('2026-11-16T00:00:00Z'),text:'text',media:null});
const channelGroups=new Map();
class TestChannel {
    constructor(name) {this.listeners=new Set();const group=channelGroups.get(name)??new Set();group.add(this);channelGroups.set(name,group);this.group=group;}
    addEventListener(_type,listener) {this.listeners.add(listener);}
    postMessage(data) {for(const channel of this.group) if(channel!==this) queueMicrotask(()=>{for(const listener of channel.listeners)listener({data:structuredClone(data)});});}
    close() {this.group.delete(this);}
}
function client(){
    return {getMe:async()=>({type:'user',id:123,displayName:'Ada',username:'ada'}),getChat:async id=>peer(id,'Room'),getUser:async id=>({type:'user',id,displayName:'Grace',username:'grace'}),
        getPeer:async()=>{},getContacts:async()=>[],async *iterDialogs(){yield {peer:peer(-12,'Room'),unreadCount:0,lastMessage:message(4,peer(-12,'Room')),raw:{topMessage:4}};},
        getHistory:async()=>[],getMessages:async()=>[],searchMessages:async()=>[],searchGlobal:async()=>[],sendText:async()=>{},editMessage:async()=>{},forwardMessagesById:async()=>[],readHistory:async()=>{}};
}

test('session attaches one existing client, caches its port and revokes it on detach',async()=>{
    const session=createSession(); assert.equal(session.isReady(),false); assert.throws(()=>session.getMtcutePort(),{code:'unavailable'});
    const telegram=client(); session.attach(/** @type {any} */ (telegram));
    assert.equal(session.isReady(),true); const port=session.getMtcutePort(); assert.equal(session.getMtcutePort(),port);
    assert.deepEqual(await session.readIdentity(),{id:'user:123',name:'Ada',username:'ada'});
    session.detach(); assert.equal(session.isReady(),false); await assert.rejects(port.getIdentity(),{code:'unavailable'});
});

test('invalid cursors fail before provider interaction and detach clears valid cursors',async()=>{
    const session=createSession(); const telegram=client(); session.attach(/** @type {any} */ (telegram));
    const first=await session.readDialogs(1); assert.equal(typeof first.nextCursor,'string');
    await assert.rejects(session.readDialogs(1,first.nextCursor,true),{code:'invalid_input'});
    session.detach(); session.attach(/** @type {any} */ (client()));
    await assert.rejects(session.readDialogs(1,first.nextCursor),{code:'invalid_input'});
});

test('same-partition Resource views reuse one Session owner for reads, effects and connection control',async()=>{
    const channelName=`telegram-test-${crypto.randomUUID()}`,options={channelName,channelFactory:name=>new TestChannel(name)},owner=createSession(options),peerView=createSession(options);
    let sends=0,closes=0,logouts=0;
    const telegram=client();telegram.sendText=/** @type {any} */ (async chat=>{sends++;return {...message(44,chat),text:'hello'};});
    owner.attach(/** @type {any} */ (telegram));
    try {
        await peerView.discoverOwner();
        assert.equal(owner.isReady(),true);assert.equal(peerView.isReady(),true);
        assert.equal(owner.getCoordinationState().owner,true);assert.equal(peerView.getCoordinationState().owner,false);
        assert.deepEqual(await peerView.readIdentity(),{id:'user:123',name:'Ada',username:'ada'});
        const sent=await peerView.sendText('group:12','hello');assert.equal(sent.message.peerId,'group:12');assert.equal(sent.message.text,'hello');
        assert.equal(sends,1,'the effect runs on the sole owner client');
        owner.setRemoteActions({async close(){closes++;owner.detach();},async logout(){logouts++;owner.detach();}});
        const shared=await peerView.joinConnection();assert.equal(shared.remote,true);
        await shared.close();
        assert.equal(closes,1);assert.equal(logouts,0);assert.equal(owner.isReady(),false);assert.equal(peerView.isReady(),false);
    } finally {owner.closeCoordination();peerView.closeCoordination();}
});

test('a delegated Telegram effect keeps an uncertain owner result unknown',async()=>{
    const channelName=`telegram-test-${crypto.randomUUID()}`,options={channelName,channelFactory:name=>new TestChannel(name)},owner=createSession(options),peerView=createSession(options);
    const telegram=client();telegram.sendText=async()=>{throw Object.assign(Error('lost provider acknowledgment'),{code:'unknown_outcome'});};
    owner.attach(/** @type {any} */ (telegram));
    try {
        await peerView.discoverOwner();
        await assert.rejects(peerView.sendText('group:12','hello'),{code:'unknown_outcome'});
    } finally {owner.closeCoordination();peerView.closeCoordination();}
});

test('live verification requests current session only from the existing local or remote owner',async()=>{
    const channelName=`telegram-test-${crypto.randomUUID()}`,options={channelName,channelFactory:name=>new TestChannel(name)},owner=createSession(options),view=createSession(options);
    const telegram=client();let calls=0;
    telegram.call=async request=>{calls++;assert.deepEqual(request,{_:'account.getAuthorizations'});return {authorizations:[
        {current:false,hash:'other-secret',appName:'Other'},
        {current:true,hash:'secret',appName:'Desk',appVersion:'1',deviceModel:'Browser',platform:'Web',systemVersion:'OS',dateCreated:1,dateActive:2,ip:'127.0.0.1'}]};};
    owner.attach(telegram);
    try {
        await view.discoverOwner();
        for (const session of [owner,view]) {
            const result=await session.verifySession();
            assert.equal(result.appName,'Desk');assert.equal(result.ip,'127.0.0.1');assert.ok(result.verifiedAt);
            assert.equal('hash' in result,false);assert.equal(JSON.stringify(result).includes('other-secret'),false);
        }
        assert.equal(calls,2);
        telegram.call=async()=>{throw Error('offline');};
        await assert.rejects(view.verifySession());
    } finally {owner.closeCoordination();view.closeCoordination();}
});

test('a verification result arriving after the session is detached is rejected',async()=>{
    const session=createSession(), telegram=client();let finish;
    telegram.call=()=>new Promise(resolve=>{finish=resolve;});session.attach(telegram);
    const checking=session.verifySession();session.detach();
    finish({authorizations:[{current:true,appName:'Old session'}]});
    await assert.rejects(checking,{code:'verification_owner_unavailable'});
});


test('verification preserves safe provider category and stages across remote owner',async()=>{
    const options={channelName:`telegram-test-${crypto.randomUUID()}`,channelFactory:name=>new TestChannel(name)},owner=createSession(options),view=createSession(options);
    const telegram=client();telegram.call=async()=>{throw Object.assign(Error('sensitive raw data'),{code:400,text:'SENSITIVE'});};owner.attach(telegram);
    try {await view.discoverOwner();const stages=[];await assert.rejects(view.verifySession('attempt',stage=>stages.push(stage)),{code:'verification_rpc_rejected'});assert.deepEqual(stages,['provider_request']);}
    finally {owner.closeCoordination();view.closeCoordination();}
});

test('disconnect suspension immediately blocks local Resource access until explicit resume',async()=>{
    const session=createSession();session.attach(client());assert.equal(session.isReady(),true);
    session.suspend();assert.equal(session.isReady(),false);await assert.rejects(session.readIdentity(),{code:'unavailable'});
    session.resume();assert.equal(session.isReady(),true);assert.equal((await session.readIdentity()).name,'Ada');session.detach();
});

test('provider rate limits reach remote consumers with a safe wait and diagnostic',async()=>{
    const {default:Adapter}=await import('../../web/resource/Adapter.mjs');
    const {definitions}=await import('../../web/app/definition.mjs');
    const {readDiagnostics}=await import('../../web/app/diagnostics.mjs');
    const options={channelName:`telegram-test-${crypto.randomUUID()}`,channelFactory:name=>new TestChannel(name)};
    const owner=createSession(options),view=createSession(options),telegram=client();let calls=0;
    telegram.getContacts=async()=>{calls++;throw Object.assign(new Error('private provider details'),{code:420,text:'FLOOD_WAIT_%d',seconds:23});};
    owner.attach(telegram);
    try {
        await view.discoverOwner();
        const adapter=new Adapter({session:view,definitions});
        const result=await adapter.operations.find(operation=>operation.code==='find_peers').execute({query:'Alex'});
        assert.equal(result.outcome,'execution-error');
        assert.equal(result.evidence.reason,'Telegram rate limit. Retry after 23 seconds.');
        assert.equal(calls,1);
        const record=readDiagnostics().filter(item=>item.phase==='read: rate_limited').at(-1);
        assert.equal(record.retryAfterSeconds,23);
        assert.equal(JSON.stringify(record).includes('private provider details'),false);
        telegram.getContacts=async()=>{throw Object.assign(new Error('private provider details'),{code:420,text:'OTHER_ERROR',seconds:23});};
        const other=await adapter.operations.find(operation=>operation.code==='find_peers').execute({query:'Alex'});
        assert.equal(other.outcome,'execution-error');
        assert.equal(other.evidence.reason,'Telegram could not complete this read. Check connection status and try again.');
        assert.equal(JSON.stringify(other).includes('private provider details'),false);
    } finally {owner.detach();owner.closeCoordination();view.closeCoordination();}
});
