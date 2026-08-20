declare global {
  type Alarisa_Dcr_Tool_Telegram_Node_FsPromises = typeof import("node:fs/promises");
  type Alarisa_Dcr_Tool_Telegram_Node_Path = typeof import("node:path");
  type Alarisa_Dcr_Tool_Telegram_ErrorData = Readonly<{code: string, message: string}>;
  type Alarisa_Dcr_Tool_Telegram_Config = Readonly<{
    apiId?: number,
    apiHash?: string,
    tdjsonPath?: string,
    databaseDirectory?: string,
    filesDirectory?: string,
    useTestDc: boolean,
    sendTimeoutMs: number,
    testBotToken?: string,
    testChatId?: string,
    productionAcceptance?: boolean,
  }>;
  type Alarisa_Dcr_Tool_Telegram_Bridge_Tdl = Readonly<{
    load: (config: Alarisa_Dcr_Tool_Telegram_Config) => Promise<object>,
  }>;
  type Alarisa_Dcr_Tool_Telegram_Bridge_Tdl_Client = {configure: (options: object) => void};
  type Alarisa_Dcr_Tool_Telegram_Bridge_Tdl_Prebuild = {getTdjson: () => string};
  type Alarisa_Dcr_Tool_Telegram_Adapter_Tdlib = Readonly<{
    initialize: () => Promise<void>,
    authorizeInteractive: (loginDetails?: object) => Promise<Alarisa_Dcr_Tool_Telegram_Identity>,
    getMe: () => Promise<Alarisa_Dcr_Tool_Telegram_Identity>,
    sendMessage: (input: object) => Promise<Alarisa_Dcr_Tool_Telegram_ToolOutcome>,
    getSelfChatId: () => Promise<string>,
    cleanupAcceptanceMessage: (chatId: string, messageId: string) => Promise<void>,
    close: () => Promise<void>,
    isReady: () => boolean,
  }>;
  type Alarisa_Dcr_Tool_Telegram_Adapter_Any = Readonly<{
    getMe: () => Promise<Alarisa_Dcr_Tool_Telegram_Identity>,
    sendMessage: (input: {chatId: string, text: string}) => Promise<Alarisa_Dcr_Tool_Telegram_ToolOutcome>,
  }>;
  type Alarisa_Dcr_Tool_Telegram_Adapter_BotApi = Alarisa_Dcr_Tool_Telegram_Adapter_Any;
  type Alarisa_Dcr_Tool_Telegram_Identity = Readonly<{userId: string, username?: string, firstName?: string, lastName?: string, isBot?: boolean}>;
  type Alarisa_Dcr_Tool_Telegram_Message_Input = Readonly<{chatId?: unknown, text?: unknown}>;
  type Alarisa_Dcr_Tool_Telegram_ToolResult = Readonly<{userId?: string, username?: string, firstName?: string, lastName?: string, chatId?: string, messageId?: string, senderUserId?: string, text?: string}>;
  type Alarisa_Dcr_Tool_Telegram_ToolOutcome = Readonly<{status: string, result?: Alarisa_Dcr_Tool_Telegram_ToolResult, error?: Alarisa_Dcr_Tool_Telegram_ErrorData}>;
  type Alarisa_Dcr_Tool_Telegram_Service_Telegram = Readonly<{
    getMe: () => Promise<Alarisa_Dcr_Tool_Telegram_ToolOutcome>,
    send: (input: object, invocation?: Alarisa_Dcr_Contract_Tool_Invocation) => Promise<Alarisa_Dcr_Tool_Telegram_ToolOutcome>,
    execute: (operation: Alarisa_Dcr_Contract_Operation_Id, input: object, invocation: Alarisa_Dcr_Contract_Tool_Invocation) => Promise<Alarisa_Dcr_Tool_Telegram_ToolOutcome>,
    executeLegacy: (operation: Alarisa_Dcr_Contract_Operation_Id, input: object) => Promise<Alarisa_Dcr_Tool_Telegram_ToolOutcome>,
  }>;
  type Alarisa_Dcr_Tool_Telegram_Identity_Router_Binding = Readonly<{
    kind: 'user'|'bot',
    adapter: Partial<Alarisa_Dcr_Tool_Telegram_Adapter_Any>,
  }>;
  type Alarisa_Dcr_Tool_Telegram_Service_IdentityRouter = Readonly<{
    bind: (externalIdentity: Alarisa_Dcr_Contract_External_Identity, binding: Alarisa_Dcr_Tool_Telegram_Identity_Router_Binding) => void,
    resolve: (externalIdentity: Alarisa_Dcr_Contract_External_Identity|undefined, operationId: Alarisa_Dcr_Contract_Operation_Id) => Alarisa_Dcr_Tool_Telegram_Adapter_Any,
    unbind: (externalIdentity: Alarisa_Dcr_Contract_External_Identity) => void,
  }>;
  type Alarisa_Dcr_Tool_Telegram_Service_Tool = Readonly<{
    operations: () => ReadonlyArray<Alarisa_Dcr_Contract_Operation_Descriptor>,
    descriptors: () => ReadonlyArray<Alarisa_Dcr_Contract_Operation_Descriptor>,
    invoke: (operation: Alarisa_Dcr_Contract_Operation_Id, input: Record<string, unknown>, invocation: Alarisa_Dcr_Contract_Tool_Invocation) => Promise<Alarisa_Dcr_Tool_Telegram_ToolOutcome>,
    execute: (operation: Alarisa_Dcr_Contract_Operation_Id, input?: object, invocation?: Alarisa_Dcr_Contract_Tool_Invocation) => Promise<Alarisa_Dcr_Tool_Telegram_ToolOutcome>,
  }>;
  type Alarisa_Dcr_Tool_Telegram_Api_Tool = Alarisa_Dcr_Tool_Telegram_Service_Tool;
}

export {};
