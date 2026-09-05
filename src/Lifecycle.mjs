// @ts-check

/**
 * @namespace Pde_Desk_Telegram_Lifecycle
 * @description Registers the atomic Telegram Desk contribution and protected Desk web resources before web startup.
 */

/**
 * @param {object} deps
 * @param {Pde_Desk_Telegram_Adapter_Tdlib} deps.adapter
 * @param {Pde_Desk_Telegram_Service_ResourceConnectionRouter} deps.router
 * @param {Pde_Desk_Telegram_Api_Desk} deps.desk
 * @param {Pde_Sdk_Desk_Registry} deps.registry
 * @param {any} deps.editors
 * @param {TeqFw_Web_Back_PipelineEngine} deps.pipeline
 * @param {TeqFw_Web_Back_Handler_Static} deps.staticHandler
 * @param {Pde_Desk_Telegram_Web_Static} deps.staticSource
 * @param {Pde_Desk_Telegram_Web_Handler_Authorization} deps.authorizationHandler
 * @param {Pde_Desk_Telegram_Web_Handler_Delegation} deps.delegationHandler
 * @param {Pde_Desk_Telegram_Service_Authorization} deps.authorization
 * @returns {TeqFw_Cli_Api_Plugin}
 */
export default function Lifecycle({adapter, router, desk, registry, editors, pipeline, staticHandler, staticSource, authorizationHandler, delegationHandler, authorization}) {
    let unregister;
    let unregisterEditor;
    return {
        onStartup: async function() {
            router.bind('telegram:primary', {kind: 'user', adapter});
            unregister = registry.register(desk.contribution());
            unregisterEditor = editors.register({
                version: 1,
                deskId: 'telegram',
                capabilityId: 'telegram.messages.send',
                factory: 'Pde_Desk_Telegram_DelegationEditor_Factory$',
                element: 'pde-telegram-message-delegation',
                namespaces: [{prefix: 'Pde_Desk_Telegram_DelegationEditor_', root: '/desk/telegram/DelegationEditor/', ext: '.mjs'}],
            });
            await staticHandler.init({sources: staticSource.create()});
            pipeline.addHandler(authorizationHandler);
            pipeline.addHandler(delegationHandler);
        },
        onShutdown: async function() {
            authorization.shutdown();
            unregisterEditor?.();
            unregister?.();
            router.unbind('telegram:primary');
            await adapter.close();
        },
    };
}

export const __deps__ = Object.freeze({
    default: Object.freeze({
        adapter: 'Pde_Desk_Telegram_Adapter_Tdlib$',
        router: 'Pde_Desk_Telegram_Service_ResourceConnectionRouter$',
        desk: 'Pde_Desk_Telegram_Api_Desk$',
        registry: 'Pde_Sdk_Desk_Registry$',
        editors: 'Pde_Runtime_Web_DelegationEditorRegistry$',
        pipeline: 'TeqFw_Web_Back_PipelineEngine$',
        staticHandler: 'TeqFw_Web_Back_Handler_Static$',
        staticSource: 'Pde_Desk_Telegram_Web_Static$',
        authorizationHandler: 'Pde_Desk_Telegram_Web_Handler_Authorization$',
        delegationHandler: 'Pde_Desk_Telegram_Web_Handler_Delegation$',
        authorization: 'Pde_Desk_Telegram_Service_Authorization$',
    }),
});
