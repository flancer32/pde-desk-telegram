import '@flancer32/pde-sdk-desk';
declare global {
    type Pde_Desk_Telegram_Adapter = import('./src/Adapter.mjs').default;
    type Pde_Desk_Telegram_Adapter__Class = typeof import('./src/Adapter.mjs').default;
    type Pde_Desk_Telegram_Cancel = () => void;
    type Pde_Desk_Telegram_Chat = Readonly<{chatId: string; kind: string; title: string}>;
    type Pde_Desk_Telegram_ChatPage = {chats: Pde_Desk_Telegram_Chat[]; nextCursor?: string};
    type Pde_Desk_Telegram_Cli_Plugin = import('./src/Cli/Plugin.mjs').default;
    type Pde_Desk_Telegram_Cli_Plugin__Class = typeof import('./src/Cli/Plugin.mjs').default;
    type Pde_Desk_Telegram_Client = {getMe: () => Promise<unknown>; getContacts?: () => Promise<unknown[]>; getPeer?: (id: number) => Promise<unknown>;
        iterDialogs?: (params: Record<string, unknown>) => any;
        getHistory?: (id: number, params: Record<string, unknown>) => Promise<any[]>;
        sendText?: (id: number, text: string, params: {abortSignal: AbortSignal; disableWebPreview: boolean}) => Promise<any>};
    type Pde_Desk_Telegram_ContactPage = {contacts: Pde_Desk_Telegram_Identity[]};
    type Pde_Desk_Telegram_Diagnostics = (data: {operation: string; limit: number; continuation: boolean; yieldedCount: number; hasNextCursor: boolean}) => void;
    type Pde_Desk_Telegram_Failure = Error & {code: string};
    /** Content-only projection; reaction presence and counts are never part of history. */
    type Pde_Desk_Telegram_HistoryPage = {messages: Array<{messageId: string; chatId: string; date: string; text: string}>; nextBeforeMessageId?: string};
    type Pde_Desk_Telegram_Identity = Readonly<{userId: string; firstName?: string; lastName?: string; username?: string}>;
    type Pde_Desk_Telegram_ReadAction = (current: Pde_Desk_Telegram_Client) => Promise<any>;
    type Pde_Desk_Telegram_Result = Pde_Desk_Telegram_ContactPage | Pde_Desk_Telegram_Identity | Pde_Desk_Telegram_Chat | Pde_Desk_Telegram_ChatPage | Pde_Desk_Telegram_HistoryPage | Pde_Desk_Telegram_SendResult;
    type Pde_Desk_Telegram_SendResult = {status: string; chatId: string; messageId?: string};
    type Pde_Desk_Telegram_Session = import('./src/Session.mjs').default;
    type Pde_Desk_Telegram_Session__Class = typeof import('./src/Session.mjs').default;
}
export {};
