import test from 'node:test';
import assert from 'node:assert/strict';
import Setup, {accountIdentity, formatTime} from '../../web/app/setup.mjs';

function node() {
    return {hidden:false, open:false, value:'', textContent:'', innerHTML:'', dataset:{}, children:[],
        addEventListener(){}, removeEventListener(){}, remove(){}, after(){}, focus(){}, reset(){}, replaceChildren(){this.children=[];}, append(...items){this.children.push(...items);},
        setAttribute(){}, reportValidity(){return true;}, getContext(){return {clearRect(){}};}};
}

test('Account controls follow Resource readiness changes after setup has mounted', async()=>{
    const elements=new Map();
    const root={ownerDocument:{defaultView:{addEventListener(){},removeEventListener(){}},createElement:()=>node()},
        querySelector(/** @type {string} */ selector){if(!elements.has(selector)){const element=node();if(['[data-tg-close]','[data-tg-logout]','[data-tg-actions]'].includes(selector))element.hidden=true;elements.set(selector,element);}return elements.get(selector);},
        replaceChildren(){}};
    /** @type {((state:{status:string})=>void)|null} */ let runtimeListener=null;
    let state={status:'not-configured'};
    let joined=0;
    const runtime={ready:Promise.resolve(),getState:()=>state,
        async loadCredentials(){return null;},
        async getConnection(){joined++;return {user:{id:42,name:'Ada',username:'ada'},close:async()=>{},logout:async()=>{}};},
        onChange(/** @type {(state:{status:string})=>void} */ listener){runtimeListener=listener;return()=>{runtimeListener=null;};}};
    const session={onChange(){return()=>{};},async readIdentity(){return {id:42,name:'Ada',username:'ada'};}};
    const createDiagnostic=()=>()=>{};
    const create=Setup({installationId:async()=>'123456',session,countdownSeconds:()=>0,deliveryDescription:()=>'',resendAvailability:()=>false,
        createAttemptId:()=> 'attempt',createDiagnostic,safeCspDirective:(/** @type {string} */ value)=>value,safeCspResource:(/** @type {string} */ value)=>value,
        safeErrorSummary:()=>({code:'unavailable',errorClass:'Error'}),qrCodeProvider:{resolve:async()=>null}});
    const mounted=await create({root:/** @type {any} */ (root),runtime});
    assert.ok(root.innerHTML.indexOf('Desk in this browser') < root.innerHTML.indexOf('Browser installation code'));
    assert.match(root.innerHTML, /When you connect Telegram/);
    assert.match(root.innerHTML, /You do not need a PDE account, Office or invitation for this step/);
    assert.match(root.innerHTML, /Connecting Telegram does not authorize AI/);
    assert.equal(elements.get('[data-tg-installation-id]').textContent,'123456');
    assert.equal(elements.get('[data-tg-config]').hidden,false);
    assert.equal(elements.get('[data-tg-logout]').hidden,true);

    state={status:'ready'};
    const emitReady=/** @type {((state:{status:string})=>void)|null} */ (runtimeListener);
    if(typeof emitReady!=='function')throw new Error('Expected the Resource state listener to be subscribed.');
    emitReady(state);
    await new Promise(resolve=>setTimeout(resolve,10));

    assert.equal(joined,1);
    assert.equal(elements.get('[data-tg-config]').hidden,true);
    assert.equal(elements.get('[data-tg-logout]').hidden,false);
    assert.equal(elements.get('[data-tg-recovery]').hidden,true);
    await mounted.close();
    assert.equal(runtimeListener,null);
});

test('closing Account invalidates a pending Resource identity restore', async()=>{
    const elements=new Map();
    const root={ownerDocument:{defaultView:{addEventListener(){},removeEventListener(){}},createElement:()=>node()},
        querySelector(/** @type {string} */ selector){if(!elements.has(selector)){const element=node();if(['[data-tg-close]','[data-tg-logout]','[data-tg-actions]'].includes(selector))element.hidden=true;elements.set(selector,element);}return elements.get(selector);},
        replaceChildren(){}};
    /** @type {((state:{status:string})=>void)|null} */ let runtimeListener=null;
    /** @type {(identity:{id:number,name:string,username:string})=>void} */ let resolveIdentity=()=>{throw new Error('Identity lookup is not pending.');};
    /** @type {(value?:void|PromiseLike<void>)=>void} */ let identityStartedResolve;
    const identityStarted=new Promise(resolve=>{identityStartedResolve=resolve;});
    let state={status:'not-configured'};
    const runtime={ready:Promise.resolve(),getState:()=>state,async loadCredentials(){return null;},
        async getConnection(){return {close:async()=>{},logout:async()=>{}};},
        onChange(/** @type {(state:{status:string})=>void} */ listener){runtimeListener=listener;return()=>{runtimeListener=null;};}};
    const session={onChange(){return()=>{};},readIdentity(){identityStartedResolve();return new Promise(resolve=>{resolveIdentity=resolve;});}};
    const create=Setup({installationId:async()=>'123456',session,countdownSeconds:()=>0,deliveryDescription:()=>'',resendAvailability:()=>false,
        createAttemptId:()=> 'attempt',createDiagnostic:()=>()=>{},safeCspDirective:(/** @type {string} */ value)=>value,safeCspResource:(/** @type {string} */ value)=>value,
        safeErrorSummary:()=>({code:'unavailable',errorClass:'Error'}),qrCodeProvider:{resolve:async()=>null}});
    const mounted=await create({root:/** @type {any} */ (root),runtime});
    state={status:'ready'};
    const emitReady=/** @type {((state:{status:string})=>void)|null} */ (runtimeListener);
    if(typeof emitReady!=='function')throw new Error('Expected the Resource state listener to be subscribed.');
    emitReady(state);
    await identityStarted;
    await mounted.close();
    resolveIdentity({id:42,name:'Ada',username:'ada'});
    await new Promise(resolve=>setTimeout(resolve,10));

    assert.equal(elements.get('[data-tg-logout]').hidden,true);
    assert.equal(runtimeListener,null);
});

test('verification UI clears earlier success on failure and ignores a stale result', async()=>{
    const elements=new Map();let changed,resolvePending,mode='success';
    const root={ownerDocument:{defaultView:{addEventListener(){},removeEventListener(){}},createElement:()=>node()},
        querySelector(selector){if(!elements.has(selector)){const element=node();element.listeners={};element.addEventListener=(type,fn)=>{element.listeners[type]=fn;};elements.set(selector,element);}return elements.get(selector);},replaceChildren(){}};
    const session={onChange(fn){changed=fn;return()=>{};},async verifySession(){if(mode==='failure')throw Error('offline');if(mode==='pending')return new Promise(resolve=>{resolvePending=resolve;});return {verifiedAt:'2026-01-01T00:00:00Z',appName:'Desk'};}};
    const runtime={ready:Promise.resolve(),getState:()=>({status:'ready'}),getConnection:async()=>({user:{id:42,firstName:'Ada',username:null}}),loadCredentials:async()=>null,onChange:()=>()=>{}};
    const create=Setup({installationId:async()=>'123456',session,countdownSeconds:()=>0,deliveryDescription:()=>'',resendAvailability:()=>false,createAttemptId:()=>'',createDiagnostic:()=>()=>{},safeCspDirective:x=>x,safeCspResource:x=>x,safeErrorSummary:()=>({}),qrCodeProvider:{resolve:async()=>null}});
    const mounted=await create({root,runtime});
    const click=elements.get('[data-tg-verify]').listeners.click,status=elements.get('[data-tg-verification]');
    await new Promise(resolve=>setTimeout(resolve,0));assert.match(status.textContent,/Verified/);
    mode='failure';await click();assert.match(status.textContent,/Could not verify/);
    mode='pending';const pending=click();changed({ready:false,owner:false});resolvePending({verifiedAt:'2026-01-01T00:00:00Z'});await pending;
    assert.doesNotMatch(status.textContent,/Verified/);
    await mounted.close();
});


test('account identity preserves direct, restored and remote names without inventing fields',()=>{
    assert.deepEqual(accountIdentity({id:42,firstName:'Ada',lastName:'Lovelace',username:'ada'}),{name:'Ada Lovelace',username:'@ada',id:'42'});
    assert.deepEqual(accountIdentity({id:'user:42',name:'Ada Lovelace',username:null}),{name:'Ada Lovelace',username:'Not set',id:'42'});
    assert.deepEqual(accountIdentity({id:'user:42',firstName:'Ada Lovelace',username:'ada'}),{name:'Ada Lovelace',username:'@ada',id:'42'});
    assert.deepEqual(accountIdentity({id:'group:42',username:'ada'}),{name:'Not available',username:'@ada',id:'Not available'});
});


test('restoring a remote connection retains its supplied first name',async()=>{
    const elements=new Map();const root={ownerDocument:{defaultView:{addEventListener(){},removeEventListener(){}},createElement:()=>node()},querySelector(selector){if(!elements.has(selector))elements.set(selector,node());return elements.get(selector);},replaceChildren(){}};
    const runtime={ready:Promise.resolve(),getState:()=>({status:'ready'}),getConnection:async()=>({remote:true,user:{id:'user:42',firstName:'Ada Lovelace',username:null}}),onChange:()=>()=>{}};
    const session={onChange:()=>()=>{}};
    const create=Setup({installationId:async()=>'123456',session,countdownSeconds:()=>0,deliveryDescription:()=>'',resendAvailability:()=>false,createAttemptId:()=>'',createDiagnostic:()=>()=>{},safeCspDirective:x=>x,safeCspResource:x=>x,safeErrorSummary:()=>({}),qrCodeProvider:{resolve:async()=>null}});
    const mounted=await create({root,runtime});
    const fields=elements.get('[data-tg-identity]').children.map(item=>item.textContent);
    assert.deepEqual(fields,['Name','Ada Lovelace','Username','Not set','Telegram user ID','42']);
    await mounted.close();
});

test('account automatically checks once per ready episode and allows refresh and retry',async()=>{
    const elements=new Map();let changed,runtimeChanged,calls=0,state={status:'not-configured'},owner={ready:false,owner:false,ownerId:null},fail=false;
    const root={ownerDocument:{defaultView:{addEventListener(){},removeEventListener(){}},createElement:()=>node()},querySelector(selector){if(!elements.has(selector)){const element=node();element.listeners={};element.addEventListener=(type,fn)=>{element.listeners[type]=fn;};elements.set(selector,element);}return elements.get(selector);},replaceChildren(){}};
    const session={onChange(fn){changed=fn;return()=>{};},getCoordinationState:()=>owner,async verifySession(){calls++;if(fail)throw Error('offline');return {verifiedAt:'2026-01-01T00:00:00Z'};}};
    const runtime={ready:Promise.resolve(),getState:()=>state,loadCredentials:async()=>null,getConnection:async()=>({user:{id:42,firstName:'Ada',username:null}}),onChange(fn){runtimeChanged=fn;return()=>{};}};
    const create=Setup({installationId:async()=>'123456',session,countdownSeconds:()=>0,deliveryDescription:()=>'',resendAvailability:()=>false,createAttemptId:()=>'',createDiagnostic:()=>()=>{},safeCspDirective:x=>x,safeCspResource:x=>x,safeErrorSummary:()=>({}),qrCodeProvider:{resolve:async()=>null}});
    const mounted=await create({root,runtime});assert.equal(calls,0);
    owner={ready:true,owner:true,ownerId:'owner'};state={status:'ready'};runtimeChanged(state);await new Promise(resolve=>setTimeout(resolve,0));assert.equal(calls,1);
    changed(owner);runtimeChanged(state);await new Promise(resolve=>setTimeout(resolve,0));assert.equal(calls,1);
    const button=elements.get('[data-tg-verify]');assert.equal(button.textContent,'Refresh verification');fail=true;await button.listeners.click();assert.equal(calls,2);assert.equal(button.textContent,'Retry verification');
    fail=false;await button.listeners.click();assert.equal(calls,3);assert.equal(button.textContent,'Refresh verification');
    state={status:'not-configured'};owner={ready:false,owner:false,ownerId:null};changed(owner);owner={ready:true,owner:true,ownerId:'owner2'};state={status:'ready'};runtimeChanged(state);await new Promise(resolve=>setTimeout(resolve,0));assert.equal(calls,4);
    await mounted.close();
});

test('interactive authorization checks only after the session owner is ready',async()=>{
    const elements=new Map();let calls=0,ready=false;
    const root={ownerDocument:{defaultView:{addEventListener(){},removeEventListener(){}},createElement:()=>node()},querySelector(selector){if(!elements.has(selector)){const element=node();element.listeners={};element.addEventListener=(type,fn)=>{element.listeners[type]=fn;};elements.set(selector,element);}return elements.get(selector);},replaceChildren(){}};
    const session={onChange:()=>()=>{},getCoordinationState:()=>({ready,owner:true,ownerId:'owner'}),async verifySession(){assert.equal(ready,true);calls++;return {verifiedAt:'2026-01-01T00:00:00Z'};}};
    const runtime={ready:Promise.resolve(),getState:()=>({status:ready?'ready':'not-configured'}),loadCredentials:async()=>null,onChange:()=>()=>{},async connectInteractive({ui}){ui.connected({id:42,firstName:'Ada',username:null});assert.equal(calls,0);ready=true;return {close:async()=>{},logout:async()=>{}};}};
    const create=Setup({installationId:async()=>'123456',session,countdownSeconds:()=>0,deliveryDescription:()=>'',resendAvailability:()=>false,createAttemptId:()=>'',createDiagnostic:()=>()=>{},safeCspDirective:x=>x,safeCspResource:x=>x,safeErrorSummary:()=>({}),qrCodeProvider:{resolve:async()=>null}});
    const mounted=await create({root,runtime});const original=globalThis.FormData;
    try {globalThis.FormData=class {get(key){return key==='apiId'?'1':'a'.repeat(32);}};elements.get('[data-tg-config]').listeners.submit({preventDefault(){}});await new Promise(resolve=>setTimeout(resolve,0));assert.equal(calls,1);}
    finally {globalThis.FormData=original;await mounted.close();}
});


test('provider and verification times use a consistent explicit UTC format',()=>{
    assert.equal(formatTime('2026-01-02T03:04:05Z'),'2026/01/02 03:04:05 UTC');
    assert.equal(formatTime(1767323045000),'2026/01/02 03:04:05 UTC');
});

test('disconnect exposes only the recovery matching provider and cleanup evidence',async()=>{
    const elements=new Map();let mode='local_cleanup_incomplete',ready=true,logoutCalls=0,cleanupCalls=0;
    const root={ownerDocument:{defaultView:{addEventListener(){},removeEventListener(){},confirm(){return true;}},createElement:()=>node()},querySelector(selector){if(!elements.has(selector)){const element=node();element.listeners={};element.addEventListener=(type,fn)=>{element.listeners[type]=fn;};elements.set(selector,element);}return elements.get(selector);},replaceChildren(){}};
    const runtime={ready:Promise.resolve(),getState:()=>({status:ready?'ready':'failed'}),getConnection:async()=>({user:{id:42,firstName:'Ada',username:null}}),onChange:()=>()=>{},async logout(){logoutCalls++;ready=false;return {cleaned:false,confirmation:Promise.resolve(true)};},async removeData(){cleanupCalls++;},loadCredentials:async()=>null};
    const session={onChange:()=>()=>{},isReady:()=>ready,async verifySession(){return {verifiedAt:'2026-01-01T00:00:00Z'};}};
    const create=Setup({installationId:async()=>'123456',session,countdownSeconds:()=>0,deliveryDescription:()=>'',resendAvailability:()=>false,createAttemptId:()=>'',createDiagnostic:()=>()=>{},safeCspDirective:x=>x,safeCspResource:x=>x,safeErrorSummary:error=>({code:error.code}),qrCodeProvider:{resolve:async()=>null}});
    const mounted=await create({root,runtime});await new Promise(resolve=>setTimeout(resolve,0));
    elements.get('[data-tg-logout]').listeners.submit({preventDefault(){}});await new Promise(resolve=>setTimeout(resolve,0));
    assert.match(elements.get('[data-tg-status]').textContent,/ended the session.*cleanup is incomplete/i);assert.equal(elements.get('[data-tg-clear]').textContent,'Retry local cleanup');
    elements.get('[data-tg-clear]').listeners.click();await new Promise(resolve=>setTimeout(resolve,0));assert.equal(cleanupCalls,1);assert.equal(logoutCalls,1);
    await mounted.close();
});

test('local cleanup remains available while startup is stalled',async()=>{
    const elements=new Map();let release,cleanups=0;
    const root={ownerDocument:{defaultView:{addEventListener(){},removeEventListener(){},confirm(){return true;}},createElement:()=>node()},querySelector(selector){if(!elements.has(selector)){const element=node();element.listeners={};element.addEventListener=(type,fn)=>{element.listeners[type]=fn;};elements.set(selector,element);}return elements.get(selector);},replaceChildren(){}};
    const runtime={ready:new Promise(resolve=>{release=resolve;}),getState:()=>({status:'restoring'}),onChange:()=>()=>{},removeData:async()=>{cleanups++;}};
    const session={onChange:()=>()=>{}};
    const create=Setup({installationId:async()=>'123456',session,countdownSeconds:()=>0,deliveryDescription:()=>'',resendAvailability:()=>false,createAttemptId:()=>'',createDiagnostic:()=>()=>{},safeCspDirective:x=>x,safeCspResource:x=>x,safeErrorSummary:()=>({}),qrCodeProvider:{resolve:async()=>null}});
    const pending=create({root,runtime});assert.equal(elements.get('[data-tg-recovery]').hidden,false);
    elements.get('[data-tg-clear]').listeners.click();await new Promise(resolve=>setTimeout(resolve,0));assert.equal(cleanups,1);
    release();const mounted=await pending;await mounted.close();
});

test('local cleanup remains hidden during an interactive connection',async()=>{
    const elements=new Map();let release,cleanups=0;
    const root={ownerDocument:{defaultView:{addEventListener(){},removeEventListener(){},confirm(){return true;}},createElement:()=>node()},querySelector(selector){if(!elements.has(selector)){const element=node();element.listeners={};element.addEventListener=(type,fn)=>{element.listeners[type]=fn;};elements.set(selector,element);}return elements.get(selector);},replaceChildren(){}};
    const runtime={ready:Promise.resolve(),getState:()=>({status:'not-configured'}),loadCredentials:async()=>null,onChange:()=>()=>{},connectInteractive:()=>new Promise(resolve=>{release=resolve;}),removeData:async()=>{cleanups++;}};
    const session={onChange:()=>()=>{}};
    const create=Setup({installationId:async()=>'123456',session,countdownSeconds:()=>0,deliveryDescription:()=>'',resendAvailability:()=>false,createAttemptId:()=>'',createDiagnostic:()=>()=>{},safeCspDirective:x=>x,safeCspResource:x=>x,safeErrorSummary:()=>({}),qrCodeProvider:{resolve:async()=>null}});
    const mounted=await create({root,runtime});const original=globalThis.FormData;
    try {
        globalThis.FormData=class {get(key){return key==='apiId'?'1':'a'.repeat(32);}};
        elements.get('[data-tg-config]').listeners.submit({preventDefault(){}});
        assert.equal(elements.get('[data-tg-recovery]').hidden,true);
        assert.equal(cleanups,0);
        release({close:async()=>{},logout:async()=>{}});await new Promise(resolve=>setTimeout(resolve,0));
    } finally {globalThis.FormData=original;await mounted.close();}
});

test('scanned QR stays hidden when delayed rendering completes before the password challenge',async()=>{
    const elements=new Map();let ui,resolveRender,releaseConnection;
    const root={ownerDocument:{defaultView:{addEventListener(){},removeEventListener(){}},createElement:()=>node()},querySelector(selector){if(!elements.has(selector)){const element=node();element.listeners={};element.addEventListener=(type,fn)=>{element.listeners[type]=fn;};elements.set(selector,element);}return elements.get(selector);},replaceChildren(){}};
    const runtime={ready:Promise.resolve(),getState:()=>({status:'not-configured'}),loadCredentials:async()=>null,onChange:()=>()=>{},connectInteractive:options=>{ui=options.ui;return new Promise(resolve=>{releaseConnection=resolve;});}};
    const session={onChange:()=>()=>{}};
    const create=Setup({installationId:async()=>'123456',session,countdownSeconds:()=>0,deliveryDescription:()=>'',resendAvailability:()=>false,createAttemptId:()=>'',createDiagnostic:()=>()=>{},safeCspDirective:x=>x,safeCspResource:x=>x,safeErrorSummary:()=>({}),qrCodeProvider:{resolve:async()=>async()=>new Promise(resolve=>{resolveRender=resolve;})}});
    const mounted=await create({root,runtime});const original=globalThis.FormData;
    try {
        globalThis.FormData=class {get(key){return key==='apiId'?'1':'a'.repeat(32);}};
        elements.get('[data-tg-config]').listeners.submit({preventDefault(){}});
        ui.qrStarted();const rendering=ui.qrCode('tg://login?token=test',new Date(Date.now()+30000));
        await new Promise(resolve=>setTimeout(resolve,0));ui.qrScanned();ui.qrPassword();
        resolveRender();await rendering;
        assert.equal(elements.get('[data-tg-qr]').hidden,true);
    } finally {releaseConnection({close:async()=>{},logout:async()=>{}});globalThis.FormData=original;await mounted.close();}
});

test('saved credentials remain available after a failed reconnect and recovery is contextual', async()=>{
    const elements=new Map();
    const root={ownerDocument:{defaultView:{addEventListener(){},removeEventListener(){}},createElement:()=>node()},querySelector(selector){if(!elements.has(selector)){const element=node();element.listeners={};element.addEventListener=(type,fn)=>{element.listeners[type]=fn;};elements.set(selector,element);}return elements.get(selector);},replaceChildren(){}};
    const credentials={apiId:1,apiHash:'a'.repeat(32),phone:''};
    const runtime={ready:Promise.resolve(),getState:()=>({status:'not-configured'}),loadCredentials:async()=>credentials,onChange:()=>()=>{},connectInteractive:async()=>{throw Error('unavailable');}};
    const session={onChange:()=>()=>{}};
    const create=Setup({installationId:async()=>'123456',session,countdownSeconds:()=>0,deliveryDescription:()=>'',resendAvailability:()=>false,createAttemptId:()=>'',createDiagnostic:()=>()=>{},safeCspDirective:x=>x,safeCspResource:x=>x,safeErrorSummary:()=>({code:'unavailable'}),qrCodeProvider:{resolve:async()=>null}});
    const mounted=await create({root,runtime});
    assert.equal(elements.get('[data-tg-saved]').hidden,false);
    assert.equal(elements.get('[data-tg-recovery]').hidden,true);
    elements.get('[data-tg-reconnect]').listeners.click();
    await new Promise(resolve=>setTimeout(resolve,0));
    assert.equal(elements.get('[data-tg-saved]').hidden,false);
    assert.equal(elements.get('[data-tg-config]').hidden,true);
    assert.equal(elements.get('[data-tg-recovery]').hidden,false);
    await mounted.close();
});
