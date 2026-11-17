// @ts-check
// Declarative candidate; the PRT owns enablement, Exposure and invocation policy.
export const namespaces = Object.freeze([
    Object.freeze({prefix: 'Pde_Desk_Telegram_', target: './web/resource/', defaultExt: '.mjs'}),
]);
export const adapter = 'Pde_Desk_Telegram_Adapter$';

// Optional local human setup entry; the host supplies its existing browser Container.
export const setup = './web/app/setup.mjs';
