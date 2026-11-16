/** @typedef {{id: string, kind: 'user'|'group'|'channel', name: string, username: string|null}} Peer */
/** @typedef {{id: string, name: string, username: string|null}} Identity */
/** @typedef {{peer: Peer, unreadCount: number|null, lastMessage: Message|null}} Dialog */
/** @typedef {{id: string, peerId: string, sender: Peer|null, sentAt: string, text: string|null, hasNonText: boolean}} Message */

/** @param {{id: string|bigint, kind: Peer['kind'], name: string, username?: string|null}} value @returns {Peer} */
export function mapPeer(value) {
    return {id: `${value.kind}:${String(value.id)}`, kind: value.kind, name: value.name, username: value.username ?? null};
}

/** @param {{id: string|bigint, name: string, username?: string|null}} value @returns {Identity} */
export function mapIdentity(value) {
    return {id: `user:${String(value.id)}`, name: value.name, username: value.username ?? null};
}

/** @param {{id: string|bigint, date: string, text?: string|null, media?: unknown, sender?: Parameters<typeof mapPeer>[0]|null}} value @param {Peer} peer @returns {Message} */
export function mapMessage(value, peer) {
    return {
        id: String(value.id),
        peerId: peer.id,
        sender: value.sender ? mapPeer(value.sender) : null,
        sentAt: new Date(value.date).toISOString(),
        text: value.text ?? null,
        hasNonText: value.media !== undefined && value.media !== null,
    };
}

/** @param {{peer: Parameters<typeof mapPeer>[0], unreadCount?: number|null, lastMessage?: Parameters<typeof mapMessage>[0]|null}} value @returns {Dialog} */
export function mapDialog(value) {
    const peer = mapPeer(value.peer);
    return {
        peer,
        unreadCount: value.unreadCount ?? null,
        lastMessage: value.lastMessage ? mapMessage(value.lastMessage, peer) : null,
    };
}
