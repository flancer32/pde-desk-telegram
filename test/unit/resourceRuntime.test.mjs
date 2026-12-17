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
        getContacts:async()=>[], async *iterDialogs(){}, getHistory:async()=>[], getMessages:async()=>[], searchMessages:async()=>[],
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
    await logoutRuntime.logout();
    assert.equal(logouts,1);
    assert.equal(cleared,0);
    assert.equal(removed,1);

    const removeRuntime=make();
    await removeRuntime.ready;
    await removeRuntime.removeData();
    assert.equal(closes,2);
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

test('logout without an owner does not clear local data or claim success',async()=>{
    let cleared=0;
    const session={isRemote:()=>false,onChange(){return()=>{};},closeCoordination(){}};
    const runtime=ResourceRuntime({session,connect:async()=>{},preferences:()=>({load:async()=>null,disableRestoration:async()=>{},clear:async()=>{cleared++;}}),
        createAttemptId:()=>crypto.randomUUID(),createDiagnostic:()=>()=>{},safeErrorSummary:()=>({code:'unavailable'})})({view:'standalone'});
    await runtime.ready;
    await assert.rejects(runtime.logout(),{code:'unavailable'});
    assert.equal(cleared,0);
    await runtime.close();
});

test('disconnect preserves data on uncertain remote logout and requires explicit reconnect',async()=>{
    const config={apiId:1,apiHash:'a'.repeat(32)}, counters={load:0,clear:0,disable:0,save:0,connect:0};let change,active=true;
    const remote={remote:true,user:{id:5},async logout(){active=false;change({ready:false,owner:false,phase:'idle'});throw Error('timeout');},async close(){}};
    const session={onChange(fn){change=fn;return()=>{};},isRemote:()=>active,isReady:()=>active,async joinConnection(){return remote;},closeCoordination(){}};
    const saved={async load(){counters.load++;return null;},async loadCredentials(){return config;},async disableRestoration(){counters.disable++;},async clear(){counters.clear++;},async save(){counters.save++;}};
    const runtime=ResourceRuntime({session,preferences:()=>saved,connect:async()=>{counters.connect++;return {remote:false,close:async()=>{},logout:async()=>{}};},createAttemptId:()=>'',createDiagnostic:()=>()=>{},safeErrorSummary:()=>({code:'unavailable'})})({view:'standalone'});
    await runtime.ready;await runtime.getConnection();await assert.rejects(runtime.logout());
    assert.deepEqual(counters,{load:1,clear:0,disable:1,save:0,connect:0});
    await runtime.connectInteractive({config,ui:{}});assert.equal(counters.connect,1);assert.equal(counters.save,1);
    await runtime.close();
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
    await runtime.ready;await runtime.getConnection();await assert.rejects(runtime.logout(),{code:'local_cleanup_incomplete'});
    assert.equal(runtime.getState().category,'local_cleanup_incomplete');assert.equal(logouts,1);
    await runtime.removeData();assert.equal(cleanups,2);assert.equal(logouts,1);assert.equal(runtime.getState().status,'not-configured');await runtime.close();
});
