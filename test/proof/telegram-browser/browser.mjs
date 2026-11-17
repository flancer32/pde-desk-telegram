// @ts-nocheck
const result = document.querySelector('#result');
const message = (id,chat,text) => ({id,chat,sender:{type:'user',id:7,displayName:'Ada',username:null},date:new Date('2026-11-16T10:00:00.000Z'),text,media:null});
const peer = {type:'chat',chatType:'group',id:-31,title:'Synthetic group',username:null,inputPeer:{peerId:31}};

try {
    const application = await import('/own/app/application.mjs');
    const {adapters,defaultExposition} = application;
    const {validateResourceComposition} = await import('/pde/desk/resource-composition.mjs');
    const {session} = await import('/own/app/resource.mjs');
    if (!validateResourceComposition(application)) throw Error('Desk Web rejected the Resource composition');
    if (adapters.length !== 1 || defaultExposition.length !== 1 || defaultExposition[0] !== 'get_me')
        throw Error('Resource composition or Default Exposition mismatch');
    const operations = Object.fromEntries(adapters[0].operations.map(operation => [operation.code,operation]));
    if (Object.keys(operations).length !== 11) throw Error('Expected eleven Resource Operations');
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
    session.detach();
    result.textContent = 'PASS browser Resource composition, eleven Operations, get_me Default Exposition, unavailable-session refusal, synthetic identity/peer read, and one acknowledged text effect';
} catch (error) {
    result.textContent = `FAIL ${error instanceof Error ? error.message : 'Browser proof failed'}`;
}
