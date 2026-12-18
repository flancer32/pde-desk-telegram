import test from 'node:test';
import assert from 'node:assert/strict';
import {adapter, session} from '../../web/app/resource.mjs';
import ResourceRuntime from '../../web/app/resourceRuntime.mjs';
import {resourcePresentation} from '../../web/app/application.mjs';

function element() {
    return {append(){}, replaceChildren(){}, setAttribute(){}, remove(){}, dataset:{}, textContent:'', className:'', hidden:false};
}

test('execution Resource restores once before presentation and survives standalone presentation close', async() => {
    const config = {apiId:123, apiHash:'a'.repeat(32), phone:''};
    let clientConstructions = 0, connectCalls = 0;
    const client = {getMe:async()=>({type:'user',id:321,displayName:'Ada',username:'ada'}), getChat:async()=>{}, getUser:async()=>{},
        getPeer:async()=>{},getContacts:async()=>[], async *iterDialogs(){}, getHistory:async()=>[], getMessages:async()=>[], searchMessages:async()=>[],
        searchGlobal:async()=>[], sendText:async()=>{}, editMessage:async()=>{}, forwardMessagesById:async()=>[], readHistory:async()=>{}};
    const start = ResourceRuntime({session, preferences:()=>({load:async()=>config, loadCredentials:async()=>config}),
        createAttemptId:()=>`attempt-${++connectCalls}`, createDiagnostic:()=>()=>{}, safeErrorSummary:()=>({code:'unavailable',errorClass:'Error'}),
        connect:async options=>{
            assert.equal(options.silent,true,'automatic restoration must not request interactive authorization');
            assert.deepEqual(options.config,config);
            clientConstructions++;
            session.attach(/** @type {any} */ (client));
            return {remote:false,close:async()=>session.detach(),logout:async()=>session.detach()};
        }});
    const runtime = start({view:'embedded'});
    try {
        await runtime.ready;
        assert.equal(runtime.getState().status,'ready');
        const getMe = adapter.operations.find(operation=>operation.code==='get_me');
        assert.ok(getMe);
        const first = await getMe.execute({});
        assert.equal(first.outcome,'execution-success');
        assert.equal(first.data.id,'user:321');

        const document = {title:'', head:element(), createElement:()=>element()};
        const mounted = await resourcePresentation.mount({document, container:element(), runtime, logger:{}});
        await mounted.close();

        const second = await getMe.execute({});
        assert.equal(second.outcome,'execution-success');
        assert.equal(second.data.id,'user:321');
        assert.equal(clientConstructions,1,'presentation opening must not construct a competing client');
        assert.equal(session.isReady(),true,'closing presentation must leave the execution Resource connected');
    } finally {
        await runtime.close();
    }
    assert.equal(session.isReady(),false,'document lifecycle close owns Resource teardown');
});

test('explicit Resource actions delegate close and logout to a joined remote owner',async()=>{
    let closes=0,logouts=0,disabled=0,cleared=0,removed=0;
    const remote={remote:true,user:{id:5},async close(){closes++;},async logout(){logouts++;}};
    const remoteSession={isRemote:()=>true,isReady:()=>true,async joinConnection(){return remote;},onChange(){return()=>{};}};
    const make=()=>ResourceRuntime({session:remoteSession,connect:async()=>{throw Error('unexpected connect');},
        preferences:()=>({async load(){return null;},async loadCredentials(){return null;},async disableRestoration(){disabled++;},async clear(){cleared++;},async clearResourceData(){removed++;}}),
        createAttemptId:()=>crypto.randomUUID(),createDiagnostic:()=>()=>{},safeErrorSummary:()=>({code:'unavailable',errorClass:'Error'})})({view:'embedded'});
    const closeRuntime=make();
    await closeRuntime.ready;
    assert.equal(await closeRuntime.getConnection(),remote);
    await closeRuntime.closeConnection();
    assert.equal(closes,1);
    assert.equal(disabled,1);

    const logoutRuntime=make();
    await logoutRuntime.ready;
    await logoutRuntime.getConnection();
    await logoutRuntime.logout();
    assert.equal(logouts,1);
    assert.equal(cleared,0);
    assert.equal(removed,1);

    const removeRuntime=make();
    await removeRuntime.ready;
    await removeRuntime.getConnection();
    await removeRuntime.removeData();
    assert.equal(closes,3);
    assert.equal(removed,2);
});

test('cancelling interactive authorization does not disable existing restoration intent',async()=>{
    let disabled=0,saved=0;
    const session={isReady:()=>false,isRemote:()=>false,onChange(){return()=>{};},closeCoordination(){}};
    const runtime=ResourceRuntime({session,preferences:()=>({async load(){return null;},async loadCredentials(){return null;},async save(){saved++;},async disableRestoration(){disabled++;}}),
        connect:({signal})=>new Promise((resolve,reject)=>{
            const abort=()=>reject(Object.assign(Error('cancelled'),{code:'cancelled'}));
            if(signal.aborted)abort();else signal.addEventListener('abort',abort,{once:true});
        }),
        createAttemptId:()=>crypto.randomUUID(),createDiagnostic:()=>()=>{},safeErrorSummary:()=>({code:'cancelled',errorClass:'Error'})})({view:'standalone'});
    await runtime.ready;
    const controller=new AbortController();
    const pending=runtime.connectInteractive({config:{apiId:1,apiHash:'a'.repeat(32)},ui:{},signal:controller.signal});
    controller.abort();
    await assert.rejects(pending);
    assert.equal(disabled,0);
    assert.equal(saved,0);
    await runtime.close();
});

test('disconnect without an owner still removes local data without claiming provider confirmation',async()=>{
    let removed=0;
    const session={isRemote:()=>false,onChange(){return()=>{};},closeCoordination(){}};
    const runtime=ResourceRuntime({session,connect:async()=>{},preferences:()=>({load:async()=>null,disableRestoration:async()=>{},clearResourceData:async()=>{removed++;}}),
        createAttemptId:()=>crypto.randomUUID(),createDiagnostic:()=>()=>{},safeErrorSummary:()=>({code:'unavailable'})})({view:'standalone'});
    await runtime.ready;const result=await runtime.logout();
    assert.equal(result.cleaned,true);assert.equal(await result.confirmation,false);assert.equal(removed,1);await runtime.close();
});

test('disconnect removes local data without waiting for an unavailable owner and permits explicit reconnect',async()=>{
    const config={apiId:1,apiHash:'a'.repeat(32)}, counters={load:0,clear:0,disable:0,save:0,connect:0};let change,active=true;
    const remote={remote:true,user:{id:5},logout(){return new Promise(()=>{});},async close(){active=false;change({ready:false,owner:false,phase:'idle'});}};
    const session={onChange(fn){change=fn;return()=>{};},isRemote:()=>active,isReady:()=>active,async joinConnection(){return remote;},closeCoordination(){}};
    const saved={async load(){counters.load++;return null;},async loadCredentials(){return config;},async disableRestoration(){counters.disable++;},async clearResourceData(){counters.clear++;},async save(){counters.save++;}};
    const runtime=ResourceRuntime({session,preferences:()=>saved,connect:async()=>{counters.connect++;return {remote:false,close:async()=>{},logout:async()=>{}};},createAttemptId:()=>'',createDiagnostic:()=>()=>{},safeErrorSummary:()=>({code:'unavailable'})})({view:'standalone'});
    await runtime.ready;await runtime.getConnection();const result=await runtime.logout();assert.equal(result.cleaned,true);
    assert.deepEqual(counters,{load:1,clear:1,disable:1,save:0,connect:0});
    await runtime.connectInteractive({config,ui:{}});assert.equal(counters.connect,1);assert.equal(counters.save,1);await runtime.close();
});

test('confirmed disconnect clears saved intent and explicit connect saves it again',async()=>{
    const config={apiId:1,apiHash:'a'.repeat(32)};let savedConfig=config,restore=true,logouts=0,connects=0;
    const connection={remote:false,close:async()=>{},async logout(){logouts++;}};
    const session={onChange:()=>()=>{},isReady:()=>true,isRemote:()=>false,closeCoordination(){}};
    const saved={async load(){return restore?savedConfig:null;},async disableRestoration(){restore=false;},async clearResourceData(){savedConfig=null;restore=false;},async save(value){savedConfig=value;restore=true;}};
    const runtime=ResourceRuntime({session,preferences:()=>saved,connect:async()=>{connects++;return connection;},createAttemptId:()=>'',createDiagnostic:()=>()=>{},safeErrorSummary:()=>({code:'unavailable'})})({view:'standalone'});
    await runtime.ready;assert.equal(runtime.getState().status,'ready');await runtime.logout();assert.equal(logouts,1);assert.equal(runtime.getState().status,'not-configured');assert.equal(savedConfig,null);assert.equal(restore,false);
    await runtime.connectInteractive({config,ui:{}});assert.equal(connects,2);assert.equal(restore,true);assert.equal(runtime.getState().status,'ready');await runtime.close();
});


test('provider-confirmed logout reports cleanup failure and retries cleanup without another logout',async()=>{
    let logouts=0,cleanups=0,active=true;
    const connection={remote:true,async logout(){logouts++;active=false;},async close(){}};
    const session={onChange:()=>()=>{},isReady:()=>active,isRemote:()=>active,joinConnection:async()=>connection,closeCoordination(){}};
    const saved={load:async()=>null,disableRestoration:async()=>{},async clearResourceData(){cleanups++;if(cleanups===1)throw Error('blocked');}};
    const runtime=ResourceRuntime({session,preferences:()=>saved,connect:async()=>{},createAttemptId:()=>'',createDiagnostic:()=>()=>{},safeErrorSummary:()=>({code:'unavailable'})})({view:'standalone'});
    await runtime.ready;await runtime.getConnection();const result=await runtime.logout();assert.equal(result.cleaned,false);assert.equal(await result.confirmation,true);
    assert.equal(runtime.getState().category,'local_cleanup_incomplete');assert.equal(logouts,1);
    await runtime.removeData();assert.equal(cleanups,2);assert.equal(logouts,1);assert.equal(runtime.getState().status,'not-configured');await runtime.close();
});

test('local-only recovery attempts deletion when remote owner is unavailable',async()=>{
    let removed=0,disabled=0;
    const remote={remote:true,async close(){throw Error('owner unavailable');}};
    const session={onChange:()=>()=>{},isRemote:()=>true,isReady:()=>true,joinConnection:async()=>remote,closeCoordination(){}};
    const saved={load:async()=>null,disableRestoration:async()=>{disabled++;},clearResourceData:async()=>{removed++;}};
    const runtime=ResourceRuntime({session,preferences:()=>saved,connect:async()=>{},createAttemptId:()=>'',createDiagnostic:()=>()=>{},safeErrorSummary:()=>({code:'unavailable'})})({view:'standalone'});
    await runtime.ready;await runtime.getConnection();await runtime.removeData();assert.equal(disabled,1);assert.equal(removed,1);await runtime.close();
});

test('disconnect starts local cleanup without waiting for remote provider and accepts a later acknowledgement',async()=>{
    let resolveLogout,cleaned=false,closeRequested=false;
    const remote={remote:true,logout(){return new Promise(resolve=>{resolveLogout=resolve;});},async close(){closeRequested=true;}};
    const session={onChange:()=>()=>{},isRemote:()=>true,isReady:()=>true,joinConnection:async()=>remote,closeCoordination(){}};
    const saved={load:async()=>null,disableRestoration:async()=>{},clearResourceData:async()=>{cleaned=true;}};
    const runtime=ResourceRuntime({session,preferences:()=>saved,connect:async()=>{},createAttemptId:()=>'',createDiagnostic:()=>()=>{},safeErrorSummary:()=>({code:'unavailable'})})({view:'standalone'});
    await runtime.ready;await runtime.getConnection();const result=await runtime.logout();assert.equal(cleaned,true);assert.equal(closeRequested,true);assert.equal(result.cleaned,true);
    resolveLogout();assert.equal(await result.confirmation,true);await runtime.close();
});

test('previously disabled restoration does not join an existing remote owner',async()=>{
    let changed,joins=0;
    const session={onChange(fn){changed=fn;return()=>{};},isRemote:()=>true,joinConnection:async()=>{joins++;return {remote:true};},getCoordinationState:()=>({ownerId:'owner'}),closeCoordination(){}};
    const runtime=ResourceRuntime({session,connect:async()=>{},preferences:()=>({load:async()=>null,isRestorationDisabled:async()=>true}),createAttemptId:()=>'',createDiagnostic:()=>()=>{},safeErrorSummary:()=>({code:'unavailable'})})({view:'standalone'});
    await runtime.ready;changed({ready:true,owner:false,ownerId:'owner'});await new Promise(resolve=>setTimeout(resolve,0));
    assert.equal(joins,0);assert.equal(runtime.getState().status,'not-configured');await runtime.close();
});

test('a later Runtime does not rejoin a live remote owner after disconnect marker is stored',async()=>{
    let marker=false,joins=0;
    const saved={load:async()=>null,isRestorationDisabled:async()=>false,isDisconnected:()=>marker,markDisconnected(){marker=true;},clearDisconnectMarker(){marker=false;},disableRestoration:async()=>{},clearResourceData:async()=>{}};
    const session={onChange:()=>()=>{},isRemote:()=>true,isReady:()=>true,joinConnection:async()=>{joins++;return {remote:true,logout:async()=>{},close:async()=>{}};},suspend(){},resume(){},closeCoordination(){}};
    const make=()=>ResourceRuntime({session,preferences:()=>saved,connect:async()=>{},createAttemptId:()=>'',createDiagnostic:()=>()=>{},safeErrorSummary:()=>({code:'unavailable'})})({view:'standalone'});
    const first=make();await first.ready;await first.getConnection();await first.logout();const prior=joins;
    const later=make();await later.ready;assert.equal(await later.getConnection(),null);assert.equal(joins,prior);assert.equal(later.getState().status,'not-configured');
    await first.close();await later.close();
});

test('a disconnect marker event stops an already running owner',async()=>{
    let markerChange,closed=0,suspended=0;
    const connection={remote:false,close:async()=>{closed++;}};
    const session={onChange:()=>()=>{},isReady:()=>true,isRemote:()=>false,suspend(){suspended++;},closeCoordination(){}};
    const saved={isDisconnected:()=>false,load:async()=>({apiId:1,apiHash:'a'.repeat(32)}),onDisconnectMarkerChange(fn){markerChange=fn;return()=>{};}};
    const runtime=ResourceRuntime({session,preferences:()=>saved,connect:async()=>connection,createAttemptId:()=>'',createDiagnostic:()=>()=>{},safeErrorSummary:()=>({code:'unavailable'})})({view:'embedded'});
    await runtime.ready;assert.equal(runtime.getState().status,'ready');markerChange(true);await new Promise(resolve=>setTimeout(resolve,0));
    assert.equal(suspended,1);assert.equal(closed,1);assert.equal(runtime.getState().status,'not-configured');await runtime.close();
});

test('disconnect marker prevents an already pending restoration from creating a client',async()=>{
    let markerChange,release,connects=0;
    const session={onChange:()=>()=>{},isReady:()=>false,isRemote:()=>false,suspend(){},closeCoordination(){}};
    const saved={isDisconnected:()=>false,load:()=>new Promise(resolve=>{release=resolve;}),onDisconnectMarkerChange(fn){markerChange=fn;return()=>{};}};
    const runtime=ResourceRuntime({session,preferences:()=>saved,connect:async()=>{connects++;},createAttemptId:()=>'',createDiagnostic:()=>()=>{},safeErrorSummary:()=>({code:'unavailable'})})({view:'embedded'});
    markerChange(true);release({apiId:1,apiHash:'a'.repeat(32)});await runtime.ready;
    assert.equal(connects,0);assert.equal(runtime.getState().status,'not-configured');await runtime.close();
});

test('emergency cleanup does not wait for stalled startup and prevents late attachment',async()=>{
    let release,removed=0,marked=0,aborted=false;
    const session={onChange:()=>()=>{},isReady:()=>false,isRemote:()=>false,suspend(){},closeCoordination(){}};
    const saved={isDisconnected:()=>false,load:async()=>({apiId:1,apiHash:'a'.repeat(32)}),markDisconnected(){marked++;},disableRestoration:async()=>{},clearResourceData:async()=>{removed++;}};
    const runtime=ResourceRuntime({session,preferences:()=>saved,connect:({signal})=>new Promise(resolve=>{signal.addEventListener('abort',()=>{aborted=true;});release=()=>resolve({remote:false,close:async()=>{}});}),createAttemptId:()=>'',createDiagnostic:()=>()=>{},safeErrorSummary:()=>({code:'unavailable'})})({view:'embedded'});
    await new Promise(resolve=>setTimeout(resolve,0));await runtime.removeData();assert.equal(marked,1);assert.equal(removed,1);assert.equal(aborted,true);
    release();await runtime.ready;assert.equal(runtime.getState().status,'not-configured');await runtime.close();
});

test('emergency cleanup invalidates a stalled interactive connection before it can save',async()=>{
    let release,closed=0,savedCount=0;
    const session={onChange:()=>()=>{},isReady:()=>false,isRemote:()=>false,suspend(){},resume(){},closeCoordination(){}};
    const saved={load:async()=>null,clearDisconnectMarker(){},markDisconnected(){},disableRestoration:async()=>{},clearResourceData:async()=>{},save:async()=>{savedCount++;}};
    const runtime=ResourceRuntime({session,preferences:()=>saved,connect:()=>new Promise(resolve=>{release=()=>resolve({remote:false,close:async()=>{closed++;}});}),createAttemptId:()=>'',createDiagnostic:()=>()=>{},safeErrorSummary:()=>({code:'unavailable'})})({view:'standalone'});
    await runtime.ready;const pending=runtime.connectInteractive({config:{apiId:1,apiHash:'a'.repeat(32)},ui:{}});await new Promise(resolve=>setTimeout(resolve,0));
    await runtime.removeData();release();await assert.rejects(pending,{code:'cancelled'});assert.equal(savedCount,0);assert.equal(closed,1);assert.equal(runtime.getState().status,'not-configured');await runtime.close();
});

test('explicit reconnect can proceed after cleanup even if earlier restoration never finished',async()=>{
    let release,lateClosed=0,connects=0;
    const session={onChange:()=>()=>{},isReady:()=>true,isRemote:()=>false,suspend(){},resume(){},closeCoordination(){}};
    const saved={isDisconnected:()=>false,load:async()=>({apiId:1,apiHash:'a'.repeat(32)}),clearDisconnectMarker(){},markDisconnected(){},disableRestoration:async()=>{},clearResourceData:async()=>{},save:async()=>{}};
    const live={remote:false,close:async()=>{}};
    const runtime=ResourceRuntime({session,preferences:()=>saved,connect:({silent})=>{connects++;return silent?new Promise(resolve=>{release=()=>resolve({remote:false,close:async()=>{lateClosed++;}});}):Promise.resolve(live);},createAttemptId:()=>'',createDiagnostic:()=>()=>{},safeErrorSummary:()=>({code:'unavailable'})})({view:'standalone'});
    await new Promise(resolve=>setTimeout(resolve,0));await runtime.removeData();assert.equal(await runtime.connectInteractive({config:{apiId:1,apiHash:'a'.repeat(32)},ui:{}}),live);
    release();await runtime.ready;assert.equal(await runtime.getConnection(),live);assert.equal(lateClosed,1);assert.equal(connects,2);await runtime.close();
});
