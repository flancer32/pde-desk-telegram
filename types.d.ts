import '@flancer32/pde-desk-api';
declare global {
    type Pde_Desk_Telegram_Adapter = import('./web/resource/Adapter.mjs').default;
    type Pde_Desk_Telegram_Adapter__Class = typeof import('./web/resource/Adapter.mjs').default;
    type Pde_Desk_Telegram_Client = {getMe:() => Promise<unknown>};
    type Pde_Desk_Telegram_MtcuteClientPort = import('./web/resource/MtcuteClientPort.mjs').default;
    type Pde_Desk_Telegram_MtcuteClientPort__Class = typeof import('./web/resource/MtcuteClientPort.mjs').default;
    type Pde_Desk_Telegram_Session = import('./web/resource/Session.mjs').default;
    type Pde_Desk_Telegram_Session__Class = typeof import('./web/resource/Session.mjs').default;
    type Pde_Desk_Telegram_Cli_Plugin = import('./src/Cli/Plugin.mjs').default;
    type Pde_Desk_Telegram_Cli_Plugin__Class = typeof import('./src/Cli/Plugin.mjs').default;
}
export {};
