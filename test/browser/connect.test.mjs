import test from 'node:test';
import assert from 'node:assert/strict';
import {createMtcuteClient, deviceModel} from '../../web/app/connect.mjs';
import {connect} from '../helpers/telegram-app.mjs';
import {createSession} from '../helpers/telegram-components.mjs';
import * as init from '../../web/app/init.mjs';
import {createDiagnostic} from '../../web/app/diagnostics.mjs';

function fixture() {
    const actions = [], diagnostics = [];
    let owned = false, attached = false;
    const locks = {async request(name, options, callback) {
        assert.equal(name, 'pde-telegram-desk'); assert.deepEqual(options, {ifAvailable: true});
        if (owned) return callback(null);
        owned = true; actions.push('lock');
        try {return await callback({});} finally {owned = false; actions.push('unlock');}
    }};
    const session = {isReady: () => attached, attach: () => {attached = true; actions.push('attach');}, detach: () => {attached = false; actions.push('detach');}};
    const client = {getMe: async () => {actions.push('authorize'); return {id: 123};}, notifyLoggedIn: async () => {}, destroy: async () => {assert.equal(owned, true); actions.push('destroy');}};
    const ui = {ask: async () => '', status: () => {}, feedback: () => {}, connected: () => {actions.push('identity');}};
    const options = /** @type {*} */ ({locks, session, config: {apiId: 1, apiHash: 'generated-config-marker', phone: ''}, ui, createClient: async () => client,
        diagnostic: (stage, details, level) => diagnostics.push({stage, details, level})});
    return {actions, diagnostics, session, client, options, owned: () => owned};
}

test('browser mtcute client uses bounded internal retries and surfaces flood waits immediately',()=>{
    let configured;
    class TelegramClientMock {
        constructor(params) {this.params=params;}
        withParams(params) {configured=params;return this;}
    }
    const client=createMtcuteClient(/** @type {any} */ (TelegramClientMock),{apiId:1,apiHash:'a'.repeat(32)},deviceModel('telegram2.the.desk.pde.network', '123456'));
    assert.deepEqual(configured,{maxRetryCount:2,floodSleepThreshold:0});
    assert.deepEqual(/** @type {any} */ (client).params,{apiId:1,apiHash:'a'.repeat(32),storage:'pde-telegram-desk',updates:false,logLevel:0,initConnectionOptions:{deviceModel:'telegram2.the.desk.pde.network 123456'}});
});

test('browser declaration stays declarative and setup keeps lock through authorized lifetime/teardown', async () => {
    assert.deepEqual(init.namespaces, [{prefix: 'Pde_Desk_Telegram_', target: './web/resource/', defaultExt: '.mjs'}]);
    assert.equal(init.adapter, 'Pde_Desk_Telegram_Adapter$');
    const f = fixture(); const handle = await connect(f.options);
    assert.deepEqual(f.actions, ['lock', 'authorize', 'identity', 'attach']);
    assert.equal(f.owned(), true); assert.equal(f.session.isReady(), true);
    await handle.close(); await handle.close();
    assert.deepEqual(f.actions, ['lock', 'authorize', 'identity', 'attach', 'detach', 'destroy', 'unlock']);
});

test('QR authorization attaches the authorized user on the existing client and keeps token data out of diagnostics', async () => {
    const f = fixture(), user = {id: 321};
    const url = 'tg://login?token=private-qr-token-marker';
    const logOutput = [];
    const capture = /** @type {{info: Function, warn: Function, error: Function}} */ (/** @type {unknown} */ ({
        info: (...args) => logOutput.push(args), warn: (...args) => logOutput.push(args), error: (...args) => logOutput.push(args),
    }));
    f.options.attempt = 'attempt-qr-test';
    const write = createDiagnostic('attempt-qr-test', 0, capture);
    f.options.diagnostic = (stage, details, level) => {f.diagnostics.push({stage, details, level}); write(stage, details, level);};
    f.client.getMe = async () => {throw {text: 'AUTH_KEY_UNREGISTERED'};};
    f.client.signInQr = async options => {
        options.onUrlUpdated(url, new Date(Date.now() + 30000));
        options.onQrScanned();
        return user;
    };
    f.options.ui.qrCode = value => {assert.equal(value, url);};
    const connection = await connect(f.options);
    assert.equal(f.session.isReady(), true);
    assert.ok(f.actions.includes('attach'));
    const events = f.diagnostics.map(({stage}) => stage);
    for (const stage of ['auth: qr_started', 'auth: qr_token_issued', 'auth: qr_scanned', 'auth: qr_completed', 'auth: authorized', 'session: attached'])
        assert.ok(events.includes(stage), stage);
    assert.ok(events.indexOf('auth: qr_started') < events.indexOf('auth: qr_token_issued'));
    assert.ok(events.indexOf('auth: authorized') < events.indexOf('session: attached'));
    assert.equal(JSON.stringify(f.diagnostics).includes('private-qr-token-marker'), false);
    assert.ok(logOutput.length > 0);
    assert.ok(logOutput.every(([, record]) => record.diagnosticId === 'attempt-qr-test'));
    assert.equal(JSON.stringify(logOutput).includes('private-qr-token-marker'), false);
    await connection.close();
});

test('contending tab cannot construct a Telegram client or replace an active session', async () => {
    const f = fixture(); const handle = await connect(f.options);
    let created = false;
    await assert.rejects(connect({...f.options, session: {isReady: () => false}, createClient: async () => {created = true; return f.client;}}), {code: 'unavailable'});
    assert.equal(created, false); assert.equal(f.session.isReady(), true);
    await assert.rejects(connect(f.options), {code: 'unavailable'});
    await handle.close();
});

test('same-partition Resource view joins the existing Session without creating an mtcute client',async()=>{
    const actions=[],identity={id:'user:321',name:'Ada',username:'ada'},connection={remote:true,async close(){actions.push('remote-close');},async logout(){actions.push('remote-logout');}};
    const session={isReady:()=>true,isRemote:()=>true,discoverOwner:async()=>({phase:'connected'}),readIdentity:async()=>identity,
        joinConnection:async()=>{actions.push('join');return {...connection,user:{id:identity.id,firstName:identity.name,username:identity.username}};}};
    const f=fixture();f.options.session=session;
    f.options.createClient=async()=>{assert.fail('a joined Resource view must not create a competing mtcute client');};
    f.options.ui.connected=user=>actions.push(['connected',user]);
    const joined=await connect(f.options);
    assert.equal(joined.remote,true);assert.equal(f.owned(),false);
    assert.deepEqual(actions,['join',['connected',{id:'user:321',firstName:'Ada',username:'ada'}]]);
    await joined.close();assert.deepEqual(actions.at(-1),'remote-close');
});

test('failed authentication destroys the client before releasing lock and omits upstream error data', async () => {
    const f = fixture(); f.client.getMe = async () => {throw new Error('generated-private-marker');};
    await assert.rejects(connect(f.options), (/** @type {*} */ error) => error.code === 'unavailable' && !error.message.includes('marker'));
    assert.deepEqual(f.actions, ['lock', 'destroy', 'unlock']);
    assert.equal(f.session.isReady(), false);
});

test('missing locks refuses setup without a client; teardown failures remain sanitized', async () => {
    const f = fixture();
    await assert.rejects(connect({...f.options, locks: null}), {code: 'unavailable'});
    assert.deepEqual(f.actions, []);
    f.client.destroy = async () => {throw new Error('generated-private-marker');};
    const handle = await connect(f.options);
    await assert.rejects(handle.close(), (/** @type {*} */ error) => error.code === 'unavailable' && !error.message.includes('marker'));
    assert.equal(f.owned(), false); assert.equal(f.session.isReady(), false);
});

test('failed client initialization reports its stage and safe category without credential or provider data', async () => {
    const f = fixture();
    const phone = '+491234567890';
    const logOutput = [];
    const capture = /** @type {{info: Function, warn: Function, error: Function}} */ (/** @type {unknown} */ ({
        info: (...args) => logOutput.push(args), warn: (...args) => logOutput.push(args), error: (...args) => logOutput.push(args),
    }));
    f.options.diagnostic = createDiagnostic('attempt-test', 0, capture);
    f.options.createClient = async () => {throw new Error(`provider ${f.options.config.apiHash} ${phone} private-response-marker`);};
    await assert.rejects(connect(f.options), {code: 'unavailable'});
    const output = JSON.stringify(logOutput);
    assert.ok(logOutput.some(([prefix, record]) => prefix === '[TelegramDesk] client: creation_failed'
        && record.diagnosticId === 'attempt-test' && record.reason === 'client_construction_failed' && record.errorName === 'Error'));
    assert.ok(logOutput.some(([prefix]) => prefix === '[TelegramDesk] connect: failed'));
    for (const secret of [f.options.config.apiHash, phone, 'private-response-marker']) assert.equal(output.includes(secret), false);
});

test('saved-session restoration does not prompt for a phone number when Telegram session is no longer authorized',async()=>{
    const f=fixture(); let prompts=0;
    f.client.getMe=async()=>{throw {text:'AUTH_KEY_UNREGISTERED'};};
    f.options.ui.ask=async()=>{prompts++;return 'never';};
    await assert.rejects(connect({...f.options,silent:true}),{code:'unavailable'});
    assert.equal(prompts,0);
    assert.deepEqual(f.actions,['lock','destroy','unlock']);
});

test('cancelling a pending human challenge destroys client before unlocking, permits a fresh attempt', async () => {
    const f = fixture();
    const controller = new AbortController();
    let requested;
    const phoneRequested = new Promise(resolve => {requested = resolve;});
    f.options.ui.ask = () => {requested(); return new Promise(() => {});};
    let selectedPhone = false;
    f.options.ui.setMethodSwitch = callback => {if (callback && !selectedPhone) {selectedPhone = true; callback();}};
    f.client.getMe = async () => {throw {text:'AUTH_KEY_UNREGISTERED'};};
    const pending = connect({...f.options, signal: controller.signal});
    await phoneRequested; controller.abort();
    await assert.rejects(pending, {code: 'cancelled'});
    assert.deepEqual(f.actions, ['lock', 'destroy', 'unlock']);
    f.client.getMe = async () => ({id: 123});
    const next = await connect(f.options); await next.close();
    assert.equal(f.owned(), false);
});

test('abort after authorization disables invocation immediately and performs teardown', async () => {
    const f = fixture(), controller = new AbortController();
    const connection = await connect({...f.options, signal: controller.signal});
    controller.abort();
    assert.equal(f.session.isReady(), false);
    await connection.close();
    assert.equal(f.owned(), false);
});

test('Telegram logout detaches before revocation and closes client on success or uncertain failure', async () => {
    for (const fails of [false, true]) {
        const f = fixture();
        f.client.logOut = async () => {
            assert.equal(f.session.isReady(), false); assert.equal(f.owned(), true);
            f.actions.push('logout');
            if (fails) throw new Error('generated-private-marker');
        };
        const connection = await connect(f.options);
        if (fails) await assert.rejects(connection.logout(), {code: 'execution_failed'});
        else await connection.logout();
        assert.deepEqual(f.actions.slice(-4), ['detach', 'logout', 'destroy', 'unlock']);
        assert.equal(f.owned(), false);
        await assert.rejects(connection.logout(), {code: 'unavailable'});
    }
});


test('aborting a stalled logout completes local teardown without claiming remote revocation', async () => {
    const f = fixture(), controller = new AbortController();
    f.client.logOut = () => new Promise(() => {});
    const connection = await connect({...f.options, signal: controller.signal});
    const logout = connection.logout(); controller.abort();
    await assert.rejects(logout, {code: 'execution_failed'});
    await connection.close(); assert.equal(f.owned(), false);
});

test('provider-confirmed invalid authorization permits local teardown',async()=>{
    const f=fixture();f.client.logOut=async()=>{f.actions.push('logout');throw {code:401,text:'AUTH_KEY_UNREGISTERED'};};
    const connection=await connect(f.options);await connection.logout();
    assert.deepEqual(f.actions.slice(-4),['detach','logout','destroy','unlock']);
});


test('local teardown does not mask a later provider acknowledgment',async()=>{
    const f=fixture();let finish;
    f.client.logOut=()=>new Promise(resolve=>{finish=resolve;});
    const connection=await connect(f.options);const revocation=connection.logout();
    await connection.close();assert.equal(f.owned(),false);
    finish({});await revocation;
});

test('remote close releases a real Session owner while logout is pending',async()=>{
    const channels=new Map();
    class Channel {
        constructor(name){this.listeners=new Set();this.group=channels.get(name)??new Set();this.group.add(this);channels.set(name,this.group);}
        addEventListener(_type,listener){this.listeners.add(listener);}
        postMessage(data){for(const peer of this.group)if(peer!==this)queueMicrotask(()=>{for(const listener of peer.listeners)listener({data:structuredClone(data)});});}
        close(){this.group.delete(this);}
    }
    const opts={channelName:`test-${crypto.randomUUID()}`,channelFactory:name=>new Channel(name)},owner=createSession(opts),viewer=createSession(opts),f=fixture();let finish;
    for(const name of ['getChat','getUser','getContacts','iterDialogs','getHistory','getMessages','searchMessages','searchGlobal','sendText','editMessage','forwardMessagesById','readHistory'])f.client[name]=async()=>{};
    f.options.session=owner;f.client.getMe=async()=>({type:'user',id:123,displayName:'Ada',username:null,raw:{}});f.client.logOut=()=>new Promise(resolve=>{finish=resolve;});
    const local=await connect(f.options);
    try {
        await viewer.discoverOwner();const remote=await viewer.joinConnection();
        const revocation=remote.logout();await new Promise(resolve=>setTimeout(resolve,0));
        await remote.close();assert.equal(f.owned(),false);assert.equal(owner.isReady(),false);
        finish({});await revocation;
    } finally {await local.close();owner.closeCoordination();viewer.closeCoordination();}
});
