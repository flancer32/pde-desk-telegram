// @ts-check

import {peerIdToMtcute, projectDialog, projectIdentity, projectMessage, projectPeer} from './Models.mjs';

/** Small provider boundary for the next Telegram read/discovery slice. */
export default class MtcuteClientPort {
    #client;
    #assertCurrent;

    async #provider(action) {
        try {
            return await action();
        } catch (error) {
            throw new Error('Telegram provider request failed.');
        }
    }

    /** @param {import('@mtcute/web').TelegramClient} client @param {() => void} [assertCurrent] */
    constructor(client, assertCurrent = () => {}) {
        if (!client || typeof client.getMe !== 'function' || typeof client.getChat !== 'function'
            || typeof client.getUser !== 'function' || typeof client.iterDialogs !== 'function'
            || typeof client.getHistory !== 'function') throw new TypeError('mtcute client does not support the Telegram read port.');
        this.#client = client;
        this.#assertCurrent = assertCurrent;
    }

    /** Return identity for the connected account. */
    async getIdentity() {
        this.#assertCurrent();
        const value = await this.#provider(() => this.#client.getMe());
        this.#assertCurrent();
        return projectIdentity(value);
    }

    /** Resolve a canonical ID through mtcute, which supplies private access data from its own context. */
    async resolvePeer(peerId) {
        this.#assertCurrent();
        const providerId = peerIdToMtcute(peerId);
        const peer = peerId.startsWith('user:')
            ? await this.#provider(() => this.#client.getUser(providerId))
            : await this.#provider(() => this.#client.getChat(providerId));
        this.#assertCurrent();
        const projected = projectPeer(peer);
        if (projected.id !== peerId) throw new TypeError('Telegram resolved a different peer.');
        return projected;
    }

    /** Return a single bounded first page in mtcute provider order. */
    async listDialogs(limit = 20) {
        this.#assertCurrent();
        if (!Number.isSafeInteger(limit) || limit < 1 || limit > 50) throw new TypeError('Invalid dialog page limit.');
        const dialogs = await this.#provider(async () => {
            const values = [];
            for await (const dialog of this.#client.iterDialogs({limit, chunkSize: limit, pinned: 'keep', archived: 'keep'})) {
                values.push(dialog);
                if (values.length === limit) break;
            }
            return values;
        });
        this.#assertCurrent();
        const items = dialogs.map(projectDialog);
        return Object.freeze({items: Object.freeze(items)});
    }

    /** Return one bounded newest-first history page for an exact canonical peer ID. */
    async listHistory(peerId, limit = 20) {
        this.#assertCurrent();
        const providerId = peerIdToMtcute(peerId);
        if (!Number.isSafeInteger(limit) || limit < 1 || limit > 50) throw new TypeError('Invalid history page limit.');
        const messages = await this.#provider(() => this.#client.getHistory(providerId, {limit}));
        this.#assertCurrent();
        if (!Array.isArray(messages) || messages.length > limit) throw new TypeError('Unsupported Telegram history page.');
        const items = messages.map(projectMessage);
        if (items.some(message => message.peerId !== peerId)) throw new TypeError('Telegram returned a different peer history.');
        return Object.freeze({items: Object.freeze(items)});
    }

}
