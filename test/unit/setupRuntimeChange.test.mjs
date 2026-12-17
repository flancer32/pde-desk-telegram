import test from 'node:test';
import assert from 'node:assert/strict';
import Setup from '../../web/app/setup.mjs';

function node() {
    return {hidden:false, open:false, value:'', textContent:'', innerHTML:'', dataset:{},
        addEventListener(){}, removeEventListener(){}, remove(){}, focus(){}, reset(){}, replaceChildren(){}, append(){},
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
    const create=Setup({session,countdownSeconds:()=>0,deliveryDescription:()=>'',resendAvailability:()=>false,
        createAttemptId:()=> 'attempt',createDiagnostic,safeCspDirective:(/** @type {string} */ value)=>value,safeCspResource:(/** @type {string} */ value)=>value,
        safeErrorSummary:()=>({code:'unavailable',errorClass:'Error'}),qrCodeProvider:{resolve:async()=>null}});
    const mounted=await create({root:/** @type {any} */ (root),runtime});
    assert.equal(elements.get('[data-tg-config]').hidden,false);
    assert.equal(elements.get('[data-tg-close]').hidden,true);
    assert.equal(elements.get('[data-tg-logout]').hidden,true);
    assert.equal(elements.get('[data-tg-actions]').hidden,true);

    state={status:'ready'};
    const emitReady=/** @type {((state:{status:string})=>void)|null} */ (runtimeListener);
    if(typeof emitReady!=='function')throw new Error('Expected the Resource state listener to be subscribed.');
    emitReady(state);
    await new Promise(resolve=>setTimeout(resolve,10));

    assert.equal(joined,1);
    assert.equal(elements.get('[data-tg-config]').hidden,true);
    assert.equal(elements.get('[data-tg-close]').hidden,false);
    assert.equal(elements.get('[data-tg-logout]').hidden,false);
    assert.equal(elements.get('[data-tg-actions]').hidden,false);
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
    const create=Setup({session,countdownSeconds:()=>0,deliveryDescription:()=>'',resendAvailability:()=>false,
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

    assert.equal(elements.get('[data-tg-close]').hidden,true);
    assert.equal(elements.get('[data-tg-logout]').hidden,true);
    assert.equal(elements.get('[data-tg-actions]').hidden,true);
    assert.equal(runtimeListener,null);
});

test('verification UI clears earlier success on failure and ignores a stale result', async()=>{
    const elements=new Map();let changed,resolvePending,mode='success';
    const root={ownerDocument:{defaultView:{addEventListener(){},removeEventListener(){}},createElement:()=>node()},
        querySelector(selector){if(!elements.has(selector)){const element=node();element.listeners={};element.addEventListener=(type,fn)=>{element.listeners[type]=fn;};elements.set(selector,element);}return elements.get(selector);},replaceChildren(){}};
    const session={onChange(fn){changed=fn;return()=>{};},async verifySession(){if(mode==='failure')throw Error('offline');if(mode==='pending')return new Promise(resolve=>{resolvePending=resolve;});return {verifiedAt:'2026-01-01T00:00:00Z',appName:'Desk'};}};
    const runtime={ready:Promise.resolve(),getState:()=>({status:'not-configured'}),loadCredentials:async()=>null,onChange:()=>()=>{}};
    const create=Setup({session,countdownSeconds:()=>0,deliveryDescription:()=>'',resendAvailability:()=>false,createAttemptId:()=>'',createDiagnostic:()=>()=>{},safeCspDirective:x=>x,safeCspResource:x=>x,safeErrorSummary:()=>({}),qrCodeProvider:{resolve:async()=>null}});
    const mounted=await create({root,runtime});
    const click=elements.get('[data-tg-verify]').listeners.click,status=elements.get('[data-tg-verification]');
    await click();assert.match(status.textContent,/Telegram confirmed/);
    mode='failure';await click();assert.match(status.textContent,/could not be verified/);
    mode='pending';const pending=click();changed({ready:false,owner:false});resolvePending({verifiedAt:'2026-01-01T00:00:00Z'});await pending;
    assert.doesNotMatch(status.textContent,/Telegram confirmed/);
    await mounted.close();
});
