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
        const methods = ['getMe','getChat','getUser','getContacts','iterDialogs','getHistory','getMessages','searchMessages','searchGlobal','sendText','editMessage','forwardMessagesById','readHistory'];
        if (!client || methods.some(name => typeof /** @type {any} */ (client)[name] !== 'function'))
            throw new TypeError('mtcute client does not support the Telegram Resource port.');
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

    /** @param {() => Promise<any>} action @returns {Promise<any>} */
    async #preflight(action) {
        this.#assertCurrent();
        try {
            const value = await action();
            this.#assertCurrent();
            return value;
        } catch (error) {
            if (error?.code === 'unavailable') throw error;
            throw Object.assign(new Error('Telegram effect preflight failed.'), {code:'not_executed'});
        }
    }

    /** @param {() => Promise<any>} action @returns {Promise<any>} */
    async #dispatch(action) {
        this.#assertCurrent();
        try { return await action(); }
        catch (error) {
            if (error?.constructor?.name === 'RpcError' && [400,401,403,404].includes(error.code))
                throw Object.assign(new Error('Telegram rejected the effect.'), {code:'provider_rejected'});
            throw Object.assign(new Error('Telegram effect outcome is uncertain.'), {code:'unknown_outcome'});
        }
    }

    /** @param {unknown} value @param {string} peerId @param {string|undefined} messageId @param {string|undefined} text @param {string|undefined} replyToMessageId */
    #matchingMessage(value, peerId, messageId, text = undefined, replyToMessageId = undefined) {
        const message = projectMessage(value);
        if (message.peerId !== peerId || (messageId !== undefined && message.id !== messageId)
            || (text !== undefined && message.text !== text)
            || (replyToMessageId !== undefined && message.replyToMessageId !== replyToMessageId))
            throw Object.assign(new Error('Telegram effect acknowledgment did not match.'), {code:'unknown_outcome'});
        return message;
    }

    /** @param {string} peerId @param {string} text @param {string|undefined} [replyToMessageId] @returns {Promise<ReturnType<typeof projectMessage>>} */
    async sendText(peerId, text, replyToMessageId = undefined) {
        const peer = await this.#preflight(async () => {
            const value = peerId.startsWith('user:')
                ? await this.#client.getUser(peerIdToMtcute(peerId))
                : await this.#client.getChat(peerIdToMtcute(peerId));
            const result = projectPeer(value);
            if (result.id !== peerId) throw new TypeError('Telegram resolved a different peer.');
            if (replyToMessageId !== undefined) {
                const [reply] = await this.#client.getMessages(peerIdToMtcute(peerId),[Number(replyToMessageId)]);
                if (!reply || projectMessage(reply).id !== replyToMessageId || projectMessage(reply).peerId !== peerId)
                    throw new TypeError('Telegram reply target is unavailable.');
            }
            return value;
        });
        const acknowledged = await this.#dispatch(() => this.#client.sendText(peer,text,replyToMessageId === undefined ? {} : {replyTo:Number(replyToMessageId)}));
        return this.#matchingMessage(acknowledged,peerId,undefined,text,replyToMessageId);
    }

    /** @param {string} peerId @param {string} messageId @param {string} text @returns {Promise<ReturnType<typeof projectMessage>>} */
    async editMessage(peerId, messageId, text) {
        const peer = await this.#preflight(async () => {
            const value = peerId.startsWith('user:')
                ? await this.#client.getUser(peerIdToMtcute(peerId))
                : await this.#client.getChat(peerIdToMtcute(peerId));
            const result = projectPeer(value);
            if (result.id !== peerId) throw new TypeError('Telegram resolved a different peer.');
            return value;
        });
        const acknowledged = await this.#dispatch(() => this.#client.editMessage({chatId:peer,message:Number(messageId),text}));
        return this.#matchingMessage(acknowledged,peerId,messageId,text);
    }

    /** @param {string} sourcePeerId @param {string[]} messageIds @param {string} targetPeerId @returns {Promise<ReturnType<typeof projectMessage>[]>} */
    async forwardMessages(sourcePeerId, messageIds, targetPeerId) {
        const {source,target} = await this.#preflight(async () => {
            const resolve = peerId => peerId.startsWith('user:')
                ? this.#client.getUser(peerIdToMtcute(peerId))
                : this.#client.getChat(peerIdToMtcute(peerId));
            const [source,target] = await Promise.all([resolve(sourcePeerId),resolve(targetPeerId)]);
            if (projectPeer(source).id !== sourcePeerId || projectPeer(target).id !== targetPeerId)
                throw new TypeError('Telegram resolved a different peer.');
            const found = await this.#client.getMessages(peerIdToMtcute(sourcePeerId),messageIds.map(Number));
            const byId = new Map((Array.isArray(found) ? found : []).filter(Boolean).map(value => [String(value.id),value]));
            const sources = messageIds.map(id => byId.get(id));
            if (sources.some(value => {
                if (!value) return true;
                const message = projectMessage(value);
                return message.peerId !== sourcePeerId || message.hasNonText || typeof message.text !== 'string' || message.text.length === 0;
            }))
                throw new TypeError('Every source must be an inspectable text-only message.');
            return {source,target};
        });
        const acknowledged = await this.#dispatch(() => this.#client.forwardMessagesById({
            fromChatId:source,toChatId:target,messages:messageIds.map(Number),
        }));
        if (!Array.isArray(acknowledged) || acknowledged.length !== messageIds.length)
            throw Object.assign(new Error('Telegram returned a partial forward acknowledgment.'), {code:'unknown_outcome'});
        const messages = acknowledged.map(value => {
            const result = projectMessage(value);
            if (result.peerId !== targetPeerId) throw Object.assign(new Error('Telegram forward acknowledgment did not match.'), {code:'unknown_outcome'});
            return result;
        });
        return messages;
    }

    /** @param {string} peerId @param {string} throughMessageId @returns {Promise<{peerId:string,throughMessageId:string}>} */
    async markRead(peerId, throughMessageId) {
        const peer = await this.#preflight(async () => {
            const value = peerId.startsWith('user:')
                ? await this.#client.getUser(peerIdToMtcute(peerId))
                : await this.#client.getChat(peerIdToMtcute(peerId));
            if (projectPeer(value).id !== peerId) throw new TypeError('Telegram resolved a different peer.');
            return value;
        });
        await this.#dispatch(() => this.#client.readHistory(peer,{maxId:Number(throughMessageId)}));
        return {peerId,throughMessageId};
    }
}
