// @ts-check

/**
 * @namespace Pde_Desk_Telegram_Lifecycle
 * @description Registers Telegram operations and protected Desk web resources before web startup.
 */

/**
 * @param {object} deps
 * @param {Pde_Desk_Telegram_Adapter_Tdlib} deps.adapter
 * @param {Pde_Desk_Telegram_Api_Desk} deps.desk
 * @param {Pde_Sdk_Operation_Registry} deps.registry
 * @param {TeqFw_Web_Back_PipelineEngine} deps.pipeline
 * @param {TeqFw_Web_Back_Handler_Static} deps.staticHandler
 * @param {Pde_Desk_Telegram_Web_Static} deps.staticSource
 * @param {Pde_Desk_Telegram_Web_Handler_Authorization} deps.authorizationHandler
 * @param {Pde_Desk_Telegram_Service_Authorization} deps.authorization
 * @returns {TeqFw_Cli_Api_Plugin}
 */
export default function Lifecycle({adapter, desk, registry, pipeline, staticHandler, staticSource, authorizationHandler, authorization}) {
    return {
        onStartup: async function() {
            for (const descriptor of desk.operations()) registry.register(descriptor);
            await staticHandler.init({sources: staticSource.create()});
            pipeline.addHandler(authorizationHandler);
        },
        onShutdown: async function() {
            authorization.shutdown();
            await adapter.close();
        },
    };
}

export const __deps__ = Object.freeze({
    default: Object.freeze({
        adapter: 'Pde_Desk_Telegram_Adapter_Tdlib$',
        desk: 'Pde_Desk_Telegram_Api_Desk$',
        registry: 'Pde_Sdk_Operation_Registry$',
        pipeline: 'TeqFw_Web_Back_PipelineEngine$',
        staticHandler: 'TeqFw_Web_Back_Handler_Static$',
        staticSource: 'Pde_Desk_Telegram_Web_Static$',
        authorizationHandler: 'Pde_Desk_Telegram_Web_Handler_Authorization$',
        authorization: 'Pde_Desk_Telegram_Service_Authorization$',
    }),
});
