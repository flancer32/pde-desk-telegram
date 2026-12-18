// @ts-nocheck
const result = document.querySelector('#result');
const message = (id,chat,text) => ({id,chat,sender:{type:'user',id:7,displayName:'Ada',username:null},date:new Date('2026-11-16T10:00:00.000Z'),text,media:null});
const peer = {type:'chat',chatType:'group',id:-31,title:'Synthetic group',username:null,inputPeer:{peerId:31}};

try {
    const application = await import('/own/app/application.mjs');
    const {adapters,defaultExposition,resourcePresentation} = application;
    const {validateResourceComposition} = await import('/pde/desk/resource-composition.mjs');
    const {session} = await import('/own/app/resource.mjs');
    if (!validateResourceComposition(application,{presentationRequired:false})) throw Error('Desk Web rejected the Resource composition');
    if (adapters.length !== 1)
        throw Error('Resource composition or Default Exposition mismatch');
    const operations = Object.fromEntries(adapters[0].operations.map(operation => [operation.code,operation]));
    const catalog = Object.keys(operations).sort();
    if (catalog.length !== 11 || JSON.stringify([...defaultExposition].sort()) !== JSON.stringify(catalog))
        throw Error('Default Exposition does not match the eleven-operation catalog');
    const unavailable = await operations.get_me.execute({});
    if (unavailable.outcome !== 'not-executed') throw Error('Unavailable Session did not fail fast');

    let effectCalls = 0;
    session.attach({
        getMe:async()=>({type:'user',id:12,displayName:'Ada Example',username:'ada'}),
        getChat:async()=>peer,
        getUser:async()=>({type:'user',id:12,displayName:'Ada Example',username:'ada'}),
        getPeer:async()=>{},getContacts:async()=>[],
        async *iterDialogs() {},
        getHistory:async()=>[],
        getMessages:async()=>[],
        searchMessages:async()=>[],
        searchGlobal:async()=>[],
        sendText:async(target,text)=>{effectCalls++;return message(51,target,text);},
        editMessage:async()=>undefined,
        forwardMessagesById:async()=>[],
        readHistory:async()=>undefined,
    });
    const identity = await operations.get_me.execute({});
    if (identity.outcome !== 'execution-success' || identity.data.id !== 'user:12')
        throw Error(`Synthetic identity read failed: ${JSON.stringify(identity)}`);
    const resolvedPeer = await operations.get_peer.execute({peerId:'group:31'});
    if (resolvedPeer.outcome !== 'execution-success' || resolvedPeer.data.peer.id !== 'group:31')
        throw Error('Synthetic peer read failed');
    const sent = await operations.send_text.execute({peerId:'group:31',text:'Synthetic browser message'});
    if (sent.outcome !== 'execution-success' || sent.evidence.effects !== 'confirmed' || effectCalls !== 1)
        throw Error('Synthetic text effect was not confirmed exactly once at Resource level');

    const [{default:Session},{default:Adapter},{definitions},{default:PortFactory},{default:Models}] = await Promise.all([
        import('/own/resource/Session.mjs'),import('/own/resource/Adapter.mjs'),import('/own/app/definition.mjs'),
        import('/own/resource/MtcuteClientPort.mjs'),import('/own/resource/Models.mjs'),
    ]);
    const mtcuteClientPortFactory = new PortFactory({models:Models(),mtPeerNotFoundErrorProvider:{resolve:async()=>class extends Error {}}});
    const rawA=new BroadcastChannel('pde-telegram-raw-probe'),rawB=new BroadcastChannel('pde-telegram-raw-probe');let rawReply=false;rawA.addEventListener('message',()=>rawReply=true);rawB.postMessage({probe:true});await new Promise(resolve=>setTimeout(resolve,50));rawA.close();rawB.close();
    const probe=new BroadcastChannel('pde-telegram-resource-v1');let probeReply=false;probe.addEventListener('message',event=>{if(event.data?.type==='telegram-session-state'&&event.data?.to==='probe')probeReply=true;});probe.postMessage({type:'telegram-session-discover',requester:'probe'});await new Promise(resolve=>setTimeout(resolve,100));probe.close();
    const peerSession=new Session({mtcuteClientPortFactory});
    try {
        await peerSession.discoverOwner();
        if(!peerSession.isRemote()||!peerSession.isReady())throw Error('Browser BroadcastChannel did not discover the active Resource Session: '+JSON.stringify({supported:typeof BroadcastChannel,window:typeof globalThis.window,rawReply,probeReply,owner:session.getCoordinationState(),peer:peerSession.getCoordinationState()}));
        const peerAdapter=new Adapter({session:peerSession,definitions}),peerOperations=Object.fromEntries(peerAdapter.operations.map(operation=>[operation.code,operation]));
        const sharedIdentity=await peerOperations.get_me.execute({});
        const sharedSend=await peerOperations.send_text.execute({peerId:'group:31',text:'Delegated browser message'});
        if(sharedIdentity.outcome!=='execution-success'||sharedIdentity.data.id!=='user:12'
            ||sharedSend.outcome!=='execution-success'||effectCalls!==2)
            throw Error('A second Resource view did not use the existing Telegram client');
    } finally {peerSession.closeCoordination();}

    const runtime={ready:Promise.resolve(),getState:()=>({status:'ready'}),onChange:()=>()=>{},
        async getConnection(){return {remote:false,user:{id:12,firstName:'Ada',username:'ada'}};},
        async loadCredentials(){return null;}};
    const resourceRoot=document.createElement('main');
    document.body.append(resourceRoot);
    const mounted=await resourcePresentation.mount({document,container:resourceRoot,runtime,logger:{}});
    await new Promise(resolve=>setTimeout(resolve,0));
    if(!resourceRoot.textContent.includes('Telegram account')||!resourceRoot.textContent.includes('Telegram is ready.'))
        throw Error('Telegram Account Resource presentation did not display authoritative readiness');
    if(!resourceRoot.textContent.includes('Telegram diagnostics')||!resourceRoot.textContent.includes('setup: initializing'))
        throw Error('Telegram Resource diagnostics were not visible on the Account page');
    if(document.querySelector('#pde-pages-template')||document.querySelector('[data-pde-page]'))
        throw Error('Telegram Resource presentation initialized or rendered common PDE pages');
    await mounted.close();
    if(effectCalls!==2)throw Error('Opening and closing the Resource page invoked a Telegram write');
    session.detach();
    result.textContent = 'PASS browser Resource composition, eleven Operations and Default Exposition, synthetic identity/peer read, acknowledged effect, shared Session read/effect over native BroadcastChannel, and Resource-first presentation without PDE page composition';
} catch (error) {
    result.textContent = `FAIL ${error instanceof Error ? error.message : 'Browser proof failed'}`;
}
