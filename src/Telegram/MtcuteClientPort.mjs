// @ts-check

import {peerIdToMtcute, projectDialog, projectIdentity, projectMessage, projectPeer} from './Models.mjs';
import {MtPeerNotFoundError} from '@mtcute/web';

/** Private mtcute boundary. Provider cursors and peer context never cross the Resource API. */
export default class MtcuteClientPort {
    #client;
    #assertCurrent;

    async #provider(action, allowPeerNotFound = false) {
        try { return await action(); }
        catch (error) {
            if (allowPeerNotFound && error instanceof MtPeerNotFoundError) throw error;
            throw Object.assign(new Error('Telegram provider request failed.'), {code:'provider_failed'});
        }
    }

    /** @param {import('@mtcute/web').TelegramClient} client @param {() => void} [assertCurrent] */
    constructor(client, assertCurrent = () => {}) {
        const methods = ['getMe','getChat','getUser','getContacts','iterDialogs','getHistory','getMessages','searchMessages','searchGlobal'];
        if (!client || methods.some(name => typeof /** @type {any} */ (client)[name] !== 'function'))
            throw new TypeError('mtcute client does not support the Telegram read port.');
        this.#client = client;
        this.#assertCurrent = assertCurrent;
    }

    async #call(action, allowPeerNotFound = false) {
        this.#assertCurrent();
        const value = await this.#provider(action,allowPeerNotFound);
        this.#assertCurrent();
        return value;
    }

    async getIdentity() { return projectIdentity(await this.#call(() => this.#client.getMe())); }

    async resolvePeer(peerId) {
        const id = peerIdToMtcute(peerId);
        const value = await this.#call(() => peerId.startsWith('user:') ? this.#client.getUser(id) : this.#client.getChat(id));
        const peer = projectPeer(value);
        if (peer.id !== peerId) throw new TypeError('Telegram resolved a different peer.');
        return peer;
    }

    async findPeers(query, limit = 20) {
        const normalize = value => value.normalize('NFKC').toLowerCase().normalize('NFKC');
        const needle = normalize(query.trim());
        const usernameNeedle = needle.startsWith('@') ? needle.slice(1) : needle;
        const contacts = await this.#call(() => this.#client.getContacts());
        if (!Array.isArray(contacts)) throw new TypeError('Unsupported Telegram contacts result.');
        const found = new Map();
        for (const contact of contacts) {
            const peer = projectPeer(contact);
            const names = [peer.name, contact.firstName ?? '', contact.lastName ?? '', [contact.firstName, contact.lastName].filter(Boolean).join(' ')];
            if (names.some(name => normalize(name).includes(needle))
                || (peer.username && normalize(peer.username).includes(usernameNeedle))) found.set(peer.id, peer);
            if (found.size === limit) break;
        }
        if (needle.startsWith('@') && found.size < limit) {
            const username = needle.slice(1);
            try {
                const resolved = projectPeer(await this.#call(() => this.#client.getUser(username),true));
                if (resolved.username && normalize(resolved.username) === username) found.set(resolved.id, resolved);
            } catch (error) {
                if (!(error instanceof MtPeerNotFoundError)) throw error;
            }
        }
        return [...found.values()].slice(0, limit);
    }

    async listDialogs(limit = 20, offset = undefined) {
        const values = await this.#call(async () => {
            const items = [];
            const options = {limit,chunkSize:limit,pinned:'keep',archived:'keep',...(offset ?? {})};
            for await (const dialog of this.#client.iterDialogs(options)) {
                items.push(dialog);
                if (items.length === limit) break;
            }
            return items;
        });
        const items = values.map(projectDialog);
        let nextOffset = null;
        if (values.length === limit) {
            const last = values.at(-1);
            const peer = last?.peer?.inputPeer;
            const id = last?.raw?.topMessage ?? 0;
            const rawDate = last?.lastMessage?.raw?.date;
            const date = rawDate === undefined ? 0 : rawDate * 1000;
            if (!peer || !Number.isSafeInteger(id) || id < 0 || !Number.isSafeInteger(date) || date < 0)
                throw new TypeError('Unsupported Telegram dialog cursor.');
            nextOffset = {offsetPeer:peer,offsetId:id,offsetDate:date};
        }
        return {items,nextOffset};
    }

    async listMessages(peerId, limit = 20, offset = undefined) {
        const values = await this.#call(() => this.#client.getHistory(peerIdToMtcute(peerId), {limit,offset}));
        if (!Array.isArray(values) || values.length > limit) throw new TypeError('Unsupported Telegram history page.');
        const items = values.map(projectMessage);
        if (items.some(item => item.peerId !== peerId)) throw new TypeError('Telegram returned a different peer history.');
        return {items,nextOffset:/** @type {any} */ (values).next ?? null};
    }

    async getMessages(peerId, messageIds) {
        const ids = messageIds.map(value => Number(value));
        const values = await this.#call(() => this.#client.getMessages(peerIdToMtcute(peerId), ids));
        if (!Array.isArray(values)) throw new TypeError('Unsupported Telegram message result.');
        const items = values.filter(Boolean).map(projectMessage);
        if (items.some(item => item.peerId !== peerId)) throw new TypeError('Telegram returned a different peer message.');
        return items;
    }

    async searchMessages(query, peerId, limit = 20, offset = undefined) {
        const values = await this.#call(() => peerId
            ? this.#client.searchMessages({query,chatId:peerIdToMtcute(peerId),limit,offset})
            : this.#client.searchGlobal({query,limit,offset}));
        if (!Array.isArray(values) || values.length > limit) throw new TypeError('Unsupported Telegram search page.');
        const items = values.map(projectMessage);
        if (peerId && items.some(item => item.peerId !== peerId)) throw new TypeError('Telegram returned a different peer search result.');
        return {items,nextOffset:/** @type {any} */ (values).next ?? null};
    }
}
