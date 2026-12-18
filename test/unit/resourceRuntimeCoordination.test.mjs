import test from 'node:test';
import assert from 'node:assert/strict';
import {createSession} from '../helpers/telegram-components.mjs';
import Connect from '../../web/app/connect.mjs';
import ResourceRuntime from '../../web/app/resourceRuntime.mjs';

const groups=new Map();
class TestChannel {
    /** @type {boolean} */ dropDiscovery=false;
    /** @type {boolean} */ dropState=false;
    constructor(name){this.listeners=new Set();this.group=groups.get(name)??new Set();this.group.add(this);groups.set(name,this.group);}
    addEventListener(_type,listener){this.listeners.add(listener);}
    postMessage(data){if(this.dropDiscovery&&data?.type==='telegram-session-discover')return;for(const channel of this.group)if(channel!==this)queueMicrotask(()=>{
        if(channel.dropState&&data?.type==='telegram-session-state')return;
        for(const listener of channel.listeners)listener({data:structuredClone(data)});
    });}
    close(){this.group.delete(this);}
}

function client(id){
    return {getMe:async()=>({type:'user',id,displayName:'Ada',username:'ada'}),getChat:async()=>{},getUser:async()=>{},
        getPeer:async()=>{},getContacts:async()=>[],async *iterDialogs(){},getHistory:async()=>[],getMessages:async()=>[],searchMessages:async()=>[],
        searchGlobal:async()=>[],sendText:async()=>{},editMessage:async()=>{},forwardMessagesById:async()=>[],readHistory:async()=>{},
        destroy:async()=>{}};
}

function sharedPreferences(){
    let config=null,restore=true;
    return {
        async load(){return config&&restore?{...config,phone:''}:null;},
        async loadCredentials(){return config?{...config,phone:''}:null;},
        async save(value){config={apiId:value.apiId,apiHash:value.apiHash};restore=true;},
        async disableRestoration(){restore=false;},
        async clear(){config=null;restore=false;},
        async clearResourceData(){config=null;restore=false;},
        snapshot(){return {config:config&&{...config},restore};},
    };
}

function makeRuntime(session,preferences,accountId,active){
    let created=0;
    const connect=async()=>{
        await session.discoverOwner();
        if(session.isRemote())return session.joinConnection();
        assert.equal(active.count,0,'a second Telegram client must not be constructed while an owner is active');
        session.claimOwner();
        session.attach(client(accountId));
        active.count++;
        let closed=false;
        const close=async()=>{
            if(closed)return;
            closed=true;
            session.detach();
            active.count--;
        };
        session.setRemoteActions({close,logout:close});
        created++;
        return Object.freeze({remote:false,user:{id:accountId},close,logout:close});
    };
    const runtime=ResourceRuntime({session,connect,preferences:()=>preferences,
        createAttemptId:()=>crypto.randomUUID(),createDiagnostic:()=>()=>{},
        safeErrorSummary:()=>({code:'unavailable',errorClass:'Error'})})({view:'embedded'});
    return {runtime,getCreated:()=>created};
}

async function waitForState(runtime,status){
    if(runtime.getState().status===status)return;
    await new Promise((resolve,reject)=>{
        const timer=setTimeout(()=>{unsubscribe();reject(Error(`Timed out waiting for Resource status ${status}.`));},1000);
        const unsubscribe=runtime.onChange(value=>{
            if(value.status!==status)return;
            clearTimeout(timer);unsubscribe();resolve();
        });
    });
}

test('a Resource opened before Telegram authorization joins later and owner close invalidates its local handle',async()=>{
    const channelName=`telegram-runtime-${crypto.randomUUID()}`;
    const options={channelName,channelFactory:name=>new TestChannel(name)};
    const ownerSession=createSession(options),officeSession=createSession(options),preferences=sharedPreferences(),active={count:0};
    const owner=makeRuntime(ownerSession,preferences,101,active),office=makeRuntime(officeSession,preferences,202,active);
    const config={apiId:123,apiHash:'a'.repeat(32)};
    try{
        await Promise.all([owner.runtime.ready,office.runtime.ready]);
        assert.equal(office.runtime.getState().status,'not-configured');

        const ownerConnection=await owner.runtime.connectInteractive({config,ui:{}});
        await waitForState(office.runtime,'ready');
        const officeConnection=await office.runtime.getConnection();
        assert.equal(ownerConnection.remote,false);
        assert.equal(officeConnection.remote,true);
        assert.equal(ownerSession.isReady(),true);
        assert.equal(officeSession.isReady(),true);
        assert.equal(active.count,1);

        await office.runtime.closeConnection();
        await waitForState(owner.runtime,'not-configured');
        assert.equal(ownerSession.isReady(),false);
        assert.equal(await owner.runtime.getConnection(),null,'a remotely closed handle is not returned as current');
        assert.deepEqual(preferences.snapshot(),{config,restore:false},'disconnect preserves credentials and disables restoration');

        const reconnected=await owner.runtime.connectInteractive({config,ui:{}});
        assert.notEqual(reconnected,ownerConnection,'reconnect returns a fresh live handle');
        assert.equal(reconnected.remote,false);
        assert.equal(ownerSession.isReady(),true);
        assert.equal(active.count,1,'reconnect retains exclusive client ownership');
        assert.equal(owner.getCreated(),2);
        assert.deepEqual(preferences.snapshot(),{config,restore:true},'explicit reconnection restores the saved intent');
        await waitForState(office.runtime,'ready');
    }finally{
        await Promise.all([office.runtime.close(),owner.runtime.close()]);
        officeSession.closeCoordination();ownerSession.closeCoordination();
    }
    assert.equal(active.count,0);
});

test('owner departure releases the Web Lock after destruction so the saved Office Resource can take over',async()=>{
    const channelName=`telegram-handoff-${crypto.randomUUID()}`;
    const options={channelName,channelFactory:name=>new TestChannel(name)};
    const ownerSession=createSession(options),officeSession=createSession(options),preferences=sharedPreferences();
    let lockHeld=false,activeClients=0,created=0,beginDestroy=()=>{},finishDestroy=()=>{};
    const queuedLocks=[];
    const destroyStarted=new Promise(resolve=>{beginDestroy=()=>resolve();});
    const destroyGate=new Promise(resolve=>{finishDestroy=()=>resolve();});
    const locks={async request(_name,requestOptions,callback){
        if(lockHeld&&requestOptions.ifAvailable)return callback(null);
        if(lockHeld)await new Promise(resolve=>queuedLocks.push(resolve));
        lockHeld=true;
        try{return await callback({});}finally{lockHeld=false;queuedLocks.shift()?.();}
    }};
    const connect=Connect({authorize:async()=>{},createAttemptId:()=>crypto.randomUUID(),createDiagnostic:()=>()=>{},
        safeCode:code=>code,safeErrorSummary:()=>({code:'unavailable',errorClass:'Error'}),telegramClientProvider:{resolve:async()=>{throw Error('unused');}}});
    const make=(session,accountId,delayDestroy)=>ResourceRuntime({session,connect:opts=>connect({...opts,locks,createClient:async()=>{
        assert.equal(activeClients,0,'Web Lock must exclude a second client during owner cleanup');
        activeClients++;created++;
        const telegram=client(accountId);
        telegram.destroy=async()=>{
            if(delayDestroy){beginDestroy();await destroyGate;}
            activeClients--;
        };
        return telegram;
    }}),preferences:()=>preferences,createAttemptId:()=>crypto.randomUUID(),createDiagnostic:()=>()=>{},
        safeErrorSummary:()=>({code:'unavailable',errorClass:'Error'})})({view:'embedded'});
    const owner=make(ownerSession,301,true),office=make(officeSession,302,false);
    try{
        await Promise.all([owner.ready,office.ready]);
        const config={apiId:123,apiHash:'b'.repeat(32)};
        await owner.connectInteractive({config,ui:{}});
        await waitForState(office,'ready');
        assert.equal((await office.getConnection()).remote,true);
        assert.equal(created,1);

        const closing=owner.close();
        await destroyStarted;
        assert.equal(ownerSession.isReady(),false,'owner detach revokes invocation access before asynchronous destruction');
        assert.equal(lockHeld,true,'the owner retains its lock until provider destruction finishes');
        assert.equal(office.getState().status,'ready','the peer does not mistake cleanup for completed departure');
        finishDestroy();
        await closing;

        await waitForState(office,'ready');
        assert.equal((await office.getConnection()).remote,false,'the Office Resource takes ownership after release');
        assert.equal(created,2);
        assert.equal(activeClients,1);
        assert.equal(lockHeld,true,'the new owner holds the lock');
    }finally{
        finishDestroy();
        await Promise.all([office.close(),owner.close()]);
        officeSession.closeCoordination();ownerSession.closeCoordination();
    }
    assert.equal(activeClients,0);
});

test('a stale owner handoff marker cannot leave a missed discovery queued forever',async()=>{
    const channelName=`telegram-stale-handoff-${crypto.randomUUID()}`;
    const oldOwner=createSession({channelName,channelFactory:name=>new TestChannel(name)});
    const officeChannel=new TestChannel(channelName);
    const officeSession=createSession({channelName,channelFactory:()=>officeChannel});
    const currentOwner=createSession({channelName,channelFactory:name=>new TestChannel(name)});
    oldOwner.attach(client(401));
    await officeSession.discoverOwner();
    const releaseObserved=new Promise(resolve=>{
        const unsubscribe=officeSession.onChange(state=>{
            if(state.ready||state.owner)return;
            unsubscribe();resolve();
        });
    });
    oldOwner.detach();
    await releaseObserved;
    officeChannel.dropDiscovery=true;
    officeChannel.dropState=true;
    currentOwner.attach(client(402));

    let requestedSignal=new AbortController().signal;
    const locks={request(_name,options){
        requestedSignal=options.signal;
        return new Promise((_resolve,reject)=>options.signal.addEventListener('abort',()=>reject(Error('queued lock wait aborted')),{once:true}));
    }};
    const connect=Connect({authorize:async()=>{},createAttemptId:()=>crypto.randomUUID(),createDiagnostic:()=>()=>{},
        safeCode:code=>code,safeErrorSummary:()=>({code:'unavailable',errorClass:'Error'}),telegramClientProvider:{resolve:async()=>{throw Error('unused');}},
        ownerHandoffTimeoutMs:10});
    try{
        const started=Date.now();
        await assert.rejects(connect({session:officeSession,config:{apiId:1,apiHash:'a'.repeat(32)},ui:{},locks}),{code:'unavailable'});
        assert.ok(Date.now()-started<500,'missed discovery is bounded');
        assert.equal(requestedSignal.aborted,true,'the queued Web Lock request is cancelled at its bound');
    }finally{
        officeSession.closeCoordination();oldOwner.closeCoordination();currentOwner.closeCoordination();
    }
});

test('an owner change during a pending join retries against the current Session owner',async()=>{
    const channelName=`telegram-join-handoff-${crypto.randomUUID()}`;
    const options={channelName,channelFactory:name=>new TestChannel(name)};
    const departingOwner=createSession(options),currentOwner=createSession(options),officeSession=createSession(options);
    let releaseOldIdentity=()=>{},startedOldIdentity=()=>{};
    const oldIdentityStarted=new Promise(resolve=>{startedOldIdentity=()=>resolve();});
    const oldIdentityGate=new Promise(resolve=>{releaseOldIdentity=()=>resolve();});
    const oldClient=client(501);
    oldClient.getMe=async()=>{startedOldIdentity();await oldIdentityGate;return {type:'user',id:501,displayName:'Old',username:'old'};};
    departingOwner.attach(oldClient);
    const office=ResourceRuntime({session:officeSession,connect:async()=>{throw Error('unexpected owner acquisition');},
        preferences:()=>({async load(){return null;}}),createAttemptId:()=>crypto.randomUUID(),createDiagnostic:()=>()=>{},
        safeErrorSummary:()=>({code:'unavailable',errorClass:'Error'})})({view:'embedded'});
    try{
        await office.ready;
        await oldIdentityStarted;
        departingOwner.detach();
        currentOwner.attach(client(502));
        releaseOldIdentity();

        await waitForState(office,'ready');
        const connection=await office.getConnection();
        assert.equal(connection.remote,true);
        assert.equal(officeSession.getCoordinationState().ownerId,currentOwner.getCoordinationState().ownerId,
            'the Runtime joins the replacement owner after the earlier identity request fails');
    }finally{
        releaseOldIdentity();
        await office.close();
        officeSession.closeCoordination();departingOwner.closeCoordination();currentOwner.closeCoordination();
    }
});
