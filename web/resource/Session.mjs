/** @namespace Pde_Desk_Telegram_Session
 * @description Owns the private Telegram session and resource access.
 */
// @ts-check

export default class Session {
    /** @param {{channelName?:string,channelFactory?:(name:string)=>any,mtcuteClientPortFactory:{create:(client:any,assertCurrent:()=>void)=>any}}} deps */
    constructor({channelName='pde-telegram-resource-v1',channelFactory=name=>
        typeof globalThis.window !== 'undefined' && typeof globalThis.BroadcastChannel === 'function'
            ? new globalThis.BroadcastChannel(name) : null, mtcuteClientPortFactory}) {
        /** @type {Pde_Desk_Telegram_Client | undefined} */
        let client;
        let revision = 0, suspended = false;
        /** @type {any} */
        let port;
        /** @type {Map<string, {offset:Record<string, unknown>,operation:string,binding:string,revision:number,accountId:string,expiresAt:number}>} */
        const cursors = new Map();
        /** @param {string} code */
        const failure = code => Object.assign(new Error('Telegram session unavailable.'), {code});
        const id=crypto.randomUUID();
        const channel=channelFactory(channelName);
        let localPhase='idle',remoteOwner=null,remotePhase='idle',remoteActions=null,ownerClaimed=false,lastReleasedOwner=null;
        const pending=new Map();
        const listeners=new Set();
        const state=()=>Object.freeze({ready:!suspended&&(Boolean(client)||remoteOwner!==null&&remotePhase==='connected'),owner:localPhase!=='idle',ownerId:client||localPhase!=='idle'?id:remoteOwner,
            phase:client?'connected':localPhase!=='idle'?localPhase:remotePhase});
        const notify=()=>{const current=state();for(const listener of listeners)listener(current);};
        const post=value=>{try{channel?.postMessage(value);}catch{}};
        const announce=(phase,to)=>post({type:'telegram-session-state',owner:id,phase,...(to?{to}:{})});
        const settle=(requestId,value,error)=>{
            const item=pending.get(requestId);if(!item)return;pending.delete(requestId);clearTimeout(item.timer);
            if(error)item.reject(failure(error));else item.resolve(value);
        };
        const requestRemote=(owner,type,action,args,isEffect=false,onProgress=undefined)=>{
            if(!channel||!owner||(suspended&&type==='telegram-session-call'))return Promise.reject(failure('unavailable'));
            const requestId=crypto.randomUUID();
            return new Promise((resolve,reject)=>{
                const timer=setTimeout(()=>{pending.delete(requestId);reject(failure(isEffect?'unknown_outcome':action==='verifySession'?'verification_timeout':'unavailable'));},30000);
                pending.set(requestId,{resolve,reject,timer,onProgress});
                post(type==='telegram-session-call'?{type,owner,from:id,requestId,method:action,args}
                    :{type,owner,from:id,requestId,action});
            });
        };
        const allowedMethods=new Set(['readIdentity','readPeer','findPeers','readDialogs','readMessages','readMessagesById','searchMessages',
            'sendText','editMessage','forwardMessages','markRead','verifySession']);
        const effectMethods=new Set(['sendText','editMessage','forwardMessages','markRead']);
        const calls={
            readIdentity:()=>this.readIdentity(),readPeer:args=>this.readPeer(...args),findPeers:args=>this.findPeers(...args),
            readDialogs:args=>this.readDialogs(...args),readMessages:args=>this.readMessages(...args),readMessagesById:args=>this.readMessagesById(...args),
            verifySession:args=>this.verifySession(args[0],stage=>post({type:'telegram-session-progress',to:args[1],requestId:args[2],stage})),searchMessages:args=>this.searchMessages(...args),sendText:args=>this.sendText(...args),editMessage:args=>this.editMessage(...args),
            forwardMessages:args=>this.forwardMessages(...args),markRead:args=>this.markRead(...args),
        };
        if(channel)channel.addEventListener('message',async event=>{
            const message=event.data;
            if(message?.type==='telegram-session-discover'){
                if(localPhase!=='idle')announce(localPhase,message.requester);
            } else if(message?.type==='telegram-session-state'&&(!message.to||message.to===id)&&message.owner!==id){
                remoteOwner=message.owner;remotePhase=message.phase;notify();
            } else if(message?.type==='telegram-session-released'&&message.owner===remoteOwner){
                lastReleasedOwner=message.owner;remoteOwner=null;remotePhase='idle';notify();
            } else if(message?.type==='telegram-session-call'&&message.owner===id&&localPhase==='connected'&&allowedMethods.has(message.method)){
                try{const args=message.method==='verifySession'?[message.args?.[0],message.from,message.requestId]:message.args??[];const value=await calls[message.method](args);post({type:'telegram-session-result',to:message.from,requestId:message.requestId,value});}
                catch(error){const code=error&&typeof error==='object'&&'code'in error?String(error.code):effectMethods.has(message.method)?'unknown_outcome':'unavailable';
                    post({type:'telegram-session-result',to:message.from,requestId:message.requestId,error:code});}
            } else if(message?.type==='telegram-session-control'&&message.owner===id&&remoteActions&&
                (localPhase==='connected'&&['close','logout'].includes(message.action)||localPhase==='closing'&&message.action==='close')){
                try{await remoteActions[message.action]();post({type:'telegram-session-result',to:message.from,requestId:message.requestId,value:true});}
                catch(error){const code=error&&typeof error==='object'&&'code'in error?String(error.code):'unavailable';
                    post({type:'telegram-session-result',to:message.from,requestId:message.requestId,error:code});}
            } else if(message?.type==='telegram-session-progress'&&message.to===id){
                if(['provider_request','provider_response','projection_completed'].includes(message.stage))pending.get(message.requestId)?.onProgress?.(message.stage);
            } else if(message?.type==='telegram-session-result'&&message.to===id){settle(message.requestId,message.value,message.error);}
        });

        this.suspend=()=>{suspended=true;revision++;port=undefined;cursors.clear();notify();};
        this.resume=()=>{suspended=false;notify();};
        this.onChange=listener=>{listeners.add(listener);return()=>listeners.delete(listener);};
        this.getCoordinationState=state;
        this.discoverOwner=async()=>{
            if(!channel)return null;
            if(localPhase!=='idle')return state();
            remoteOwner=null;remotePhase='idle';notify();
            await new Promise(resolve=>{const timer=setTimeout(()=>{listeners.delete(listener);resolve();},40);const listener=value=>{if(value.ownerId){clearTimeout(timer);listeners.delete(listener);resolve();}};listeners.add(listener);
                post({type:'telegram-session-discover',requester:id,requestId:crypto.randomUUID()});});
            return remoteOwner?state():null;
        };
        this.waitForOwner=async signal=>{
            if(!channel)throw failure('unavailable');
            await this.discoverOwner();
            if(remoteOwner&&remotePhase==='connected')return;
            if(!remoteOwner)throw failure('unavailable');
            await new Promise((resolve,reject)=>{
                const change=current=>{if(current.ownerId===null){cleanup();reject(failure('unavailable'));}
                    else if(current.ready&&!current.owner){cleanup();resolve();}};
                const abort=()=>{cleanup();reject(failure('cancelled'));};
                const cleanup=()=>{listeners.delete(change);signal?.removeEventListener('abort',abort);};
                listeners.add(change);signal?.addEventListener('abort',abort,{once:true});
            });
        };
        this.claimOwner=()=>{if(!channel)return;ownerClaimed=true;lastReleasedOwner=null;localPhase='connecting';announce(localPhase);notify();};
        this.releaseOwner=()=>{if(!ownerClaimed)return;post({type:'telegram-session-released',owner:id});ownerClaimed=false;localPhase='idle';remoteActions=null;notify();};
        this.consumeOwnerHandoff=()=>{const handoff=lastReleasedOwner!==null||localPhase==='closing';lastReleasedOwner=null;return handoff;};
        this.setRemoteActions=actions=>{remoteActions=actions;};
        this.isRemote=()=>remoteOwner!==null&&remotePhase==='connected'&&!client;
        this.closeRemote=()=>this.isRemote() ? requestRemote(remoteOwner,'telegram-session-control','close',[]) : Promise.resolve();
        this.logoutRemote=()=>this.isRemote() ? requestRemote(remoteOwner,'telegram-session-control','logout',[],true) : Promise.reject(failure('unavailable'));
        this.joinConnection=async()=>{
            if(!this.isRemote())throw failure('unavailable');
            const identity=await this.readIdentity();
            const owner=remoteOwner;
            const control=action=>requestRemote(owner,'telegram-session-control',action,[],action==='logout');
            return Object.freeze({remote:true,user:{id:identity.id,firstName:identity.name,username:identity.username},
                close:()=>control('close'),logout:()=>control('logout')});
        };
        this.closeCoordination=()=>{this.releaseOwner();lastReleasedOwner=null;channel?.close();};
        post({type:'telegram-session-discover',requester:id,requestId:crypto.randomUUID()});

        this.isReady = () => !suspended && (client !== undefined || remoteOwner!==null&&remotePhase==='connected');
        /** @param {Pde_Desk_Telegram_Client} value */
        this.attach = value => {
            if (client || !value || typeof value.getMe !== 'function') throw failure('unavailable');
            client = value; ownerClaimed=true; revision += 1; port = undefined; cursors.clear();localPhase='connected';announce(localPhase);notify();
        };
        this.detach = ({deferRelease=false}={}) => {
            if (!client) {if(!deferRelease)this.releaseOwner();return;}
            client = undefined; port = undefined; cursors.clear(); revision += 1;
            if(deferRelease){localPhase='closing';notify();}
            else this.releaseOwner();
        };
        this.getMtcutePort = () => {
            if (!client || suspended) throw failure('unavailable');
            if (!port) {
                const started = revision;
                port = mtcuteClientPortFactory.create(/** @type {import('@mtcute/web').TelegramClient} */ (/** @type {unknown} */ (client)), () => {
                    if (started !== revision || !client) throw failure('unavailable');
                });
            }
            return port;
        };
        /** @param {() => Promise<any>} action */
        const read = async action => {
            if (!client || suspended) throw failure('unavailable');
            try { return await action(); }
            catch (error) {
                if (error && typeof error === 'object' && 'code' in error && /^telegram_rate_limited:[1-9][0-9]*$/u.test(String(error.code))) throw failure(String(error.code));
                if (error && typeof error === 'object' && 'code' in error && ['invalid_input','unavailable'].includes(String(error.code))) throw failure(String(error.code));
                throw failure('execution_failed');
            }
        };
        /** @param {() => Promise<any>} action */
        const effect = async action => {
            if (!client || suspended) throw failure('unavailable');
            try { return await action(); }
            catch (error) {
                const code = error && typeof error === 'object' && 'code' in error ? String(error.code) : '';
                if (['not_executed','unavailable','unknown_outcome','provider_rejected'].includes(code)) throw failure(code);
                throw failure('unknown_outcome');
            }
        };
        this.verifySession = async (attempt, progress=()=>{}) => {
            if (suspended) throw failure('verification_owner_unavailable');
            if (!client) {
                const owner = remoteOwner;
                if (!owner || remotePhase !== 'connected') throw failure('verification_owner_unavailable');
                const result = await requestRemote(owner,'telegram-session-call','verifySession',[attempt],false,progress);
                if (remoteOwner !== owner || remotePhase !== 'connected') throw failure('verification_owner_unavailable');
                return result;
            }
            const started = revision;
            const currentClient = /** @type {import('@mtcute/web').TelegramClient} */ (/** @type {unknown} */ (client));
            if(typeof currentClient.call !== 'function') throw failure('verification_unsupported');
            progress('provider_request');
            let response;
            try {response = await currentClient.call({_: 'account.getAuthorizations'});}
            catch(error) {
                const value=/** @type {any} */ (error);
                const code=typeof value?.code==='number' && typeof value?.text==='string' ? 'verification_rpc_rejected'
                    : value?.constructor?.name==='MtTimeoutError' ? 'verification_timeout'
                    : value?.name==='NetworkError' || value?.constructor?.name==='MtConnectionError' ? 'verification_transport' : 'verification_unknown';
                throw failure(code);
            }
            progress('provider_response');
            if (started !== revision || client !== currentClient) throw failure('verification_owner_unavailable');
            if(!Array.isArray(response?.authorizations))throw failure('verification_unknown');
            const current = response.authorizations.filter(item => item.current);
            if (current.length !== 1) throw failure(current.length ? 'verification_current_ambiguous' : 'verification_current_missing');
            const item = current[0];
            progress('projection_completed');
            return {appName:item.appName,appVersion:item.appVersion,deviceModel:item.deviceModel,platform:item.platform,
                systemVersion:item.systemVersion,dateCreated:item.dateCreated,dateActive:item.dateActive,ip:item.ip,verifiedAt:new Date().toISOString()};
        };
        this.readIdentity = () => client ? read(() => this.getMtcutePort().getIdentity()) : requestRemote(remoteOwner,'telegram-session-call','readIdentity',[]);
        this.readPeer = peerId => client ? read(async () => ({peer:await this.getMtcutePort().resolvePeer(peerId)}))
            : requestRemote(remoteOwner,'telegram-session-call','readPeer',[peerId]);
        this.findPeers = (query,limit=20) => client ? read(async () => ({items:await this.getMtcutePort().findPeers(query,limit)}))
            : requestRemote(remoteOwner,'telegram-session-call','findPeers',[query,limit]);

        /** @param {string|undefined} cursor @param {string} operation @param {string} binding */
        const consumeCursor = async (cursor,operation,binding) => {
            if (cursor === undefined) return undefined;
            const entry = typeof cursor === 'string' && cursor.length <= 256 ? cursors.get(cursor) : undefined;
            if (!entry || entry.operation !== operation || entry.binding !== binding || entry.revision !== revision || entry.expiresAt < Date.now()) {
                if (typeof cursor === 'string') cursors.delete(cursor);
                throw failure('invalid_input');
            }
            const accountId = (await this.getMtcutePort().getIdentity()).id;
            if (accountId !== entry.accountId) { cursors.delete(cursor); throw failure('invalid_input'); }
            cursors.delete(cursor);
            return entry.offset;
        };
        const makeCursor = (offset,operation,binding,started,accountId) => {
            if (!offset) return null;
            if (started !== revision || !client) throw failure('unavailable');
            const cursor = crypto.randomUUID();
            if (cursors.size >= 64) cursors.delete(cursors.keys().next().value);
            cursors.set(cursor,{offset,operation,binding,revision:started,accountId,expiresAt:Date.now()+15*60_000});
            return cursor;
        };
        this.readDialogs = (limit=20,cursor,unreadOnly=false) => !client
            ? requestRemote(remoteOwner,'telegram-session-call','readDialogs',[limit,cursor,unreadOnly]) : read(async () => {
            const binding = JSON.stringify({limit,unreadOnly});
            const started = revision;
            const offset = await consumeCursor(cursor,'list_dialogs',binding);
            const account = await this.getMtcutePort().getIdentity();
            const page = await this.getMtcutePort().listDialogs(limit,offset);
            const items = unreadOnly ? page.items.filter(item => item.unreadCount !== null && item.unreadCount > 0) : page.items;
            return {items,nextCursor:makeCursor(page.nextOffset,'list_dialogs',binding,started,account.id)};
        });
        this.readMessages = (peerId,limit=20,cursor) => !client
            ? requestRemote(remoteOwner,'telegram-session-call','readMessages',[peerId,limit,cursor]) : read(async () => {
            const binding = JSON.stringify({peerId,limit});
            const started = revision;
            const offset = await consumeCursor(cursor,'list_messages',binding);
            const account = await this.getMtcutePort().getIdentity();
            const page = await this.getMtcutePort().listMessages(peerId,limit,offset);
            return {items:page.items,nextCursor:makeCursor(page.nextOffset,'list_messages',binding,started,account.id)};
        });
        this.readMessagesById = (peerId,messageIds) => client ? read(async () => ({items:await this.getMtcutePort().getMessages(peerId,messageIds)}))
            : requestRemote(remoteOwner,'telegram-session-call','readMessagesById',[peerId,messageIds]);
        this.searchMessages = (query,peerId,limit=20,cursor) => !client
            ? requestRemote(remoteOwner,'telegram-session-call','searchMessages',[query,peerId,limit,cursor]) : read(async () => {
            const binding = JSON.stringify({query,peerId:peerId ?? null,limit});
            const started = revision;
            const offset = await consumeCursor(cursor,'search_messages',binding);
            const account = await this.getMtcutePort().getIdentity();
            const page = await this.getMtcutePort().searchMessages(query,peerId,limit,offset);
            return {items:page.items,nextCursor:makeCursor(page.nextOffset,'search_messages',binding,started,account.id)};
        });
        this.sendText = (peerId,text,replyToMessageId) => client ? effect(async () => ({message:await this.getMtcutePort().sendText(peerId,text,replyToMessageId)}))
            : requestRemote(remoteOwner,'telegram-session-call','sendText',[peerId,text,replyToMessageId],true);
        this.editMessage = (peerId,messageId,text) => client ? effect(async () => ({message:await this.getMtcutePort().editMessage(peerId,messageId,text)}))
            : requestRemote(remoteOwner,'telegram-session-call','editMessage',[peerId,messageId,text],true);
        this.forwardMessages = (sourcePeerId,messageIds,targetPeerId) => client ? effect(async () => ({messages:await this.getMtcutePort().forwardMessages(sourcePeerId,messageIds,targetPeerId)}))
            : requestRemote(remoteOwner,'telegram-session-call','forwardMessages',[sourcePeerId,messageIds,targetPeerId],true);
        this.markRead = (peerId,throughMessageId) => client ? effect(() => this.getMtcutePort().markRead(peerId,throughMessageId))
            : requestRemote(remoteOwner,'telegram-session-call','markRead',[peerId,throughMessageId],true);
    }
}

export const __deps__ = Object.freeze({default:Object.freeze({
    mtcuteClientPortFactory: 'Pde_Desk_Telegram_MtcuteClientPort$',
})});
