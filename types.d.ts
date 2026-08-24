declare global {
  type Pde_Desk_Telegram_Node_FsPromises = typeof import("node:fs/promises");
  type Pde_Desk_Telegram_Node_Path = typeof import("node:path");
  type Pde_Desk_Telegram_ErrorData = Readonly<{code: string, message: string}>;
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
    testBotToken?: string,
    testChatId?: string,
    testChannelId?: string,
    productionAcceptance?: boolean,
  }>;
  type Pde_Desk_Telegram_Bridge_Tdl = Readonly<{
    load: (config: Pde_Desk_Telegram_Config) => Promise<object>,
  }>;
  type Pde_Desk_Telegram_Bridge_Tdl_Client = {configure: (options: object) => void};
  type Pde_Desk_Telegram_Bridge_Tdl_Prebuild = {getTdjson: () => string};
  type Pde_Desk_Telegram_Adapter_Tdlib = Readonly<{
    initialize: () => Promise<void>,
    authorizeInteractive: (options?: Pde_Desk_Telegram_Authorization_Options) => Promise<Pde_Desk_Telegram_Identity>,
    getMe: () => Promise<Pde_Desk_Telegram_Identity>,
    sendMessage: (input: object) => Promise<Pde_Desk_Telegram_DeskOutcome>,
    getSelfChatId: () => Promise<string>,
    cleanupAcceptanceMessage: (chatId: string, messageId: string) => Promise<void>,
    close: () => Promise<void>,
    isReady: () => boolean,
  }>;
  type Pde_Desk_Telegram_Authorization_Options = Readonly<{
    method?: 'qr'|'phone',
    onQrLoginLink?: (link: string, details: {replaced: boolean}) => void|Promise<void>,
    requestPhoneNumber?: (details: {retry: boolean}) => Promise<string>,
    requestAuthenticationCode?: (details: {retry: boolean, codeInfo?: object}) => Promise<string>,
    requestPassword?: (details: {retry: boolean, passwordHint?: string}) => Promise<string>,
    requestEmailAddress?: (details: {state: object}) => Promise<string>,
    requestEmailCode?: (details: {state: object}) => Promise<string>,
    requestRegistration?: (details: {state: object}) => Promise<string>,
  }>;
  type Pde_Desk_Telegram_Cli_Interactive = Readonly<{
    chooseMethod: () => Promise<'qr'|'phone'>,
    showQrLoginLink: (link: string, details?: {replaced?: boolean}) => void|Promise<void>,
    requestPhoneNumber: (details?: object) => Promise<string>,
    requestAuthenticationCode: (details?: object) => Promise<string>,
    requestPassword: (details: object) => Promise<string>,
    requestEmailAddress: (details?: object) => Promise<string>,
    requestEmailCode: (details?: object) => Promise<string>,
    requestRegistration: (details?: object) => Promise<string>,
  }>;
  type Pde_Desk_Telegram_Adapter_Any = Readonly<{
    getMe: () => Promise<Pde_Desk_Telegram_Identity>,
    sendMessage: (input: {chatId: string, text: string}) => Promise<Pde_Desk_Telegram_DeskOutcome>,
  }>;
  type Pde_Desk_Telegram_Adapter_BotApi = Pde_Desk_Telegram_Adapter_Any;
  type Pde_Desk_Telegram_Identity = Readonly<{userId: string, username?: string, firstName?: string, lastName?: string, isBot?: boolean}>;
  type Pde_Desk_Telegram_Message_Input = Readonly<{chatId?: unknown, text?: unknown}>;
  type Pde_Desk_Telegram_OperationResult = Readonly<{userId?: string, username?: string, firstName?: string, lastName?: string, chatId?: string, messageId?: string, senderUserId?: string, text?: string}>;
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
