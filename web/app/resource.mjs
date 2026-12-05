/** @namespace Pde_Desk_Telegram_Web_app_resource
 * @description Composes the Telegram browser Resource dependency graph.
 */
// @ts-check

const loadContainer = async() => {
    const specifier = import.meta.url.startsWith('file:') ? '@teqfw/di' : '/pde/desk/di/esm.js';
    return (await import(specifier)).default;
};
const Container = await loadContainer();
const container = new Container({namespaces:[
    {prefix:'Pde_Desk_Telegram_Web_',target:new URL('../',import.meta.url).href,defaultExt:'.mjs'},
    {prefix:'Pde_Desk_Telegram_',target:new URL('../resource/',import.meta.url).href,defaultExt:'.mjs'},
    {prefix:'Pde_Desk_Telegram_Vendor_',target:new URL('../vendor/',import.meta.url).href,defaultExt:'.mjs'},
]});

export const session = await container.get('Pde_Desk_Telegram_Session$');
export const adapter = await container.get('Pde_Desk_Telegram_Adapter$');
export const createSetup = await container.get('Pde_Desk_Telegram_Web_app_setup$');
const startRuntime = await container.get('Pde_Desk_Telegram_Web_app_resourceRuntime$');
/** @type {any} */ let runtime;
export const getResourceRuntime = () => runtime;
export const resourceLifecycle = Object.freeze({start(options) {
    if(runtime) return runtime;
    runtime=startRuntime(options);
    return runtime;
}});
