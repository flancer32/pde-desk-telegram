/** @namespace Pde_Desk_Telegram_Web_app_resourceRuntime
 * @description Owns document-scoped Telegram startup, session control and teardown.
 */
// @ts-check

/** @param {{session:any,connect:any,preferences:any,createAttemptId:()=>string,createDiagnostic:any,safeErrorSummary:any}} deps */
export default function ResourceRuntime({session,connect,preferences,createAttemptId,createDiagnostic,safeErrorSummary}) {
    /** @param {{view:'standalone'|'embedded',logger?:any}} options */
    return function startResourceRuntime({view,logger}) {
        const saved=preferences();
        const diagnostic=createDiagnostic(createAttemptId(),undefined,logger?.forSource?.('Pde_Desk_Telegram_Resource_Runtime'));
        /** @type {'starting'|'not-configured'|'restoring'|'ready'|'failed'|'closed'} */ let status='starting';
        /** @type {string|undefined} */ let failureCategory;
        /** @type {Awaited<ReturnType<typeof connect>>|null} */ let connection=null;
        /** @type {AbortController|null} */ let activeController=null;
        /** @type {Promise<any>|null} */ let connecting=null;
        /** @type {Promise<void>|null} */ let restoration=null;
        let ownershipHandoffAttempted=false, disconnecting=false, allowJoin=false;
        const listeners=new Set();
        let joinToken=null;
        const state=()=>Object.freeze({status,available:status==='ready',
            ...(failureCategory?{category:failureCategory}:{})});
        const emit=()=>{const value=state();for(const listener of listeners)listener(value);};
        const setStatus=(next,category=undefined)=>{status=next;failureCategory=category;emit();};
        diagnostic('resource: startup',{view});

        const restoreSaved=()=>{
            if(restoration)return restoration;
            restoration=(async()=>{
                setStatus('restoring');
                diagnostic('resource: restoration_intent');
                try {
                    const config=await saved.load();
                    if(!config){allowJoin=!(await saved.isRestorationDisabled?.());setStatus('not-configured');diagnostic('resource: restoration_skipped',{category:'unavailable'});if(allowJoin&&session.isRemote?.())queueMicrotask(joinRemote);return;}
                    allowJoin=true;
                    diagnostic('resource: restoration_attempt',{mode:'session_restore'});
                    connection=await connect({session,config,ui:{status(){},connected(){}},silent:true,attempt:createAttemptId(),
                        diagnostic:createDiagnostic(createAttemptId(),undefined,logger?.forSource?.('Pde_Desk_Telegram_Resource_Runtime'))});
                    if(status==='closed') {if(!connection.remote) await connection.close();connection=null;return;}
                    setStatus('ready');
                    diagnostic(connection.remote?'resource: joined':'resource: ready',{phase:connection.remote?'shared_resource_owner':'session_finalization'});
                } catch(error) {
                    if(status==='closed')return;
                    const summary=safeErrorSummary(error);
                    setStatus('failed',summary.code);
                    diagnostic('resource: restoration_failed',{category:summary.code,errorClass:summary.errorClass},'error');
                } finally {restoration=null;}
            })();
            return restoration;
        };
        const ready=restoreSaved();
        const joinRemote=()=>{
            if(status==='closed'||!allowJoin||joinToken||!session.isRemote?.())return;
            const token={};
            const ownerId=session.getCoordinationState?.().ownerId;
            joinToken=token;
            void session.joinConnection().then(joined=>{
                const currentOwnerId=session.getCoordinationState?.().ownerId;
                if(status==='closed'||!session.isRemote?.()||currentOwnerId!==ownerId)return;
                connection=joined;
                ownershipHandoffAttempted=false;
                setStatus('ready');
                diagnostic('resource: joined',{phase:'shared_resource_owner'});
            }).catch(error=>{
                if(status==='closed')return;
                const currentOwnerId=session.getCoordinationState?.().ownerId;
                if(currentOwnerId===ownerId){
                    const summary=safeErrorSummary(error);
                    setStatus('failed',summary.code);
                    diagnostic('resource: join_failed',{category:summary.code,errorClass:summary.errorClass},'error');
                }
            }).finally(()=>{
                if(joinToken===token)joinToken=null;
                const currentOwnerId=session.getCoordinationState?.().ownerId;
                if(status!=='closed'&&!connection&&session.isRemote?.()&&currentOwnerId!==ownerId)joinRemote();
            });
        };
        const unsubscribe=session.onChange?.(sessionState=>{
            if(status==='closed'||disconnecting||!allowJoin)return;
            if(sessionState.ready&&!connection&&session.isRemote?.()&&['not-configured','failed'].includes(status)){
                joinRemote();
            } else if(!sessionState.ready&&connection?.remote){
                connection=null;
                if(ownershipHandoffAttempted){setStatus('failed','unavailable');return;}
                ownershipHandoffAttempted=true;
                diagnostic('resource: owner_lost');
                void restoreSaved();
            } else if(!sessionState.ready&&connection&&!connection.remote&&sessionState.phase==='closing'){
                setStatus('failed','unavailable');
                diagnostic('resource: disconnecting',{category:'connection_closed'});
            } else if(!sessionState.ready&&connection&&!connection.remote&&!sessionState.owner){
                connection=null;
                setStatus('not-configured');
                diagnostic('resource: disconnected',{category:'connection_closed'});
            }
        });

        return Object.freeze({
            ready,
            getState:state,
            async getConnection(){
                if(connection&&session.isReady&&!session.isReady())return null;
                if(connection)return connection;
                if(!session.isRemote?.())return null;
                connection=await session.joinConnection();
                return connection;
            },
            onChange(listener){listeners.add(listener);return()=>listeners.delete(listener);},
            async restore(){await ready;return state();},
            async loadCredentials(){await ready;return saved.loadCredentials();},
            /** @param {{config:any,ui:any,signal?:AbortSignal,attempt?:string,logger?:any,diagnostic?:any}} options */
            async connectInteractive({config,ui,signal,attempt=createAttemptId(),logger:actionLogger=logger,diagnostic:providedDiagnostic}) {
                await ready;
                if(restoration)await restoration;
                if(status==='closed')throw Object.assign(Error('Telegram Resource is closed.'),{code:'unavailable'});
                if(connection&&session.isReady&&!session.isReady()){
                    connection=null;
                    setStatus('not-configured');
                }
                if(connection)return connection;
                allowJoin=true; session.resume?.();
                const actionDiagnostic=providedDiagnostic??createDiagnostic(attempt,undefined,actionLogger?.forSource?.('Pde_Desk_Telegram_Setup'));
                const controller=new AbortController();activeController=controller;
                const abort=()=>controller.abort(signal?.reason);
                if(signal?.aborted)abort();
                else signal?.addEventListener('abort',abort,{once:true});
                connecting=(async()=>{
                    try {
                        connection=await connect({session,config,ui,signal:controller.signal,silent:false,attempt,diagnostic:actionDiagnostic});
                        await saved.save(config);
                        setStatus('ready');
                        return connection;
                    } finally {signal?.removeEventListener('abort',abort);if(activeController===controller)activeController=null;connecting=null;}
                })();
                return connecting;
            },
            async closeConnection() {
                await ready;
                await saved.disableRestoration();
                const current=connection??(session.isRemote?.()?await session.joinConnection():null);
                if(current)await current.close();
                connection=null;
                setStatus('not-configured');
            },
            async logout() {
                await ready;
                disconnecting=true; allowJoin=false; session.suspend?.();
                let cleaned=false;
                const current=connection; connection=null;
                diagnostic('resource: disconnect_requested');
                try {
                    // Disable restoration first; deletion is still attempted if this write fails.
                    try {await saved.disableRestoration();} catch {}
                    const revoke=current ? ()=>current.logout() : session.isRemote?.() && session.logoutRemote ? ()=>session.logoutRemote() : null;
                    const confirmation=revoke ? revoke().then(()=>{diagnostic('resource: revocation_confirmed');return true;}).catch(()=>{diagnostic('resource: revocation_unconfirmed',{category:'unavailable'},'warn');return false;}) : Promise.resolve(false);
                    if(current) {
                        // Release the local client as soon as possible; this is not provider confirmation.
                        void current.close().catch(()=>{});
                    } else if(session.isRemote?.()) void session.closeRemote?.().catch(()=>{});
                    try {await saved.clearResourceData();cleaned=true;diagnostic('resource: local_cleanup_completed');}
                    catch {diagnostic('resource: local_cleanup_failed',{category:'local_cleanup_incomplete'},'error');}
                    setStatus(cleaned?'not-configured':'failed',cleaned?undefined:'local_cleanup_incomplete');
                    return {cleaned,confirmation};
                } finally {disconnecting=false;}
            },
            async removeData() {
                await ready;
                disconnecting=true; allowJoin=false; session.suspend?.();
                try {
                    try {await saved.disableRestoration();} catch {}
                    const current=connection;
                    if(current?.remote) {
                        // Request owner teardown, but do not wait for Office or Telegram before local deletion.
                        void current.close().catch(()=>{});
                    } else if(current) await current.close();
                    else if(session.isRemote?.()) void session.closeRemote?.().catch(()=>{});
                    connection=null;
                    await saved.clearResourceData();
                    setStatus('not-configured');
                } catch(error) {setStatus('failed','unavailable');throw error;}
                finally {disconnecting=false;}
            },
            async close() {
                if(status==='closed')return;
                await ready;
                setStatus('closed');
                if(restoration)await restoration;
                activeController?.abort();
                try {await connecting;} catch {}
                const current=connection;connection=null;
                if(current&&!current.remote)await current.close();
                unsubscribe?.();
                session.closeCoordination?.();
                diagnostic('resource: teardown');
                listeners.clear();
            },
        });
    };
}

export const __deps__=Object.freeze({default:Object.freeze({
    session:'Pde_Desk_Telegram_Session$',
    connect:'Pde_Desk_Telegram_Web_app_connect$',
    preferences:'Pde_Desk_Telegram_Web_app_preferences__preferences',
    createAttemptId:'Pde_Desk_Telegram_Web_app_diagnostics__createAttemptId',
    createDiagnostic:'Pde_Desk_Telegram_Web_app_diagnostics__createDiagnostic',
    safeErrorSummary:'Pde_Desk_Telegram_Web_app_diagnostics__safeErrorSummary',
})});
