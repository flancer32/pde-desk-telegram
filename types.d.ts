declare global {
  type TeqFw_Web_Back_Pipeline_RequestContext = {
    request: {url?: string, method?: string, headers?: Record<string, unknown>, on: Function, once: Function},
    response: {headersSent?: boolean, writableEnded?: boolean, writeHead: Function, write: Function, end: Function, once: Function},
    data: Record<string, unknown>,
    completed?: boolean,
  };
  type TeqFw_Web_Back_PipelineEngine = Readonly<{addHandler: (handler: object) => void}>;
  type TeqFw_Web_Back_Handler_Static = Readonly<{init: (options: object) => Promise<void>}>;
  type TeqFw_Web_Back_Dto_Source = object;
  type TeqFw_Web_Back_Dto_Source__Factory = Readonly<{create: (options: object) => TeqFw_Web_Back_Dto_Source}>;
  type TeqFw_Web_Back_Dto_Info__Factory = Readonly<{create: (options: object) => object}>;
  type TeqFw_Web_Back_Enum_Stage = Readonly<{PROCESS: string}>;
  type Pde_Desk_Telegram_Node_FsPromises = typeof import("node:fs/promises");
  type Pde_Desk_Telegram_Node_Path = typeof import("node:path");
  type Pde_Desk_Telegram_ErrorData = Readonly<{code: string, message: string}>;
  type Pde_Desk_Telegram_SafeAuthorizationError = Readonly<{code: string, message: string}>;
  type Pde_Desk_Telegram_QrAuthorizationOptions = Readonly<{onState: (state: object) => void|Promise<void>}>;
  type Pde_Desk_Telegram_AuthorizationPasswordResult = Readonly<{accepted: boolean, error?: Pde_Desk_Telegram_ErrorData}>;
  type Pde_Desk_Telegram_AuthorizationSnapshot = Readonly<{state: string, qrRevision?: number, error?: Pde_Desk_Telegram_ErrorData}>;
  type Pde_Sdk_Operation_Registry = Readonly<{register: (descriptor: Pde_Sdk_Operation_Descriptor) => void}>;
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
  type Pde_Runtime_Web_OwnerGuard = Readonly<{
    authenticate: (request: object) => Promise<{sessionKey: string}|undefined>,
    authorize: (request: object) => Promise<{sessionKey: string}|undefined>,
    isActive: (sessionKey: string) => Promise<boolean>,
    isUnsafe: (method: string) => boolean,
  }>;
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
    searchChats: (input: Pde_Desk_Telegram_Chat_Search_Input) => Promise<Pde_Desk_Telegram_Chat_List_Result>,
    getChatHistory: (input: Pde_Desk_Telegram_Chat_History_Input) => Promise<Pde_Desk_Telegram_History_Result>,
    sendMessage: (input: object) => Promise<Pde_Desk_Telegram_DeskOutcome>,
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
    sendMessage: (input: {chatId: string, text: string}) => Promise<Pde_Desk_Telegram_DeskOutcome>,
  }>;
  type Pde_Desk_Telegram_Adapter_BotApi = Pde_Desk_Telegram_Adapter_Any;
  type Pde_Desk_Telegram_Identity = Readonly<{userId: string, username?: string, firstName?: string, lastName?: string, isBot?: boolean}>;
  type Pde_Desk_Telegram_Contacts_Result = Readonly<{totalCount: number, contacts: ReadonlyArray<Pde_Desk_Telegram_Identity>} >;
  type Pde_Desk_Telegram_Chat_Type = 'private'|'basicGroup'|'supergroup'|'channel'|'secret';
  type Pde_Desk_Telegram_Chat = Readonly<{chatId: string, type: Pde_Desk_Telegram_Chat_Type, title: string}>;
  type Pde_Desk_Telegram_Chat_List_Input = Readonly<{limit: number}>;
  type Pde_Desk_Telegram_Chat_Get_Input = Readonly<{chatId: string}>;
  type Pde_Desk_Telegram_Chat_Search_Input = Readonly<{query: string, limit: number}>;
  type Pde_Desk_Telegram_Chat_History_Input = Readonly<{chatId: string, beforeMessageId?: string, limit: number}>;
  type Pde_Desk_Telegram_Chat_List_Result = Readonly<{chats: ReadonlyArray<Pde_Desk_Telegram_Chat>}>;
  type Pde_Desk_Telegram_History_Message = Readonly<{chatId: string, messageId: string, date: number, contentType: string, senderUserId?: string, senderChatId?: string, text?: string}>;
  type Pde_Desk_Telegram_History_Result = Readonly<{chatId: string, messages: ReadonlyArray<Pde_Desk_Telegram_History_Message>, nextBeforeMessageId?: string}>;
  type Pde_Desk_Telegram_Message_Input = Readonly<{chatId?: unknown, text?: unknown}>;
  type Pde_Desk_Telegram_OperationResult = Readonly<{userId?: string, username?: string, firstName?: string, lastName?: string, chatId?: string, messageId?: string, senderUserId?: string, senderChatId?: string, text?: string, totalCount?: number, contacts?: ReadonlyArray<Pde_Desk_Telegram_Identity>, type?: Pde_Desk_Telegram_Chat_Type, title?: string, chats?: ReadonlyArray<Pde_Desk_Telegram_Chat>, messages?: ReadonlyArray<Pde_Desk_Telegram_History_Message>, nextBeforeMessageId?: string, date?: number, contentType?: string} >;
  type Pde_Desk_Telegram_DeskOutcome = Readonly<{status: string, result?: Pde_Desk_Telegram_OperationResult, error?: Pde_Desk_Telegram_ErrorData}>;
  type Pde_Desk_Telegram_Service_Telegram = Readonly<{
    getMe: () => Promise<Pde_Desk_Telegram_DeskOutcome>,
    send: (input: object, invocation?: Pde_Sdk_Desk_Invocation) => Promise<Pde_Desk_Telegram_DeskOutcome>,
    execute: (operation: Pde_Sdk_Operation_Id, input: object, invocation: Pde_Sdk_Desk_Invocation) => Promise<Pde_Desk_Telegram_DeskOutcome>,
    executeLegacy: (operation: Pde_Sdk_Operation_Id, input: object) => Promise<Pde_Desk_Telegram_DeskOutcome>,
  }>;
  type Pde_Desk_Telegram_Resource_Connection_Router_Binding = Readonly<{
    kind: 'user'|'bot',
    adapter: Partial<Pde_Desk_Telegram_Adapter_Any>,
  }>;
  type Pde_Desk_Telegram_Service_ResourceConnectionRouter = Readonly<{
    bind: (resourceConnection: Pde_Sdk_Resource_Connection, binding: Pde_Desk_Telegram_Resource_Connection_Router_Binding) => void,
    resolve: (resourceConnection: Pde_Sdk_Resource_Connection|undefined, operationId: Pde_Sdk_Operation_Id) => Pde_Desk_Telegram_Adapter_Any,
    unbind: (resourceConnection: Pde_Sdk_Resource_Connection) => void,
  }>;
  type Pde_Desk_Telegram_Service_Desk = Readonly<{
    operations: () => ReadonlyArray<Pde_Sdk_Operation_Descriptor>,
    descriptors: () => ReadonlyArray<Pde_Sdk_Operation_Descriptor>,
    invoke: (operation: Pde_Sdk_Operation_Id, input: Record<string, unknown>, invocation: Pde_Sdk_Desk_Invocation) => Promise<Pde_Desk_Telegram_DeskOutcome>,
    execute: (operation: Pde_Sdk_Operation_Id, input?: object, invocation?: Pde_Sdk_Desk_Invocation) => Promise<Pde_Desk_Telegram_DeskOutcome>,
  }>;
  type Pde_Desk_Telegram_Api_Desk = Pde_Desk_Telegram_Service_Desk;
}

export {};
