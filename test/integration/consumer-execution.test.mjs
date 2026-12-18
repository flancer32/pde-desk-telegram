import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID, webcrypto} from 'node:crypto';
import Container from '@teqfw/di';
import {adapter, session} from '../../web/app/resource.mjs';
import {defaultExposition} from '../../web/app/application.mjs';

const deskCore = new URL('../../node_modules/@flancer32/pde-desk-core/src/', import.meta.url).href;
const wireSource = new URL('../../node_modules/@flancer32/pde-wire/src/', import.meta.url).href;

test('current Desk Core passes consumerId and lets an unrelated invocation complete independently', async()=>{
    const container = new Container({namespaces:[
        {prefix:'Pde_Desk_Core_', target:deskCore, defaultExt:'.mjs'},
        {prefix:'Pde_Wire_', target:wireSource, defaultExt:'.mjs'},
    ]});
    container.enableTestMode();
    container.register('Pde_Wire_Api_Crypto$', webcrypto);
    const [wire, createDesk] = await Promise.all([
        container.get('Pde_Wire_Wire$'),
        container.get('Pde_Desk_Core_Desk__createDesk$'),
    ]);
    const deskIdentity = {...await wire.createIdentity(), deskId:randomUUID()};
    const gateIdentity = await wire.createIdentity();
    const office = randomUUID();
    const account = randomUUID();
    const consumerId = randomUUID();
    const delivery = {office, desk:'telegram', communication:'test-channel'};
    const context = {gate:gateIdentity.id, account, consumer:consumerId, office, desk:'telegram'};
    let resolveIdentity = /** @type {(value:any)=>void} */ (()=>{});
    let identityStarted = false;
    let sendCalls = 0;
    const identity = new Promise(resolve=>{resolveIdentity=resolve;});
    session.attach({
        getMe:()=>{identityStarted=true; return identity;},
        getUser:async id=>({type:'user', id:Number(id), displayName:'Controlled peer', username:null}),
        getChat:async id=>({type:'chat', chatType:'group', id:-Number(id), title:'Controlled chat', username:null}),
        getPeer:async()=>{},getContacts:async()=>[], iterDialogs:async function*(){}, getHistory:async()=>[], getMessages:async()=>[],
        searchMessages:async()=>[], searchGlobal:async()=>[], editMessage:async()=>{}, forwardMessagesById:async()=>[],
        readHistory:async()=>{},
        sendText:async()=>{sendCalls++; throw Error('Unexpected denied send');},
    });
    const executionContexts = [];
    const resourceAdapter = {operations:adapter.operations.map(operation=>({...operation,
        execute(args, executionContext) {
            executionContexts.push(executionContext);
            return operation.execute(args, executionContext);
        },
    }))};
    const desk = createDesk({identity:deskIdentity, adapters:[resourceAdapter], defaultExposition});
    try {
        await desk.attach({office, desk:'telegram', label:'Telegram Desk'});
        await desk.trustGate(gateIdentity.publicJwk);
        desk.openCommunication(delivery);

        const invocation = (operation, args) => wire.message('invocation.request', context, {
            deskId:deskIdentity.deskId, invocation:randomUUID(), operation, arguments:args,
        });
        const discovery = wire.message('discovery.request', context, {deskId:deskIdentity.deskId});
        const discovered = await desk.receive(await wire.sign(discovery, gateIdentity), delivery);
        const discoveryResult = await wire.verify(discovered, deskIdentity.publicJwk);
        assert.equal(discoveryResult.body.ok, true);
        const sortedExposition = [...defaultExposition].sort();
        assert.deepEqual(discoveryResult.body.operations.map(operation => operation.code), sortedExposition);
        assert.deepEqual(desk.listConsumerPolicies()[0].policy, sortedExposition);

        const slowRequest = invocation('get_me', {});
        const slow = desk.receive(await wire.sign(slowRequest, gateIdentity), delivery);
        let startupTimer;
        let monitoring = true;
        const started = await Promise.race([
            new Promise(resolve=>{
                const check = () => {
                    if (identityStarted) resolve({kind:'started'});
                    else if (monitoring) setImmediate(check);
                };
                check();
            }),
            slow.then(value=>({kind:'completed', value})),
            new Promise(resolve=>{startupTimer=setTimeout(()=>resolve({kind:'timeout'}), 1000);}),
        ]);
        monitoring = false;
        clearTimeout(startupTimer);
        assert.equal(started.kind, 'started', started.kind === 'completed'
            ? `the identity Operation completed early: ${JSON.stringify(await wire.verify(started.value, deskIdentity.publicJwk))}`
            : 'the controlled Telegram identity call did not start independently');
        const policy = desk.listConsumerPolicies()[0];
        assert.equal(policy.context.consumer, consumerId);
        assert.deepEqual(policy.policy, sortedExposition);
        await desk.updateConsumerPolicy(policy.context, defaultExposition, ['get_me', 'get_peer']);
        assert.deepEqual(desk.listConsumerPolicies()[0].policy, ['get_me', 'get_peer']);
        const attachment=desk.snapshot().attachments.find(item=>item.office===office);
        await desk.setDefaultExposition(office,defaultExposition,{expectedRelationshipRevision:attachment.relationshipRevision,
            expectedDefaultExposition:attachment.defaultExposition});
        assert.deepEqual(desk.listConsumerPolicies()[0].policy, ['get_me', 'get_peer']);

        const fastRequest = invocation('get_peer', {peerId:'user:42'});
        const fast = desk.receive(await wire.sign(fastRequest, gateIdentity), delivery);
        let timer;
        const independent = await Promise.race([
            fast.then(value=>({kind:'result', value})),
            new Promise(resolve=>{timer=setTimeout(()=>resolve({kind:'timeout'}), 1000);}),
        ]);
        clearTimeout(timer);
        assert.equal(independent.kind, 'result', 'a pending Telegram identity request delayed another Desk invocation');
        const fastResult = await wire.verify(independent.value, deskIdentity.publicJwk);
        assert.equal(fastResult.body.outcome, 'success');
        assert.deepEqual(fastResult.body.result, {peer:{id:'user:42',kind:'user',name:'Controlled peer',username:null}});

        const refusal = invocation('send_text', {peerId:'user:42', text:'not authorized'});
        const refused = await desk.receive(await wire.sign(refusal, gateIdentity), delivery);
        const refusalResult = await wire.verify(refused, deskIdentity.publicJwk);
        assert.equal(refusalResult.body.outcome, 'not_executed');
        assert.equal(sendCalls, 0);

        assert.equal(executionContexts.length, 2);
        for (const executionContext of executionContexts) {
            assert.equal(executionContext.consumer.consumerId, consumerId);
            assert.equal(Object.isFrozen(executionContext), true);
            assert.equal(Object.isFrozen(executionContext.consumer), true);
        }

        resolveIdentity({type:'user', id:7, displayName:'Controlled account', username:null});
        const slowResult = await wire.verify(await slow, deskIdentity.publicJwk);
        assert.equal(slowResult.body.outcome, 'success');

        session.detach();
        const disconnected = await desk.receive(await wire.sign(invocation('get_me', {}), gateIdentity), delivery);
        const disconnectedResult = await wire.verify(disconnected, deskIdentity.publicJwk);
        assert.equal(disconnectedResult.body.outcome, 'not_executed');
    } finally {
        resolveIdentity?.({type:'user', id:7, displayName:'Controlled account', username:null});
        desk.closeCommunication(delivery);
        session.detach();
    }
});

test('restored attachment uses current default catalog for new Consumers and preserves saved Policies', async()=>{
    const container = new Container({namespaces:[
        {prefix:'Pde_Desk_Core_', target:deskCore, defaultExt:'.mjs'},
        {prefix:'Pde_Wire_', target:wireSource, defaultExt:'.mjs'},
    ]});
    container.enableTestMode();
    container.register('Pde_Wire_Api_Crypto$', webcrypto);
    const [wire, createDesk] = await Promise.all([container.get('Pde_Wire_Wire$'), container.get('Pde_Desk_Core_Desk__createDesk$')]);
    const identity = {...await wire.createIdentity(), deskId:randomUUID()};
    const gate = await wire.createIdentity();
    const office = randomUUID(), delivery = {office, desk:'telegram', communication:'restore-test'};
    const account = randomUUID();
    const makeContext = consumer => ({gate:gate.id, account, consumer, office, desk:'telegram'});
    const first = createDesk({identity, adapters:[{operations:adapter.operations}], defaultExposition});
    await first.attach({office, desk:'telegram', label:'Telegram Desk'});
    await first.trustGate(gate.publicJwk);
    first.openCommunication(delivery);
    const nonemptyContext = makeContext(randomUUID()), emptyContext = makeContext(randomUUID());
    const discover = async context => {
        const request = wire.message('discovery.request', context, {deskId:identity.deskId});
        return wire.verify(await first.receive(await wire.sign(request, gate), delivery), identity.publicJwk);
    };
    await discover(nonemptyContext);
    await discover(emptyContext);
    await first.updateConsumerPolicy(first.listConsumerPolicies().find(item => item.context.consumer === nonemptyContext.consumer).context,
        defaultExposition, ['get_me']);
    await first.updateConsumerPolicy(first.listConsumerPolicies().find(item => item.context.consumer === emptyContext.consumer).context,
        defaultExposition, []);
    const savedAttachment=first.snapshot().attachments.find(item=>item.office===office);
    await first.setDefaultExposition(office,['get_me'],{expectedRelationshipRevision:savedAttachment.relationshipRevision,
        expectedDefaultExposition:savedAttachment.defaultExposition});
    const restored = createDesk({identity, adapters:[{operations:adapter.operations}], defaultExposition, state:first.snapshot()});
    first.closeCommunication(delivery);
    restored.openCommunication(delivery);
    try {
        const newContext = makeContext(randomUUID());
        const request = wire.message('discovery.request', newContext, {deskId:identity.deskId});
        const result = await wire.verify(await restored.receive(await wire.sign(request, gate), delivery), identity.publicJwk);
        assert.deepEqual(result.body.operations.map(operation => operation.code), ['get_me']);
        const policies = restored.listConsumerPolicies();
        assert.deepEqual(policies.find(item => item.context.consumer === nonemptyContext.consumer).policy, ['get_me']);
        assert.deepEqual(policies.find(item => item.context.consumer === emptyContext.consumer).policy, []);
    } finally {
        restored.closeCommunication(delivery);
    }
});
