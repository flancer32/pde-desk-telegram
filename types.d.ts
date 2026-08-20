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
  type Alarisa_Dcr_Tool_Telegram_Identity = Readonly<{userId: string, username?: string, firstName?: string, lastName?: string}>;
  type Alarisa_Dcr_Tool_Telegram_ToolResult = Readonly<{userId?: string, username?: string, firstName?: string, lastName?: string, chatId?: string, messageId?: string, senderUserId?: string, text?: string}>;
  type Alarisa_Dcr_Tool_Telegram_ToolOutcome = Readonly<{status: string, result?: Alarisa_Dcr_Tool_Telegram_ToolResult, error?: Alarisa_Dcr_Tool_Telegram_ErrorData}>;
  type Alarisa_Dcr_Tool_Telegram_Service_Telegram = Readonly<{
    getMe: () => Promise<Alarisa_Dcr_Tool_Telegram_ToolOutcome>,
    send: (input: object) => Promise<Alarisa_Dcr_Tool_Telegram_ToolOutcome>,
  }>;
  type Alarisa_Dcr_Tool_Telegram_OperationDescriptor = Readonly<Record<string, unknown>>;
  type Alarisa_Dcr_Tool_Telegram_Service_Tool = Readonly<{
    operations: () => ReadonlyArray<Alarisa_Dcr_Tool_Telegram_OperationDescriptor>,
    execute: (operation: string, input?: object) => Promise<Alarisa_Dcr_Tool_Telegram_ToolOutcome>,
  }>;
  type Alarisa_Dcr_Tool_Telegram_Api_Tool = Alarisa_Dcr_Tool_Telegram_Service_Tool;
}

export {};
