// @ts-check

/**
 * @namespace Pde_Desk_Telegram_Cli_Plugin
 * @description Mounts browser-safe Telegram Adapter sources without hosting a Telegram session in Node.
 * @implements {TeqFw_Cli_Api_Plugin}
 */
export default class Plugin {
    /**
     * @param {object} deps
     * @param {TeqFw_Web_Back_Handler_Static} deps.staticHandler
     * @param {TeqFw_Web_Back_Dto_Source__Factory} deps.dtoSource
     * @param {typeof import('node:url')} deps.url
     * @param {typeof import('node:module')} deps.module
     * @param {typeof import('node:path')} deps.path
     * @param {typeof import('node:fs/promises')} deps.fs
     */
    constructor({staticHandler, dtoSource, url, module, path, fs}) {
        /** @returns {Promise<void>} */
        this.onStartup = async function () {
            const sources = [
                {root: url.fileURLToPath(new URL('../../web/', import.meta.url)), prefix: '/desk/telegram/',
                    allow: {'.': ['init.mjs', 'authorization.mjs', 'connect.mjs', 'setup.mjs', 'preferences.mjs']}, defaults: []},
                {root: url.fileURLToPath(new URL('../', import.meta.url)), prefix: '/desk/telegram/src/',
                    allow: {'.': ['Adapter.mjs', 'Session.mjs']}, defaults: []},
            ];
            const require = module.createRequire(import.meta.url);
            const packages = ['@mtcute/web', '@mtcute/core', '@mtcute/wasm', '@mtcute/tl-runtime',
                '@mtcute/file-id', '@fuman/io', '@fuman/net', '@fuman/utils', 'long'];
            for (const name of packages) {
                let root = path.dirname(require.resolve(name));
                // Find the published package root even when the default Node export lives in umd/.
                while (true) {
                    try {
                        const metadata = JSON.parse(await fs.readFile(path.join(root, 'package.json'), 'utf8'));
                        if (metadata.name === name) break;
                    } catch {}
                    const parent = path.dirname(root);
                    if (parent === root) throw new Error('Missing Telegram browser dependency.');
                    root = parent;
                }
                sources.push({root, prefix: `/desk/telegram/vendor/${name}/`, allow: {'.': ['.']}, defaults: []});
            }
            await staticHandler.init({sources: sources.map(source => dtoSource.create(source))});
        };
        /** @returns {Promise<void>} */
        this.onShutdown = async function () {};
    }
}
export const __deps__ = Object.freeze({default: Object.freeze({
    staticHandler: 'TeqFw_Web_Back_Handler_Static$', dtoSource: 'TeqFw_Web_Back_Dto_Source__Factory$', url: 'node:url',
    module: 'node:module', path: 'node:path', fs: 'node:fs/promises',
})});
