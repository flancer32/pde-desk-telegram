/** @namespace Pde_Desk_Telegram_Web_app_definition
 * @description Provides immutable Telegram Resource Operation definitions.
 */
const schema = body => ({$schema:'https://json-schema.org/draft/2020-12/schema', ...body, $defs:{...definitionsCommon,...body.$defs}});
const annotations = {readOnlyHint:true,openWorldHint:true};
const effectAnnotations = destructiveHint => ({readOnlyHint:false,destructiveHint,idempotentHint:false,openWorldHint:true});
const read = (title,description,inputSchema,outputSchema) => Object.freeze({format:'urn:pde:definition:json-schema:1',document:{title,description,annotations,inputSchema,outputSchema}});
const effect = (title,description,inputSchema,outputSchema,destructiveHint=false) => Object.freeze({format:'urn:pde:definition:json-schema:1',document:{title,description,annotations:effectAnnotations(destructiveHint),inputSchema,outputSchema}});
const pageInput = (properties,required=[]) => schema({type:'object',properties:{...properties,limit:{type:'integer',minimum:1,maximum:50,default:20},cursor:{type:'string',minLength:1,maxLength:256}},required,additionalProperties:false});
const positiveIntegerPattern = maximum => {
    const digits = String(maximum);
    const alternatives = [];
    for (let length=1;length<digits.length;length++) alternatives.push(`[1-9][0-9]{${length-1}}`);
    let prefix = '';
    for (let index=0;index<digits.length;index++) {
        const digit = Number(digits[index]);
        const remaining = digits.length-index-1;
        const lower = index === 0 ? 1 : 0;
        if (digit > lower) alternatives.push(`${prefix}[${lower}-${digit-1}][0-9]{${remaining}}`);
        prefix += digits[index];
    }
    alternatives.push(prefix);
    return `(?:${alternatives.join('|')})`;
};
const peerIdPattern = `^(?:user|group):${positiveIntegerPattern(Number.MAX_SAFE_INTEGER)}$|^channel:${positiveIntegerPattern(Number.MAX_SAFE_INTEGER-1000000000000)}$`;
const definitionsCommon = {
    peerId:{type:'string',pattern:peerIdPattern,maxLength:24},
    messageId:{type:'string',pattern:`^${positiveIntegerPattern(2147483647)}$`,maxLength:10},
    peer:{type:'object',properties:{id:{$ref:'#/$defs/peerId'},kind:{type:'string',enum:['user','group','channel']},name:{type:'string',maxLength:256},username:{type:['string','null'],maxLength:256}},required:['id','kind','name','username'],additionalProperties:false},
    message:{type:'object',properties:{id:{$ref:'#/$defs/messageId'},peerId:{$ref:'#/$defs/peerId'},sender:{anyOf:[{$ref:'#/$defs/peer'},{type:'null'}]},sentAt:{type:'string',format:'date-time'},text:{type:['string','null'],maxLength:4096},hasNonText:{type:'boolean'},replyToMessageId:{$ref:'#/$defs/messageId'}},required:['id','peerId','sender','sentAt','text','hasNonText'],additionalProperties:false},
    dialog:{type:'object',properties:{peer:{$ref:'#/$defs/peer'},unreadCount:{type:['integer','null'],minimum:0},lastMessage:{anyOf:[{$ref:'#/$defs/message'},{type:'null'}]}},required:['peer','unreadCount','lastMessage'],additionalProperties:false},
    page:{type:'object',properties:{items:{type:'array'},nextCursor:{type:['string','null'],maxLength:256}},required:['items','nextCursor'],additionalProperties:false},
};
const output = (properties, required=Object.keys(properties), defs={}) => schema({type:'object',properties,required,additionalProperties:false,$defs:{...definitionsCommon,...defs}});
const empty = schema({type:'object',properties:{},additionalProperties:false});
const unicodeScalar = '[\\u0020-\\u007E\\u00A0-\\uD7FF\\uE000-\\uFFFF]|[\\uD800-\\uDBFF][\\uDC00-\\uDFFF]';
const queryPattern = `^(?=\\s*\\S)(?:${unicodeScalar})+$`;
const peerQueryPattern = `^(?=\\s*\\S[\\s\\S]*\\S)(?:${unicodeScalar})+$`;
const messageTextPattern = '^(?:[\\u0009\\u000A\\u000D\\u0020-\\u007E\\u00A0-\\uD7FF\\uE000-\\uFFFF]|[\\uD800-\\uDBFF][\\uDC00-\\uDFFF])+$';
const query = {type:'string',minLength:1,maxLength:100,pattern:queryPattern};
const text = {type:'string',minLength:1,maxLength:4096,pattern:messageTextPattern};
const messageIds = {type:'array',minItems:1,maxItems:10,uniqueItems:true,items:{$ref:'#/$defs/messageId'}};

export const definitions = Object.freeze({
    get_me:read('Get Telegram account','Read the connected Telegram account identity. The Consumer cannot choose the account.',empty,output({id:{$ref:'#/$defs/peerId'},name:{type:'string',maxLength:256},username:{type:['string','null'],maxLength:256}},['id','name','username'])),
    get_peer:read('Get Telegram peer','Resolve one exact canonical peer ID available to the connected account.',schema({type:'object',properties:{peerId:{$ref:'#/$defs/peerId'}},required:['peerId'],additionalProperties:false}),output({peer:{$ref:'#/$defs/peer'}})),
    find_peers:read('Find Telegram peers','Find matching account contacts by display name or username. An exact public username may be resolved when Telegram supports it. This is bounded discovery, not an exhaustive directory.',schema({type:'object',properties:{query:{type:'string',minLength:2,maxLength:100,pattern:peerQueryPattern},limit:{type:'integer',minimum:1,maximum:50,default:20}},required:['query'],additionalProperties:false}),output({items:{type:'array',items:{$ref:'#/$defs/peer'},maxItems:50}})),
    list_dialogs:read('List Telegram dialogs','Read a bounded newest-first page of dialogs visible to this account. unreadOnly filters each bounded provider page and may return an empty page with a continuation.',pageInput({unreadOnly:{type:'boolean',default:false}}),output({items:{type:'array',items:{$ref:'#/$defs/dialog'},maxItems:50},nextCursor:{type:['string','null'],maxLength:256}})),
    list_messages:read('List Telegram messages','Read a bounded newest-first text projection of history in one exact peer. No read state is changed.',pageInput({peerId:{$ref:'#/$defs/peerId'}},['peerId']),output({items:{type:'array',items:{$ref:'#/$defs/message'},maxItems:50},nextCursor:{type:['string','null'],maxLength:256}})),
    get_messages:read('Get Telegram messages','Read up to 20 distinct message IDs from one exact peer. Missing messages are omitted.',schema({type:'object',properties:{peerId:{$ref:'#/$defs/peerId'},messageIds:{type:'array',minItems:1,maxItems:20,uniqueItems:true,items:{$ref:'#/$defs/messageId'}}},required:['peerId','messageIds'],additionalProperties:false}),output({items:{type:'array',items:{$ref:'#/$defs/message'},maxItems:20}})),
    search_messages:read('Search Telegram messages','Search messages in one peer or across Telegram global-search coverage. Telegram global search may be capped around 10,000 results and does not cover a complete archive.',pageInput({query,peerId:{$ref:'#/$defs/peerId'}},['query']),output({items:{type:'array',items:{$ref:'#/$defs/message'},maxItems:50},nextCursor:{type:['string','null'],maxLength:256}})),
    send_text:effect('Send Telegram text','Send text to one exact peer available to the connected account. An optional reply target belongs to that same peer. Success requires a matching Telegram acknowledgment.',schema({type:'object',properties:{peerId:{$ref:'#/$defs/peerId'},text,replyToMessageId:{$ref:'#/$defs/messageId'}},required:['peerId','text'],additionalProperties:false}),output({message:{$ref:'#/$defs/message'}})),
    edit_message:effect('Edit Telegram message','Replace the text of one message in an exact peer. Telegram decides whether the account may edit it. The acknowledged peer, message ID and text must match.',schema({type:'object',properties:{peerId:{$ref:'#/$defs/peerId'},messageId:{$ref:'#/$defs/messageId'},text},required:['peerId','messageId','text'],additionalProperties:false}),output({message:{$ref:'#/$defs/message'}}),true),
    forward_messages:effect('Forward Telegram messages','Forward 1–10 distinct text-only messages from one peer to one peer. All sources are inspected before one forwarding call. A partial or unverifiable acknowledgment has an unknown outcome.',schema({type:'object',properties:{sourcePeerId:{$ref:'#/$defs/peerId'},messageIds,targetPeerId:{$ref:'#/$defs/peerId'}},required:['sourcePeerId','messageIds','targetPeerId'],additionalProperties:false}),output({messages:{type:'array',items:{$ref:'#/$defs/message'},minItems:1,maxItems:10}})),
    mark_read:effect('Mark Telegram history read','Mark the exact peer history read through one message ID. The awaited provider operation completes with no returned message object; the acknowledgment establishes provider completion only.',schema({type:'object',properties:{peerId:{$ref:'#/$defs/peerId'},throughMessageId:{$ref:'#/$defs/messageId'}},required:['peerId','throughMessageId'],additionalProperties:false}),output({peerId:{$ref:'#/$defs/peerId'},throughMessageId:{$ref:'#/$defs/messageId'}})),
});

export function Definitions() { return definitions; }
