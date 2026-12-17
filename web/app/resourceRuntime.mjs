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
        /** @type {AbortController|null} */ let restorationController=null;
        let ownershipHandoffAttempted=false, disconnecting=false, allowJoin=false, markerEpoch=0, startupBypassed=false;
        const listeners=new Set();
        let joinToken=null;
        const state=()=>Object.freeze({status,available:status==='ready',
            ...(failureCategory?{category:failureCategory}:{})});
        const emit=()=>{const value=state();for(const listener of listeners)listener(value);};
        const setStatus=(next,category=undefined)=>{status=next;failureCategory=category;emit();};
        diagnostic('resource: startup',{view});

        const restoreSaved=()=>{
            if(restoration)return restoration;
            const restoreController=new AbortController(); restorationController=restoreController;
            restoration=(async()=>{
                const epoch=markerEpoch;
                setStatus('restoring');
                diagnostic('resource: restoration_intent');
                try {
                    if(saved.isDisconnected?.()) {session.suspend?.();setStatus('not-configured');diagnostic('resource: restoration_skipped',{category:'unavailable'});return;}
                    const config=await saved.load();
                    if(epoch!==markerEpoch)return;
                    if(!config){allowJoin=!(await saved.isRestorationDisabled?.());setStatus('not-configured');diagnostic('resource: restoration_skipped',{category:'unavailable'});if(allowJoin&&session.isRemote?.())queueMicrotask(joinRemote);return;}
                    allowJoin=true;
                    diagnostic('resource: restoration_attempt',{mode:'session_restore'});
                    const candidate=await connect({session,config,ui:{status(){},connected(){}},silent:true,signal:restoreController.signal,attempt:createAttemptId(),
                        diagnostic:createDiagnostic(createAttemptId(),undefined,logger?.forSource?.('Pde_Desk_Telegram_Resource_Runtime'))});
                    if(status==='closed'||epoch!==markerEpoch) {if(!candidate.remote) await candidate.close();return;}
                    connection=candidate;
                    setStatus('ready');
                    diagnostic(connection.remote?'resource: joined':'resource: ready',{phase:connection.remote?'shared_resource_owner':'session_finalization'});
                } catch(error) {
                    if(status==='closed'||epoch!==markerEpoch)return;
                    session.suspend?.();
                    const summary=safeErrorSummary(error);
                    setStatus('failed',summary.code);
                    diagnostic('resource: restoration_failed',{category:summary.code,errorClass:summary.errorClass},'error');
                } finally {restoration=null;if(restorationController===restoreController)restorationController=null;}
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
                if(status==='closed'||!allowJoin||!session.isRemote?.()||currentOwnerId!==ownerId)return;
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
        const unsubscribeMarker=saved.onDisconnectMarkerChange?.(stopped=>{
            if(status==='closed')return;
            markerEpoch++;
            if(stopped) {
                allowJoin=false;activeController?.abort();restorationController?.abort();session.suspend?.();
                const current=connection;connection=null;
                if(current&&!current.remote)void current.close().catch(()=>{});
                setStatus('not-configured');
            } else {
                allowJoin=true;session.resume?.();
                if(session.isRemote?.())joinRemote();
            }
        });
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
                if(!allowJoin||!session.isRemote?.())return null;
                connection=await session.joinConnection();
                return connection;
            },
            onChange(listener){listeners.add(listener);return()=>listeners.delete(listener);},
            async restore(){await ready;return state();},
            async loadCredentials(){await ready;return saved.loadCredentials();},
            /** @param {{config:any,ui:any,signal?:AbortSignal,attempt?:string,logger?:any,diagnostic?:any}} options */
            async connectInteractive({config,ui,signal,attempt=createAttemptId(),logger:actionLogger=logger,diagnostic:providedDiagnostic}) {
                if(!startupBypassed) {await ready;if(restoration)await restoration;}
                if(status==='closed')throw Object.assign(Error('Telegram Resource is closed.'),{code:'unavailable'});
                if(connection&&session.isReady&&!session.isReady()){
                    connection=null;
                    setStatus('not-configured');
                }
                if(connection)return connection;
                saved.clearDisconnectMarker?.();
                allowJoin=true; session.resume?.();
                const actionDiagnostic=providedDiagnostic??createDiagnostic(attempt,undefined,actionLogger?.forSource?.('Pde_Desk_Telegram_Setup'));
                const controller=new AbortController();activeController=controller;
                const abort=()=>controller.abort(signal?.reason);
                if(signal?.aborted)abort();
                else signal?.addEventListener('abort',abort,{once:true});
                const epoch=markerEpoch;
                const guardedUi={...ui,connected:user=>{if(!controller.signal.aborted&&epoch===markerEpoch)ui.connected?.(user);}};
                connecting=(async()=>{
                    try {
                        const candidate=await connect({session,config,ui:guardedUi,signal:controller.signal,silent:false,attempt,diagnostic:actionDiagnostic});
                        if(controller.signal.aborted || epoch!==markerEpoch) {
                            if(!candidate.remote)await candidate.close();
                            throw Object.assign(Error('Telegram connection cancelled.'),{code:'cancelled'});
                        }
                        connection=candidate;
                        await saved.save(config);
                        if(controller.signal.aborted||epoch!==markerEpoch) {
                            connection=null;if(!candidate.remote)await candidate.close();
                            throw Object.assign(Error('Telegram connection cancelled.'),{code:'cancelled'});
                        }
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
                startupBypassed=true; disconnecting=true; allowJoin=false; restorationController?.abort(); activeController?.abort(); session.suspend?.();
                let cleaned=false, durableStop=true;
                try {saved.markDisconnected?.();} catch {durableStop=false;diagnostic('resource: stop_marker_failed',{category:'unavailable'},'error');}
                const current=connection; connection=null;
                diagnostic('resource: disconnect_requested');
                markerEpoch++;
                try {
                    // Start revocation and teardown without waiting for local preference I/O.
                    const disable=saved.disableRestoration().catch(()=>{});
                    const revoke=current ? ()=>current.logout() : session.isRemote?.() && session.logoutRemote ? ()=>session.logoutRemote() : null;
                    const confirmation=revoke ? revoke().then(()=>{diagnostic('resource: revocation_confirmed');return true;}).catch(()=>{diagnostic('resource: revocation_unconfirmed',{category:'unavailable'},'warn');return false;}) : Promise.resolve(false);
                    if(current) {
                        // Release the local client as soon as possible; this is not provider confirmation.
                        void current.close().catch(()=>{});
                    } else if(session.isRemote?.()) void session.closeRemote?.().catch(()=>{});
                    await disable;
                    try {await saved.clearResourceData();cleaned=true;diagnostic('resource: local_cleanup_completed');}
                    catch {diagnostic('resource: local_cleanup_failed',{category:'local_cleanup_incomplete'},'error');}
                    setStatus(cleaned?'not-configured':'failed',cleaned?undefined:'local_cleanup_incomplete');
                    return {cleaned,confirmation,durableStop};
                } finally {disconnecting=false;}
            },
            async removeData() {
                startupBypassed=true; disconnecting=true; allowJoin=false; restorationController?.abort(); activeController?.abort(); session.suspend?.();
                let durableStop=true;try {saved.markDisconnected?.();} catch {durableStop=false;}
                markerEpoch++;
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
                    if(!durableStop)throw Object.assign(Error('Disconnect marker unavailable.'),{code:'unavailable'});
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
                unsubscribeMarker?.();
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
