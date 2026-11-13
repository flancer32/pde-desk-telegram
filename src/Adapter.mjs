// @ts-check
/** @namespace Pde_Desk_Telegram_Adapter */
export default class Adapter {
    /** @param {{session:Pde_Desk_Telegram_Session,definitions:Record<string,Pde_Desk_Api_OperationDefinition>}} deps */
    constructor({session,definitions}) {
        const operations = [
            this.#operation('get_me',definitions.get_me,args => session.getMe(),()=>session.isReady()),
            this.#operation('search_contacts',definitions.search_contacts,args => session.searchContacts(args.query,args.limit),()=>session.isReady()),
            this.#operation('get_chat',definitions.get_chat,args => session.getChat(args.chatId),()=>session.isReady()),
            this.#operation('list_chats',definitions.list_chats,args => session.listChats(args.limit,args.cursor),()=>session.isReady()),
            this.#operation('get_chat_history',definitions.get_chat_history,args => session.getHistory(args.chatId,args.limit,args.beforeMessageId),()=>session.isReady()),
            this.#operation('send_message',definitions.send_message,args => session.sendMessage(args.chatId,args.text)),
        ];
        this.operations=Object.freeze(operations);
    }

    /** @param {string} code @param {Pde_Desk_Api_OperationDefinition} definition @param {(args:any)=>Promise<any>} invoke */
    #operation(code,definition,invoke,ready=()=>true) {
        return Object.freeze({code,definition,async execute(args) {
            const valid = validate(code,args);
            if (!valid) return {outcome:'not-executed',evidence:{origin:'desk',effects:'none',reason:'Arguments do not match the Operation schema.'}};
            if (code!=='send_message' && !ready()) return {outcome:'not-executed',evidence:{origin:'desk',effects:'none',reason:'Telegram is not connected.'}};
            try {
                const value=await invoke(args);
                if (code==='send_message') return value;
                return {outcome:'execution-success',data:value,evidence:{origin:'desk',effects:'none',reason:'Telegram read completed.'}};
            } catch(error) {
                const errorCode=error&&typeof error==='object'&&'code' in error?String(error.code):'';
                if (code==='send_message')
                    return {outcome:'unknown-outcome',evidence:{origin:'unknown',effects:'unknown',reason:'Telegram may have received the message; inspect chat history before deciding whether to send again.'}};
                if (errorCode==='invalid_input'||errorCode==='unavailable')
                    return {outcome:'not-executed',evidence:{origin:'desk',effects:'none',reason:errorCode==='invalid_input'?'Arguments are invalid.':'Telegram is not connected.'}};
                return {outcome:'execution-error',evidence:{origin:'resource',effects:'none',reason:'Telegram could not complete this read. Check connection status and try again.'}};
            }
        }});
    }
}

function validate(code,args) {
    if (!args||typeof args!=='object'||Array.isArray(args)) return false;
    const keys=Object.keys(args);
    const exact=(required,optional=[])=>required.every(key=>Object.hasOwn(args,key))&&keys.every(key=>required.includes(key)||optional.includes(key));
    const id=value=>typeof value==='string'&&/^-?[1-9][0-9]{0,15}$/u.test(value)&&Number.isSafeInteger(Number(value))&&String(Number(value))===value;
    switch(code) {
        case 'get_me': return exact([]);
        case 'search_contacts': return exact(['query'],['limit'])&&typeof args.query==='string'&&args.query.isWellFormed()&&!/\p{Cc}/u.test(args.query.trim())&&[...args.query.trim()].length>=2&&[...args.query.trim()].length<=100&&(args.limit===undefined||(Number.isSafeInteger(args.limit)&&args.limit>=1&&args.limit<=20));
        case 'get_chat': return exact(['chatId'])&&id(args.chatId);
        case 'list_chats': return exact(['limit'],['cursor'])&&Number.isSafeInteger(args.limit)&&args.limit>=1&&args.limit<=20&&(args.cursor===undefined||(typeof args.cursor==='string'&&args.cursor.length===36));
        case 'get_chat_history': return exact(['chatId','limit'],['beforeMessageId'])&&id(args.chatId)&&Number.isSafeInteger(args.limit)&&args.limit>=1&&args.limit<=10&&(args.beforeMessageId===undefined||(/^[1-9][0-9]{0,9}$/u.test(args.beforeMessageId)&&Number(args.beforeMessageId)<=2147483647));
        case 'send_message': return exact(['chatId','text'])&&id(args.chatId)&&typeof args.text==='string'&&args.text.isWellFormed()&&[...args.text].length>=1&&[...args.text].length<=4096;
        default: return false;
    }
}
