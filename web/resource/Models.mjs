/** @namespace Pde_Desk_Telegram_Models
 * @description Projects mtcute values into the public Telegram Resource model.
 */
// @ts-check

const MAX_SAFE_BIGINT = BigInt(Number.MAX_SAFE_INTEGER);
const MAX_MESSAGE_ID = 2147483647;

/** Convert a provider peer into the stable, SDK-independent ID kind. */
export function peerKind(peer) {
    if (!peer || typeof peer !== 'object') throw new TypeError('Unsupported Telegram peer.');
    if (peer.type === 'user' || peer.type === 'bot') return 'user';
    if (peer.type !== 'chat' || typeof peer.chatType !== 'string') throw new TypeError('Unsupported Telegram peer.');
    if (peer.chatType === 'group') return 'group';
    if (['supergroup', 'channel', 'gigagroup', 'monoforum'].includes(peer.chatType)) return 'channel';
    throw new TypeError('Unsupported Telegram peer.');
}

/** Return the canonical external peer ID for an mtcute marked ID. */
export function peerIdFromMtcute(id, kind) {
    if (!Number.isSafeInteger(id) || id === 0) throw new TypeError('Unsupported Telegram peer ID.');
    let bare;
    if (kind === 'user') {
        if (id < 1) throw new TypeError('Unsupported Telegram peer ID.');
        bare = BigInt(id);
    } else if (kind === 'group') {
        if (id > -1) throw new TypeError('Unsupported Telegram peer ID.');
        bare = BigInt(-id);
    } else if (kind === 'channel') {
        if (id > -1000000000001) throw new TypeError('Unsupported Telegram peer ID.');
        bare = BigInt(-id) - 1000000000000n;
    } else {
        throw new TypeError('Unsupported Telegram peer kind.');
    }
    if (bare < 1n || bare > MAX_SAFE_BIGINT) throw new TypeError('Unsupported Telegram peer ID.');
    return `${kind}:${bare}`;
}

/** Parse a canonical external peer ID and return mtcute's marked numeric ID. */
export function peerIdToMtcute(value) {
    if (typeof value !== 'string') throw new TypeError('Invalid Telegram peer ID.');
    const match = /^(user|group|channel):([1-9][0-9]{0,15})$/u.exec(value);
    if (!match) throw new TypeError('Invalid Telegram peer ID.');
    const bare = BigInt(match[2]);
    if (bare > MAX_SAFE_BIGINT) throw new TypeError('Invalid Telegram peer ID.');
    let marked;
    if (match[1] === 'user') marked = bare;
    else if (match[1] === 'group') marked = -bare;
    else marked = -(1000000000000n + bare);
    if (marked < -MAX_SAFE_BIGINT || marked > MAX_SAFE_BIGINT) throw new TypeError('Unsupported Telegram peer ID.');
    return Number(marked);
}

/** Convert a positive mtcute message ID to its canonical scoped string. */
export function messageIdFromMtcute(id) {
    if (!Number.isSafeInteger(id) || id < 1 || id > MAX_MESSAGE_ID) throw new TypeError('Unsupported Telegram message ID.');
    return String(id);
}

/** Create the provider-neutral peer projection. */
export function projectPeer(peer) {
    const kind = peerKind(peer);
    const name = kind === 'user' ? peer.displayName : peer.title;
    if (typeof name !== 'string' || !name.isWellFormed() || [...name].length > 256) throw new TypeError('Unsupported Telegram peer.');
    const username = peer.username ?? null;
    if (username !== null && (typeof username !== 'string' || !username.isWellFormed() || [...username].length > 256))
        throw new TypeError('Unsupported Telegram peer.');
    return Object.freeze({id: peerIdFromMtcute(peer.id, kind), kind, name, username});
}

/** Create the connected-account identity; no caller-selected ID is accepted. */
export function projectIdentity(user) {
    if (!user || typeof user !== 'object' || user.type !== 'user') throw new TypeError('Unsupported Telegram identity.');
    const peer = projectPeer(user);
    return Object.freeze({id: peer.id, name: peer.name, username: peer.username});
}

/** Create a text-only message view, retaining an honest non-text presence flag. */
export function projectMessage(message) {
    if (!message || typeof message !== 'object' || !message.chat || !(message.date instanceof Date)
        || !Number.isFinite(message.date.getTime())) throw new TypeError('Unsupported Telegram message.');
    const chat = projectPeer(message.chat);
    const text = message.text ?? null;
    if (text !== null && (typeof text !== 'string' || !text.isWellFormed() || [...text].length > 4096))
        throw new TypeError('Unsupported Telegram message.');
    const sender = message.sender && message.sender.type !== 'anonymous' ? projectPeer(message.sender) : null;
    /** @type {{id:string,peerId:string,sender:ReturnType<typeof projectPeer>|null,sentAt:string,text:string|null,hasNonText:boolean,replyToMessageId?:string}} */
    const result = {
        id: messageIdFromMtcute(message.id),
        peerId: chat.id,
        sender,
        sentAt: message.date.toISOString(),
        text,
        // `Message.media` may be null for an unsupported media constructor; inspect only raw presence.
        hasNonText: (message.media !== null && message.media !== undefined)
            || (message.raw?.media !== null && message.raw?.media !== undefined),
    };
    const replyId = message.replyToMessage?.id;
    if (replyId !== null && replyId !== undefined) result.replyToMessageId = messageIdFromMtcute(replyId);
    return Object.freeze(result);
}

/** Create a bounded plain dialog projection. */
export function projectDialog(dialog) {
    if (!dialog || typeof dialog !== 'object') throw new TypeError('Unsupported Telegram dialog.');
    const unreadCount = dialog.unreadCount ?? null;
    if (unreadCount !== null && (!Number.isSafeInteger(unreadCount) || unreadCount < 0)) throw new TypeError('Unsupported Telegram dialog.');
    return Object.freeze({
        peer: projectPeer(dialog.peer),
        unreadCount,
        lastMessage: dialog.lastMessage ? projectMessage(dialog.lastMessage) : null,
    });
}

export default function Models() { return Object.freeze({peerIdToMtcute, projectDialog, projectIdentity, projectMessage, projectPeer}); }
