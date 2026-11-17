// @ts-check

import MtcuteClientPort from './Telegram/MtcuteClientPort.mjs';

/** @namespace Pde_Desk_Telegram_Session */
export default class Session {
    constructor() {
        /** @type {Pde_Desk_Telegram_Client | undefined} */
        let client;
        let revision = 0;
        /** @type {Pde_Desk_Telegram_MtcuteClientPort | undefined} */
        let port;
        /** @type {Map<string, {offset:Record<string, unknown>,operation:string,binding:string,revision:number,accountId:string,expiresAt:number}>} */
        const cursors = new Map();
        /** @param {string} code */
        const failure = code => Object.assign(new Error('Telegram session unavailable.'), {code});

        this.isReady = () => client !== undefined;
        /** @param {Pde_Desk_Telegram_Client} value */
        this.attach = value => {
            if (client || !value || typeof value.getMe !== 'function') throw failure('unavailable');
            client = value; revision += 1; port = undefined; cursors.clear();
        };
        this.detach = () => {
            if (!client) return;
            client = undefined; port = undefined; cursors.clear(); revision += 1;
        };
        this.getMtcutePort = () => {
            if (!client) throw failure('unavailable');
            if (!port) {
                const started = revision;
                port = new MtcuteClientPort(/** @type {import('@mtcute/web').TelegramClient} */ (/** @type {unknown} */ (client)), () => {
                    if (started !== revision || !client) throw failure('unavailable');
                });
            }
            return port;
        };
        /** @param {() => Promise<any>} action */
        const read = async action => {
            if (!client) throw failure('unavailable');
            try { return await action(); }
            catch (error) {
                if (error && typeof error === 'object' && 'code' in error && ['invalid_input','unavailable'].includes(String(error.code))) throw failure(String(error.code));
                throw failure('execution_failed');
            }
        };
        /** @param {() => Promise<any>} action */
        const effect = async action => {
            if (!client) throw failure('unavailable');
            try { return await action(); }
            catch (error) {
                const code = error && typeof error === 'object' && 'code' in error ? String(error.code) : '';
                if (['not_executed','unavailable','unknown_outcome','provider_rejected'].includes(code)) throw failure(code);
                throw failure('unknown_outcome');
            }
        };
        this.readIdentity = () => read(() => this.getMtcutePort().getIdentity());
        this.readPeer = peerId => read(async () => ({peer:await this.getMtcutePort().resolvePeer(peerId)}));
        this.findPeers = (query,limit=20) => read(async () => ({items:await this.getMtcutePort().findPeers(query,limit)}));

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
        this.readDialogs = (limit=20,cursor,unreadOnly=false) => read(async () => {
            const binding = JSON.stringify({limit,unreadOnly});
            const started = revision;
            const offset = await consumeCursor(cursor,'list_dialogs',binding);
            const account = await this.getMtcutePort().getIdentity();
            const page = await this.getMtcutePort().listDialogs(limit,offset);
            const items = unreadOnly ? page.items.filter(item => item.unreadCount !== null && item.unreadCount > 0) : page.items;
            return {items,nextCursor:makeCursor(page.nextOffset,'list_dialogs',binding,started,account.id)};
        });
        this.readMessages = (peerId,limit=20,cursor) => read(async () => {
            const binding = JSON.stringify({peerId,limit});
            const started = revision;
            const offset = await consumeCursor(cursor,'list_messages',binding);
            const account = await this.getMtcutePort().getIdentity();
            const page = await this.getMtcutePort().listMessages(peerId,limit,offset);
            return {items:page.items,nextCursor:makeCursor(page.nextOffset,'list_messages',binding,started,account.id)};
        });
        this.readMessagesById = (peerId,messageIds) => read(async () => ({items:await this.getMtcutePort().getMessages(peerId,messageIds)}));
        this.searchMessages = (query,peerId,limit=20,cursor) => read(async () => {
            const binding = JSON.stringify({query,peerId:peerId ?? null,limit});
            const started = revision;
            const offset = await consumeCursor(cursor,'search_messages',binding);
            const account = await this.getMtcutePort().getIdentity();
            const page = await this.getMtcutePort().searchMessages(query,peerId,limit,offset);
            return {items:page.items,nextCursor:makeCursor(page.nextOffset,'search_messages',binding,started,account.id)};
        });
        this.sendText = (peerId,text,replyToMessageId) => effect(async () => ({message:await this.getMtcutePort().sendText(peerId,text,replyToMessageId)}));
        this.editMessage = (peerId,messageId,text) => effect(async () => ({message:await this.getMtcutePort().editMessage(peerId,messageId,text)}));
        this.forwardMessages = (sourcePeerId,messageIds,targetPeerId) => effect(async () => ({messages:await this.getMtcutePort().forwardMessages(sourcePeerId,messageIds,targetPeerId)}));
        this.markRead = (peerId,throughMessageId) => effect(() => this.getMtcutePort().markRead(peerId,throughMessageId));
    }
}
