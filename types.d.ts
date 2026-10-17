declare global {
  type Pde_Desk_Telegram_Node_FsPromises = typeof import("node:fs/promises");
  type Pde_Desk_Telegram_Node_Path = typeof import("node:path");
  type Pde_Desk_Telegram_ErrorData = Readonly<{code: string, message: string}>;
  type Pde_Desk_Telegram_SafeAuthorizationError = Readonly<{code: string, message: string}>;
  type Pde_Desk_Telegram_QrAuthorizationOptions = Readonly<{onState: (state: object) => void|Promise<void>}>;
  type Pde_Desk_Telegram_AuthorizationPasswordResult = Readonly<{accepted: boolean, error?: Pde_Desk_Telegram_ErrorData}>;
  type Pde_Desk_Telegram_AuthorizationSnapshot = Readonly<{state: string, qrRevision?: number, error?: Pde_Desk_Telegram_ErrorData}>;
  type Pde_Desk_Telegram_Local_Invocation = Readonly<{resourceConnection?: string}>;
  type Pde_Desk_Telegram_Config = Readonly<{
    apiId?: number,
    apiHash?: string,
    tdjsonPath?: string,
    tdlibDirectory?: string,
    tdlibProfile: 'test-dc'|'production',
    tdlibDatabaseDirectory?: string,
    tdlibFilesDirectory?: string,
    useTestDc: boolean,
    sendTimeoutMs: number,
    authorizationTtlSeconds?: number,
    testBotToken?: string,
    testChatId?: string,
    testChannelId?: string,
    productionAcceptance?: boolean,
  }>;
  type Pde_Desk_Telegram_Web_Static = import('./src/Web/Static.mjs').default;
  type Pde_Desk_Telegram_Web_Handler_Authorization = import('./src/Web/Handler/Authorization.mjs').default;
  type Pde_Desk_Telegram_Web_Handler_Delegation = import('./src/Web/Handler/Delegation.mjs').default;
  type Pde_Desk_Telegram_Bridge_Tdl = Readonly<{
    load: (config: Pde_Desk_Telegram_Config) => Promise<object>,
  }>;
  type Pde_Desk_Telegram_Bridge_Tdl_Client = {configure: (options: object) => void};
  type Pde_Desk_Telegram_Bridge_Tdl_Prebuild = {getTdjson: () => string};
  type Pde_Desk_Telegram_Adapter_Tdlib = Readonly<{
    initialize: () => Promise<void>,
    startQrAuthorization: (options: Pde_Desk_Telegram_QrAuthorizationOptions) => Promise<void>,
    submitAuthorizationPassword: (password: string) => Promise<Pde_Desk_Telegram_AuthorizationPasswordResult>,
    cancelAuthorization: () => void,
    getMe: () => Promise<Pde_Desk_Telegram_Identity>,
    getContacts: () => Promise<Pde_Desk_Telegram_Contacts_Result>,
    listChats: (input: Pde_Desk_Telegram_Chat_List_Input) => Promise<Pde_Desk_Telegram_Chat_List_Result>,
    getChat: (input: Pde_Desk_Telegram_Chat_Get_Input) => Promise<Pde_Desk_Telegram_Chat>,
    getMessage: (input: Pde_Desk_Telegram_Message_Get_Input) => Promise<Pde_Desk_Telegram_History_Message>,
    getMessageReactions: (input: Pde_Desk_Telegram_Message_Reactions_Input) => Promise<Pde_Desk_Telegram_Message_Reactions_Result>,
    searchChats: (input: Pde_Desk_Telegram_Chat_Search_Input) => Promise<Pde_Desk_Telegram_Chat_List_Result>,
    getChatHistory: (input: Pde_Desk_Telegram_Chat_History_Input) => Promise<Pde_Desk_Telegram_History_Result>,
    sendMessage: (input: Pde_Desk_Telegram_Message_Input) => Promise<Pde_Desk_Telegram_DeskOutcome>,
    getSelfChatId: () => Promise<string>,
    cleanupAcceptanceMessage: (chatId: string, messageId: string) => Promise<void>,
    close: () => Promise<void>,
    isReady: () => boolean,
  }>;
  type Pde_Desk_Telegram_Service_Authorization = Readonly<{
    start: (ownerKey: string) => Promise<Pde_Desk_Telegram_AuthorizationSnapshot>,
    get: (ownerKey: string) => Pde_Desk_Telegram_AuthorizationSnapshot,
    subscribe: (ownerKey: string, listener: (snapshot: object) => void) => () => void,
    qr: (ownerKey: string) => Promise<Buffer>,
    submitPassword: (ownerKey: string, password: unknown) => Promise<Pde_Desk_Telegram_AuthorizationPasswordResult>,
    cancel: (ownerKey: string) => void,
    shutdown: () => void,
  }>;
  type Pde_Desk_Telegram_Adapter_Any = Readonly<{
    getMe: () => Promise<Pde_Desk_Telegram_Identity>,
    getMessage?: (input: Pde_Desk_Telegram_Message_Get_Input) => Promise<Pde_Desk_Telegram_History_Message>,
    getMessageReactions?: (input: Pde_Desk_Telegram_Message_Reactions_Input) => Promise<Pde_Desk_Telegram_Message_Reactions_Result>,
    sendMessage: (input: Pde_Desk_Telegram_Message_Input) => Promise<Pde_Desk_Telegram_DeskOutcome>,
  }>;
  type Pde_Desk_Telegram_Adapter_BotApi = Pde_Desk_Telegram_Adapter_Any;
  type Pde_Desk_Telegram_Identity = Readonly<{userId: string, username?: string, firstName?: string, lastName?: string, isBot?: boolean}>;
  type Pde_Desk_Telegram_Contacts_Result = Readonly<{totalCount: number, contacts: ReadonlyArray<Pde_Desk_Telegram_Identity>} >;
  type Pde_Desk_Telegram_Chat_Type = 'private'|'basicGroup'|'supergroup'|'channel'|'secret';
  type Pde_Desk_Telegram_Chat = Readonly<{chatId: string, type: Pde_Desk_Telegram_Chat_Type, title: string}>;
  type Pde_Desk_Telegram_Chat_List_Input = Readonly<{limit: number}>;
  type Pde_Desk_Telegram_Chat_Get_Input = Readonly<{chatId: string}>;
  type Pde_Desk_Telegram_Chat_Search_Input = Readonly<{query: string, limit: number}>;
  /** History fills limit from successive TDLib batches unless an empty batch ends the available history. */
  type Pde_Desk_Telegram_Chat_History_Input = Readonly<{chatId: string, beforeMessageId?: string, limit: number}>;
  type Pde_Desk_Telegram_Message_Get_Input = Readonly<{chatId: string, messageId: string}>;
  type Pde_Desk_Telegram_Message_Reactions_Input = Readonly<{chatId: string, messageIds: ReadonlyArray<string>, includeBreakdown: boolean}>;
  type Pde_Desk_Telegram_NonPaid_Reaction = Readonly<{type: 'emoji', emoji: string, count: number} | {type: 'customEmoji', customEmojiId: string, count: number}>;
  type Pde_Desk_Telegram_Reaction_Counts_Input = Readonly<{chatId: string, messageId: string, includeBreakdown: boolean}>;
  type Pde_Desk_Telegram_Reaction_Counts = Readonly<{chatId: string, messageId: string, totalCount: number, reactions?: ReadonlyArray<Pde_Desk_Telegram_NonPaid_Reaction>}>;
  type Pde_Desk_Telegram_Reaction_Count_Outcome = Readonly<
    {messageId: string, status: 'success', totalCount: number, reactions?: ReadonlyArray<Pde_Desk_Telegram_NonPaid_Reaction>}
    | {messageId: string, status: 'failed', error: Pde_Desk_Telegram_ErrorData}
  >;
  type Pde_Desk_Telegram_Message_Reactions_Result = Readonly<{chatId: string, paidReactionsIncluded: false, results: ReadonlyArray<Pde_Desk_Telegram_Reaction_Count_Outcome>}>;
  type Pde_Desk_Telegram_Chat_List_Result = Readonly<{chats: ReadonlyArray<Pde_Desk_Telegram_Chat>}>;
  type Pde_Desk_Telegram_Reply_To = Readonly<{chatId?: string, messageId?: string, quote?: string}>;
  type Pde_Desk_Telegram_Message_Reaction = Readonly<
    {type: 'emoji', emoji: string, count: number}
    | {type: 'customEmoji', customEmojiId: string, count: number}
    | {type: 'paid', count: number}
  >;
  type Pde_Desk_Telegram_Message_Reactions = ReadonlyArray<Pde_Desk_Telegram_Message_Reaction> | undefined;
  type Pde_Desk_Telegram_History_Message = Readonly<{chatId: string, messageId: string, date: number, contentType: string, senderUserId?: string, senderChatId?: string, text?: string, replyTo?: Pde_Desk_Telegram_Reply_To, reactions?: Pde_Desk_Telegram_Message_Reactions}>;
  type Pde_Desk_Telegram_History_Result = Readonly<{chatId: string, messages: ReadonlyArray<Pde_Desk_Telegram_History_Message>, nextBeforeMessageId?: string}>;
  type Pde_Desk_Telegram_Message_Entity = Readonly<{
    type: 'bold'|'italic'|'underline'|'strikethrough'|'spoiler'|'blockQuote'|'expandableBlockQuote'|'code'|'pre'|'preCode'|'textUrl'|'mentionName'|'customEmoji',
    offset: number,
    length: number,
    url?: string,
    language?: string,
    userId?: string,
    customEmojiId?: string,
  }>;
  type Pde_Desk_Telegram_Message_Input = Readonly<{
    chatId?: unknown,
    text?: unknown,
    disableLinkPreview?: boolean,
    parseMode?: 'Markdown'|'MarkdownV2'|'HTML',
    entities?: ReadonlyArray<Pde_Desk_Telegram_Message_Entity>,
  }>;
  type Pde_Desk_Telegram_OperationResult = Readonly<{userId?: string, username?: string, firstName?: string, lastName?: string, chatId?: string, messageId?: string, senderUserId?: string, senderChatId?: string, text?: string, totalCount?: number, contacts?: ReadonlyArray<Pde_Desk_Telegram_Identity>, type?: Pde_Desk_Telegram_Chat_Type, title?: string, chats?: ReadonlyArray<Pde_Desk_Telegram_Chat>, messages?: ReadonlyArray<Pde_Desk_Telegram_History_Message>, results?: ReadonlyArray<Pde_Desk_Telegram_Reaction_Count_Outcome>, paidReactionsIncluded?: false, nextBeforeMessageId?: string, date?: number, contentType?: string, replyTo?: Pde_Desk_Telegram_Reply_To, reactions?: Pde_Desk_Telegram_Message_Reactions} >;
  type Pde_Desk_Telegram_DeskOutcome = Readonly<{status: string, result?: Pde_Desk_Telegram_OperationResult, error?: Pde_Desk_Telegram_ErrorData}>;
  type Pde_Desk_Telegram_Service_Telegram = Readonly<{
    getMe: () => Promise<Pde_Desk_Telegram_DeskOutcome>,
    send: (input: object, invocation?: Pde_Desk_Telegram_Local_Invocation) => Promise<Pde_Desk_Telegram_DeskOutcome>,
    execute: (operation: Pde_Sdk_Operation_Id, input: object, invocation?: Pde_Desk_Telegram_Local_Invocation) => Promise<Pde_Desk_Telegram_DeskOutcome>,
    executeLegacy: (operation: Pde_Sdk_Operation_Id, input: object) => Promise<Pde_Desk_Telegram_DeskOutcome>,
  }>;
  type Pde_Desk_Telegram_Resource_Connection_Router_Binding = Readonly<{
    kind: 'user'|'bot',
    adapter: Partial<Pde_Desk_Telegram_Adapter_Any>,
  }>;
  type Pde_Desk_Telegram_Service_ResourceConnectionRouter = Readonly<{
    bind: (resourceConnection: string, binding: Pde_Desk_Telegram_Resource_Connection_Router_Binding) => void,
    resolve: (resourceConnection: string|undefined, operationId: Pde_Sdk_Operation_Id) => Pde_Desk_Telegram_Adapter_Any,
    unbind: (resourceConnection: string) => void,
  }>;
  type Pde_Desk_Telegram_Service_Desk = Readonly<{
    operations: () => ReadonlyArray<Pde_Sdk_Operation_Descriptor>,
    descriptors: () => ReadonlyArray<Pde_Sdk_Operation_Descriptor>,
    contribution: () => Pde_Sdk_Desk,
    invoke: (operation: Pde_Sdk_Operation_Id, input: Record<string, unknown>) => Promise<Pde_Desk_Telegram_DeskOutcome>,
    execute: (operation: Pde_Sdk_Operation_Id, input?: object) => Promise<Pde_Desk_Telegram_DeskOutcome>,
  }>;
  type Pde_Desk_Telegram_Api_Desk = Pde_Desk_Telegram_Service_Desk;
}

export {};
