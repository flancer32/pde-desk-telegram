// @ts-check

/** Browser-local reconnect intent and application parameters. Never stores login challenges.
 * @param {IDBFactory} [factory]
 */
export function preferences(factory = globalThis.indexedDB) {
    const unavailable = () => new Error('Telegram local preferences unavailable.');
    /** @param {'readonly'|'readwrite'} mode @param {(store: IDBObjectStore) => IDBRequest} action */
    const transaction = async (mode, action) => {
        if (!factory) throw unavailable();
        const db = await new Promise((resolve, reject) => {
            const request = factory.open('pde-telegram-preferences', 1);
            request.onupgradeneeded = () => request.result.createObjectStore('preferences');
            let failed = false;
            request.onsuccess = () => {if (failed) request.result.close(); else resolve(request.result);};
            request.onerror = request.onblocked = () => {failed = true; reject(unavailable());};
        });
        try {
            return await new Promise((resolve, reject) => {
                const tx = db.transaction('preferences', mode);
                const request = action(tx.objectStore('preferences'));
                tx.oncomplete = () => resolve(request.result);
                tx.onerror = tx.onabort = () => reject(unavailable());
            });
        } finally {db.close();}
    };
    /** @param {unknown} value */
    const valid = value => {
        const record = /** @type {{apiId?: unknown, apiHash?: unknown}} */ (value);
        return record && Number.isSafeInteger(record.apiId) && Number(record.apiId) > 0
            && typeof record.apiHash === 'string' && /^[a-f0-9]{32}$/iu.test(record.apiHash);
    };
    const markerKey='pde-telegram-disconnected';
    const markerStorage=()=>{try {if(!globalThis.localStorage)throw unavailable();return globalThis.localStorage;} catch {throw unavailable();}};
    return Object.freeze({
        isDisconnected() {try {return markerStorage().getItem(markerKey)==='1';} catch {throw unavailable();}},
        markDisconnected() {try {markerStorage().setItem(markerKey,'1');} catch {throw unavailable();}},
        clearDisconnectMarker() {try {markerStorage().removeItem(markerKey);} catch {throw unavailable();}},
        onDisconnectMarkerChange(listener) {
            if(typeof globalThis.window==='undefined')return ()=>{};
            const change=event=>{if(event.key===markerKey)listener(event.newValue==='1');};
            globalThis.window.addEventListener('storage',change);
            return ()=>globalThis.window.removeEventListener('storage',change);
        },
        async load() {
            const value = await transaction('readonly', store => store.get('connection'));
            if (value === undefined) return null;
            if (!valid(value)) throw unavailable();
            const reconnect = await transaction('readonly', store => store.get('restore'));
            if (reconnect === false) return null;
            const record = /** @type {{apiId: number, apiHash: string}} */ (value);
            return {apiId: record.apiId, apiHash: record.apiHash, phone: ''};
        },
        async isRestorationDisabled() {return (await transaction('readonly',store=>store.get('restore'))) === false;},
        async loadCredentials() {
            const value=await transaction('readonly',store=>store.get('connection'));
            if(value===undefined) return null;
            if(!valid(value)) throw unavailable();
            const record=/** @type {{apiId:number,apiHash:string}} */ (value);
            return {apiId:record.apiId,apiHash:record.apiHash,phone:''};
        },
        /** @param {{apiId: number, apiHash: string}} value */
        async save(value) {
            if (!valid(value)) throw unavailable();
            await transaction('readwrite', store => {store.put({apiId: value.apiId, apiHash: value.apiHash}, 'connection'); return store.put(true,'restore');});
        },
        async disableRestoration() {await transaction('readwrite',store=>store.put(false,'restore'));},
        async clear() {await transaction('readwrite', store => {store.delete('connection'); return store.delete('restore');});},
        async clearResourceData() {
            await transaction('readwrite', store => store.clear());
            if (!factory) throw unavailable();
            await new Promise((resolve,reject)=>{
                const request=factory.deleteDatabase('pde-telegram-desk');
                request.onsuccess=()=>resolve(undefined);
                request.onerror=request.onblocked=()=>reject(unavailable());
            });
        },
    });
}
