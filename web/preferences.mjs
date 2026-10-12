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
    return Object.freeze({
        async load() {
            const value = await transaction('readonly', store => store.get('connection'));
            if (value === undefined) return null;
            if (!valid(value)) throw unavailable();
            const record = /** @type {{apiId: number, apiHash: string}} */ (value);
            return {apiId: record.apiId, apiHash: record.apiHash, phone: ''};
        },
        /** @param {{apiId: number, apiHash: string}} value */
        async save(value) {
            if (!valid(value)) throw unavailable();
            await transaction('readwrite', store => store.put({apiId: value.apiId, apiHash: value.apiHash}, 'connection'));
        },
        async clear() {await transaction('readwrite', store => store.delete('connection'));},
    });
}
