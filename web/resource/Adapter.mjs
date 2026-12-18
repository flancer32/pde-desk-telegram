/** @namespace Pde_Desk_Telegram_Adapter
 * @description Composes the Telegram Resource Operations.
 */
// @ts-check
/** @namespace Pde_Desk_Telegram_Adapter */
export default class Adapter {
    /** @param {{session:Pde_Desk_Telegram_Session,definitions:Record<string,Pde_Desk_Api_OperationDefinition>}} deps */
    constructor({session,definitions}) {
        const calls = {
            get_me:() => session.readIdentity(),
            get_peer:args => session.readPeer(args.peerId),
            find_peers:args => session.findPeers(args.query.trim(),args.limit),
            list_dialogs:args => session.readDialogs(args.limit,args.cursor,args.unreadOnly),
            list_messages:args => session.readMessages(args.peerId,args.limit,args.cursor),
            get_messages:args => session.readMessagesById(args.peerId,args.messageIds),
            search_messages:args => session.searchMessages(args.query.trim(),args.peerId,args.limit,args.cursor),
            send_text:args => session.sendText(args.peerId,args.text,args.replyToMessageId),
            edit_message:args => session.editMessage(args.peerId,args.messageId,args.text),
            forward_messages:args => session.forwardMessages(args.sourcePeerId,args.messageIds,args.targetPeerId),
            mark_read:args => session.markRead(args.peerId,args.throughMessageId),
        };
        this.operations = Object.freeze(Object.keys(calls).map(code => this.#operation(code,definitions[code],calls[code],session)));
    }

    /** @param {string} code @param {Pde_Desk_Api_OperationDefinition} definition @param {(args:any)=>Promise<any>} invoke @param {Pde_Desk_Telegram_Session} session */
    #operation(code,definition,invoke,session) {
        return Object.freeze({code,definition,async execute(args) {
            if (!validate(code,args)) return {outcome:'not-executed',evidence:{origin:'desk',effects:'none',reason:'Arguments do not match the Operation schema.'}};
            if (!session.isReady()) return {outcome:'not-executed',evidence:{origin:'desk',effects:'none',reason:'Telegram is not connected.'}};
            try {
                const data = await invoke(args);
                const effect = ['send_text','edit_message','forward_messages','mark_read'].includes(code);
                return {outcome:'execution-success',data,evidence:{origin:'desk',effects:effect?'confirmed':'none',reason:effect?'Telegram confirmed the requested effect.':'Telegram read completed.'}};
            } catch (error) {
                const code = error && typeof error === 'object' && 'code' in error ? String(error.code) : '';
                const rateLimit = /^telegram_rate_limited:([1-9][0-9]*)$/u.exec(code);
                if (rateLimit) return {outcome:'execution-error',evidence:{origin:'resource',effects:'none',reason:`Telegram rate limit. Retry after ${rateLimit[1]} seconds.`}};
                if (code === 'invalid_input' || code === 'unavailable' || code === 'not_executed')
                    return {outcome:'not-executed',evidence:{origin:'desk',effects:'none',reason:code === 'invalid_input' ? 'Arguments or cursor are invalid.' : code === 'unavailable' ? 'Telegram is not connected.' : 'Telegram could not validate the request before dispatch.'}};
                if (code === 'unknown_outcome')
                    return {outcome:'unknown-outcome',evidence:{origin:'unknown',effects:'unknown',reason:'Telegram may have applied the requested effect, but its acknowledgment could not be verified. Do not repeat automatically.'}};
                if (code === 'provider_rejected')
                    return {outcome:'execution-error',evidence:{origin:'resource',effects:'none',reason:'Telegram explicitly rejected the effect request.'}};
                return {outcome:'execution-error',evidence:{origin:'resource',effects:'none',reason:'Telegram could not complete this read. Check connection status and try again.'}};
            }
        }});
    }
}

function validate(code,args) {
    if (!args || typeof args !== 'object' || Array.isArray(args)) return false;
    const keys = Object.keys(args);
    const exact = (required,optional=[]) => required.every(key => Object.hasOwn(args,key)) && keys.every(key => required.includes(key) || optional.includes(key));
    const peer = value => {
        if (typeof value !== 'string') return false;
        const match = /^(user|group|channel):([1-9][0-9]{0,15})$/u.exec(value);
        if (!match) return false;
        const id = BigInt(match[2]);
        return id <= BigInt(Number.MAX_SAFE_INTEGER)
            && (match[1] !== 'channel' || id + 1000000000000n <= BigInt(Number.MAX_SAFE_INTEGER));
    };
    const message = value => typeof value === 'string' && /^[1-9][0-9]{0,9}$/u.test(value) && Number(value) <= 2147483647;
    const limit = value => value === undefined || (Number.isSafeInteger(value) && value >= 1 && value <= 50);
    const cursor = value => value === undefined || (typeof value === 'string' && value.length >= 1 && value.length <= 256);
    const text = (value,min,max) => typeof value === 'string' && value.isWellFormed() && !/\p{Cc}/u.test(value) && [...value].length <= max && [...value.trim()].length >= min;
    const validText = value => typeof value === 'string' && value.isWellFormed() && !/[\p{Cc}]/u.test(value.replace(/[\n\r\t]/gu,'')) && [...value].length >= 1 && [...value].length <= 4096;
    switch (code) {
        case 'get_me': return exact([]);
        case 'get_peer': return exact(['peerId']) && peer(args.peerId);
        case 'find_peers': return exact(['query'],['limit']) && text(args.query,2,100) && limit(args.limit);
        case 'list_dialogs': return exact([],['limit','cursor','unreadOnly']) && limit(args.limit) && cursor(args.cursor) && (args.unreadOnly === undefined || typeof args.unreadOnly === 'boolean');
        case 'list_messages': return exact(['peerId'],['limit','cursor']) && peer(args.peerId) && limit(args.limit) && cursor(args.cursor);
        case 'get_messages': return exact(['peerId','messageIds']) && peer(args.peerId) && Array.isArray(args.messageIds)
            && args.messageIds.length >= 1 && args.messageIds.length <= 20 && args.messageIds.every(message)
            && new Set(args.messageIds).size === args.messageIds.length;
        case 'search_messages': return exact(['query'],['peerId','limit','cursor']) && text(args.query,1,100)
            && (args.peerId === undefined || peer(args.peerId)) && limit(args.limit) && cursor(args.cursor);
        case 'send_text': return exact(['peerId','text'],['replyToMessageId']) && peer(args.peerId) && validText(args.text)
            && (args.replyToMessageId === undefined || message(args.replyToMessageId));
        case 'edit_message': return exact(['peerId','messageId','text']) && peer(args.peerId) && message(args.messageId) && validText(args.text);
        case 'forward_messages': return exact(['sourcePeerId','messageIds','targetPeerId']) && peer(args.sourcePeerId) && peer(args.targetPeerId)
            && Array.isArray(args.messageIds) && args.messageIds.length >= 1 && args.messageIds.length <= 10
            && args.messageIds.every(message) && new Set(args.messageIds).size === args.messageIds.length;
        case 'mark_read': return exact(['peerId','throughMessageId']) && peer(args.peerId) && message(args.throughMessageId);
        default: return false;
    }
}

export const __deps__ = Object.freeze({default:Object.freeze({
    session: 'Pde_Desk_Telegram_Session$',
    definitions: 'Pde_Desk_Telegram_Web_app_definition__Definitions$',
})});
