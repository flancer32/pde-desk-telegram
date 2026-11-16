const schema = body => ({$schema:'https://json-schema.org/draft/2020-12/schema', ...body, $defs:{...definitionsCommon,...body.$defs}});
const annotations = {readOnlyHint:true,openWorldHint:true};
const read = (title,description,inputSchema,outputSchema) => Object.freeze({format:'urn:pde:definition:json-schema:1',document:{title,description,annotations,inputSchema,outputSchema}});
const pageInput = extra => schema({type:'object',properties:{...extra,limit:{type:'integer',minimum:1,maximum:50,default:20},cursor:{type:'string',minLength:1,maxLength:256}},additionalProperties:false});
const definitionsCommon = {
    peerId:{type:'string',pattern:'^(user|group|channel):[1-9][0-9]{0,15}$',maxLength:24},
    messageId:{type:'string',pattern:'^[1-9][0-9]{0,9}$',maxLength:10},
    peer:{type:'object',properties:{id:{$ref:'#/$defs/peerId'},kind:{type:'string',enum:['user','group','channel']},name:{type:'string',maxLength:256},username:{type:['string','null'],maxLength:256}},required:['id','kind','name','username'],additionalProperties:false},
    message:{type:'object',properties:{id:{$ref:'#/$defs/messageId'},peerId:{$ref:'#/$defs/peerId'},sender:{anyOf:[{$ref:'#/$defs/peer'},{type:'null'}]},sentAt:{type:'string',format:'date-time'},text:{type:['string','null'],maxLength:4096},hasNonText:{type:'boolean'},replyToMessageId:{$ref:'#/$defs/messageId'}},required:['id','peerId','sender','sentAt','text','hasNonText'],additionalProperties:false},
    dialog:{type:'object',properties:{peer:{$ref:'#/$defs/peer'},unreadCount:{type:['integer','null'],minimum:0},lastMessage:{anyOf:[{$ref:'#/$defs/message'},{type:'null'}]}},required:['peer','unreadCount','lastMessage'],additionalProperties:false},
    page:{type:'object',properties:{items:{type:'array'},nextCursor:{type:['string','null'],maxLength:256}},required:['items','nextCursor'],additionalProperties:false},
};
const output = (properties, required=Object.keys(properties), defs={}) => schema({type:'object',properties,required,additionalProperties:false,$defs:{...definitionsCommon,...defs}});
const empty = schema({type:'object',properties:{},additionalProperties:false});
const query = {type:'string',minLength:1,maxLength:100};

export const definitions = Object.freeze({
    get_me:read('Get Telegram account','Read the connected Telegram account identity. The Consumer cannot choose the account.',empty,output({id:{$ref:'#/$defs/peerId'},name:{type:'string',maxLength:256},username:{type:['string','null'],maxLength:256}},['id','name','username'])),
    get_peer:read('Get Telegram peer','Resolve one exact canonical peer ID available to the connected account.',schema({type:'object',properties:{peerId:{$ref:'#/$defs/peerId'}},required:['peerId'],additionalProperties:false}),output({peer:{$ref:'#/$defs/peer'}})),
    find_peers:read('Find Telegram peers','Find matching account contacts by display name or username. An exact public username may be resolved when Telegram supports it. This is bounded discovery, not an exhaustive directory.',schema({type:'object',properties:{query:{type:'string',minLength:2,maxLength:100},limit:{type:'integer',minimum:1,maximum:50,default:20}},required:['query'],additionalProperties:false}),output({items:{type:'array',items:{$ref:'#/$defs/peer'},maxItems:50}})),
    list_dialogs:read('List Telegram dialogs','Read a bounded newest-first page of dialogs visible to this account. unreadOnly filters each bounded provider page and may return an empty page with a continuation.',pageInput({unreadOnly:{type:'boolean',default:false}}),output({items:{type:'array',items:{$ref:'#/$defs/dialog'},maxItems:50},nextCursor:{type:['string','null'],maxLength:256}})),
    list_messages:read('List Telegram messages','Read a bounded newest-first text projection of history in one exact peer. No read state is changed.',pageInput({peerId:{$ref:'#/$defs/peerId'}}),output({items:{type:'array',items:{$ref:'#/$defs/message'},maxItems:50},nextCursor:{type:['string','null'],maxLength:256}})),
    get_messages:read('Get Telegram messages','Read up to 20 distinct message IDs from one exact peer. Missing messages are omitted.',schema({type:'object',properties:{peerId:{$ref:'#/$defs/peerId'},messageIds:{type:'array',minItems:1,maxItems:20,uniqueItems:true,items:{$ref:'#/$defs/messageId'}}},required:['peerId','messageIds'],additionalProperties:false}),output({items:{type:'array',items:{$ref:'#/$defs/message'},maxItems:20}})),
    search_messages:read('Search Telegram messages','Search messages in one peer or across Telegram global-search coverage. Telegram global search may be capped around 10,000 results and does not cover a complete archive.',pageInput({query}),output({items:{type:'array',items:{$ref:'#/$defs/message'},maxItems:50},nextCursor:{type:['string','null'],maxLength:256}})),
});
