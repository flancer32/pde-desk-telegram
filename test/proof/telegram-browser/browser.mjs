// @ts-nocheck
const result = document.querySelector('#result');
const message = (id,chat,text) => ({id,chat,sender:{type:'user',id:7,displayName:'Ada',username:null},date:new Date('2026-11-16T10:00:00.000Z'),text,media:null});
const peer = {type:'chat',chatType:'group',id:-31,title:'Synthetic group',username:null,inputPeer:{peerId:31}};

try {
    const application = await import('/own/app/application.mjs');
    const {adapters,defaultExposition,presentation} = application;
    const {validateResourceComposition} = await import('/pde/desk/resource-composition.mjs');
    const {createDeskCapabilities} = await import('/pde/desk/capabilities.mjs');
    const {createDashboardReader} = await import('/pde/desk/dashboard.mjs');
    const {mountPdePages} = await import('/pde/desk/pdePages.mjs');
    const {resolveOfficeContext} = await import('/pde/desk/officeContext.mjs');
    const {getAdminAvailability} = await import('/pde/desk/adminAvailability.mjs');
    const {mountPolicyEditor} = await import('/pde/desk/policyEditor.mjs');
    const {mountDeskDiagnostics} = await import('/pde/desk/diagnosticsView.mjs');
    const {renderResourceSettingsMount} = await import('/pde/desk/resourceSettingsMount.mjs');
    const {session} = await import('/own/app/resource.mjs');
    if (!validateResourceComposition(application)) throw Error('Desk Web rejected the Resource composition');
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
        getContacts:async()=>[],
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

    const iframe = document.createElement('iframe');
    document.body.append(iframe);
    const ownerDocument = iframe.contentDocument;
    if (!ownerDocument) throw Error('Synthetic Office iframe document is unavailable');
    ownerDocument.body.innerHTML = '<main id="desk-app"></main>';
    const records = [
        {context:{deskId:'desk:synthetic',gate:'gate:synthetic',account:'account:synthetic',consumer:'consumer:first',office:'office:synthetic',desk:'telegram'},
            officeLabel:'Synthetic Office',consumerLabel:'Synthetic Consumer 1',enrollmentStatus:'enrolled',gateOAuthStatus:'approved',policy:['get_me','get_peer','find_peers','list_dialogs','list_messages','get_messages','search_messages','send_text','edit_message','forward_messages','mark_read']},
        {context:{deskId:'desk:synthetic',gate:'gate:synthetic',account:'account:synthetic',consumer:'consumer:second',office:'office:synthetic',desk:'telegram'},
            officeLabel:'Synthetic Office',consumerLabel:'Synthetic Consumer 2',enrollmentStatus:'enrolled',gateOAuthStatus:'approved',policy:['get_me','get_peer','find_peers','list_dialogs','list_messages','get_messages','search_messages','send_text','edit_message','forward_messages','mark_read']},
    ];
    const officeRevokes = [];
    const desk = {
        deskId:'desk:synthetic',publicJwk:null,
        snapshot:() => ({attachments:[{office:'office:synthetic',desk:'desk:synthetic',label:'Synthetic Office',officePublicJwk:{kty:'OKP',crv:'Ed25519',x:'office-key'}}],
            gates:[{gate:'gate:synthetic',publicJwk:{kty:'OKP',crv:'Ed25519',x:'gate-key'}}],gateOrigins:[{origin:'https://gate.example',gate:'gate:synthetic'}],
            consumers:records.map(record => ({...record,removed:false}))}),
        async detach(office) {officeRevokes.push(office);},
        async removeGate() {},
        listConsumerPolicies:() => records.map(record => ({...record,context:{...record.context},policy:[...record.policy]})),
        async updateConsumerPolicy(context,expected,codes) {
            const selected = records.find(record => record.context.consumer === context.consumer);
            if (!selected || JSON.stringify(selected.policy) !== JSON.stringify(expected)) throw Error('Synthetic stale Policy');
            selected.policy = [...codes];
            return 'synthetic-signed-policy-snapshot';
        },
    };
    const ownerApplication = {desk,sendPolicySnapshot:async()=>{}};
    const lifecycle = {status:'available'};
    const createTemplateRoot = document => {
        const root = document.createElement('div');
        root.innerHTML = '<nav aria-label="PDE Desk"></nav><main>' +
            ['/pde/about','/pde/dashboard','/pde/connect','/pde/settings','/pde/monitor']
                .map(route => `<section data-pde-page="${route}"></section>`).join('') + '</main>';
        return root;
    };
    const presentPdePages = options => mountPdePages({...options,templateRoot:createTemplateRoot(options.document)});
    const capabilities = createDeskCapabilities({createDashboardReader,mountPdePages:presentPdePages,resolveOfficeContext,
        getAdminAvailability,mountPolicyEditorView:mountPolicyEditor,mountDeskDiagnostics,renderResourceSettingsMount,
        getLifecycle:() => lifecycle,getApplication:() => ownerApplication,
        getAdapters:() => adapters,getPresentationWindow:() => null,trustedOfficeOrigins:[],windowObject:iframe.contentWindow,
        presentation:null,getPresentation:() => null,settingsState:{mounted:false,mounting:false}});
    const embeddedPresentation = presentation.mount({document:ownerDocument,container:ownerDocument.querySelector('#desk-app'),capabilities,mountPdePages:presentPdePages,
        route:'/pde/settings',ready:() => {}});
    await new Promise(resolve => setTimeout(resolve,0));
    const section = ownerDocument.querySelector('section[aria-label="Consumer Access Policy editor"]');
    if (!section) throw Error('Shared Operation Policy editor did not mount in Settings');
    const selects = [...section.querySelectorAll('input[type="checkbox"]')];
    if (selects.length !== 11 || !ownerDocument.body.textContent.includes('Access applies across chats available to this Telegram account'))
        throw Error('Policy editor did not show the complete catalog and Telegram consequences');
    if (!section.textContent.includes('Write actions can send, edit or forward messages')) throw Error('Effect consequences are not visible');
    if (!ownerDocument.body.textContent.includes('Office relationships') ||
        !ownerDocument.body.textContent.includes('Inspect Office public key') ||
        !ownerDocument.body.textContent.includes('Trusted Gate identities') ||
        !ownerDocument.body.textContent.includes('Inspect Gate public key'))
        throw Error('Telegram Settings did not expose complete Office and Gate identity inspection');
    if (!selects.find(input => input.value === 'get_me')?.checked || !selects.find(input => input.value === 'send_text')?.checked || !section.textContent.includes('Saved: 11 of 11 allowed.'))
        throw Error('The first enrollment did not start with its complete saved Policy');

    const standaloneRoot = document.createElement('main');
    document.body.append(standaloneRoot);
    const standaloneCapabilities = createDeskCapabilities({createDashboardReader,mountPdePages:presentPdePages,resolveOfficeContext,
        getAdminAvailability,mountPolicyEditorView:mountPolicyEditor,mountDeskDiagnostics,renderResourceSettingsMount,
        getLifecycle:() => lifecycle,getApplication:() => ownerApplication,
        getAdapters:() => adapters,getPresentationWindow:() => null,trustedOfficeOrigins:[],windowObject:window,
        presentation:null,getPresentation:() => null,settingsState:{mounted:false,mounting:false}});
    const standalonePresentation = presentation.mount({document,container:standaloneRoot,capabilities:standaloneCapabilities,mountPdePages:presentPdePages,route:'/pde/settings',ready:() => {}});
    await new Promise(resolve => setTimeout(resolve,0));
    const standaloneSection = standaloneRoot.querySelector('section[aria-label="Consumer Access Policy editor"]');
    if (!standaloneSection || standaloneRoot.textContent.includes('This document is not the active Desk Runtime Owner'))
        throw Error('Standalone owner could not mount the shared Policy editor');
    const enrollment = standaloneSection.querySelector('select');
    standaloneSection.querySelector('input[value="send_text"]').click();
    [...standaloneSection.querySelectorAll('button')].find(button => button.textContent === 'Review changes')?.click();
    [...standaloneSection.querySelectorAll('button')].find(button => button.textContent === 'Save changes')?.click();
    await new Promise(resolve => setTimeout(resolve,0));
    if (records[0].policy.includes('send_text') || records[0].policy.length !== 10) throw Error('Reviewed send_text removal did not save');
    enrollment.value = '1'; enrollment.dispatchEvent(new Event('change'));
    if (!standaloneSection.querySelector('input[value="send_text"]').checked || records[1].policy.length !== 11) throw Error('The second Consumer Access did not retain its saved Policy');
    standalonePresentation.render({route:'/pde/monitor'});
    standalonePresentation.render({route:'/pde/settings'});
    await new Promise(resolve => setTimeout(resolve,0));
    enrollment.value = '0'; enrollment.dispatchEvent(new Event('change'));
    if (standaloneSection.textContent.includes('Saved: 11 of 11 allowed.') || !standaloneSection.textContent.includes('Saved: 10 of 11 allowed.'))
        throw Error('Reopening Settings did not show the owner-confirmed saved Policy');

    const viewer = document.createElement('iframe');
    document.body.append(viewer);
    const viewerDocument = viewer.contentDocument;
    if (!viewerDocument) throw Error('Synthetic non-owner document is unavailable');
    viewerDocument.body.innerHTML = '<main id="desk-app"></main>';
    const viewerLifecycle = {status:'another-runtime-owner'};
    const viewerCapabilities = createDeskCapabilities({createDashboardReader,mountPdePages:presentPdePages,resolveOfficeContext,
        getAdminAvailability,mountPolicyEditorView:mountPolicyEditor,mountDeskDiagnostics,renderResourceSettingsMount,
        getLifecycle:() => viewerLifecycle,getApplication:() => null,
        getAdapters:() => adapters,getPresentationWindow:() => null,trustedOfficeOrigins:[],windowObject:viewer.contentWindow,
        presentation:null,getPresentation:() => null,settingsState:{mounted:false,mounting:false}});
    presentation.mount({document:viewerDocument,container:viewerDocument.querySelector('#desk-app'),capabilities:viewerCapabilities,mountPdePages:presentPdePages,
        route:'/pde/settings',ready:() => {}});
    await new Promise(resolve => setTimeout(resolve,0));
    if (viewerDocument.querySelector('.pde-policy-editor') || !viewerDocument.body.textContent.includes('Consumer Policy administration is unavailable'))
        throw Error('A non-owner document did not refuse Policy access');
    if (iframe.contentDocument !== ownerDocument || effectCalls !== 2)
        throw Error('Policy editing reloaded the owner document or called Telegram');
    session.detach();
    result.textContent = 'PASS browser Resource composition, eleven Operations and complete Default Exposition, unavailable-session refusal, synthetic identity/peer read, acknowledged effect, shared Session read/effect over native BroadcastChannel, and standalone/embedded owner-local Policy editing with non-owner refusal';
} catch (error) {
    result.textContent = `FAIL ${error instanceof Error ? error.message : 'Browser proof failed'}`;
}
