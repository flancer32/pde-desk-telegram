// @ts-check

/**
 * @namespace Pde_Desk_Telegram_Cli_Plugin
 * @description Prepares Telegram Desk resources for the TeqFW Web server.
 * @implements {TeqFw_Cli_Api_Plugin}
 */

export default class Plugin {
    /**
     * @param {object} deps
     * @param {TeqFw_Cli_Config} deps.cli
     * @param {any} deps.publication
     * @param {TeqFw_Web_Back_PipelineEngine} deps.pipeline
     * @param {TeqFw_Web_Back_Handler_Static} deps.staticHandler
     * @param {TeqFw_Web_Back_Dto_Source__Factory} deps.sourceFactory
     * @param {Pde_Desk_Web_Assets} deps.assetProvider
     * @param {any} deps.render
     * @param {any} deps.tmplConfig
     * @param {typeof import('node:path')} deps.path
     * @param {typeof import('node:url').pathToFileURL} deps.pathToFileURL
     * @param {typeof import('node:module').findPackageJSON} deps.findPackageJSON
     * @param {typeof import('node:fs/promises').readFile} deps.readFile
     * @param {typeof import('node:crypto').createHash} deps.createHash
     */
    constructor({
        cli,
        publication,
        pipeline,
        staticHandler,
        sourceFactory,
        assetProvider,
        render,
        tmplConfig,
        path,
        pathToFileURL,
        findPackageJSON,
        readFile,
        createHash,
    }) {
        /** @returns {Promise<void>} */
        this.onStartup = async() => {
            if (publication.getMode() !== 'families') throw new Error('Telegram CMS publication must remain disabled');

            const root = pathToFileURL(path.resolve(cli.applicationRoot) + path.sep);
            const locale = tmplConfig.getDefaultLocale();
            const result = await render.perform({
                name: 'index.html',
                pkg: '@flancer32/pde-desk-app-web',
                locales: {user: locale, app: locale},
                data: {},
            });
            if (result.resultCode !== 'SUCCESS' || typeof result.content !== 'string') {
                throw new Error(`Required Desk template failed to render: ${result.resultCode}`);
            }
            const document = Buffer.from(result.content, 'utf8');
            let release = 'unpackaged';
            try {
                const manifest = JSON.parse(await readFile(new URL('release.json', root), 'utf8'));
                if (manifest.application !== 'pde-desk-telegram' || typeof manifest.release !== 'string') {
                    throw new Error('Invalid Telegram release manifest');
                }
                release = manifest.release;
            } catch (error) {
                if (error?.code !== 'ENOENT') throw error;
            }

            /** @param {string} name @returns {string} */
            const packageRoot = name => path.dirname(findPackageJSON(name, import.meta.url));
            const sources = [
                .../** @type {any[]} */ (assetProvider.staticSources(sourceFactory)),
                sourceFactory.create({root: path.resolve(cli.applicationRoot, 'web'), prefix: '/own/', allow: {'.': ['.']}}),
                sourceFactory.create({root: path.join(packageRoot('@mtcute/wasm')), prefix: '/vendor/mtcute/',
                    allow: {'.': ['index.js', 'mtcute.wasm', 'mtcute-simd.wasm']}}),
            ];
            await staticHandler.init({sources});

            const trustedOfficeOrigins = JSON.parse(process.env.TRUSTED_OFFICE_ORIGINS ?? '[]');
            if (!Array.isArray(trustedOfficeOrigins) || trustedOfficeOrigins.length > 16 ||
                new Set(trustedOfficeOrigins).size !== trustedOfficeOrigins.length ||
                trustedOfficeOrigins.some(value => {
                    try {
                        const parsed = new URL(value);
                        return parsed.origin !== value || parsed.protocol !== 'https:' || parsed.username || parsed.password;
                    } catch { return true; }
                })) throw new Error('TRUSTED_OFFICE_ORIGINS must contain exact HTTPS origins');

            const markup = result.content;
            const scripts = [...markup.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi)]
                .filter(([, attributes]) => !/\bsrc\s*=/i.test(attributes))
                .map(([, , content]) => content);
            const hashes = [...new Set(scripts.map(content => `'sha256-${createHash('sha256')
                .update(Buffer.from(content, 'utf8')).digest('base64')}'`))].join(' ');
            const socketOrigins = [
                'wss://pluto.web.telegram.org', 'wss://venus.web.telegram.org', 'wss://aurora.web.telegram.org',
                'wss://vesta.web.telegram.org', 'wss://flora.web.telegram.org',
            ].join(' ');
            const handler = {
                getRegistrationInfo: () => ({name: 'Pde_Desk_Telegram_Cli_Plugin_Routes', stage: 'PROCESS',
                    before: ['Fl32_Cms_Back_Web_Handler_StaticRoute', 'Fl32_Cms_Back_Web_Handler_Template', 'TeqFw_Web_Back_Handler_Static'], after: []}),
                /** @param {any} context @returns {Promise<void>} */
                async handle(context) {
                    const {request, response} = context;
                    const address = request.socket.localAddress?.replace(/^::ffff:/, '') ?? '';
                    const localHost = address.includes(':') ? `[${address}]:${request.socket.localPort}` : `${address}:${request.socket.localPort}`;
                    response.setHeader('Cache-Control', 'no-store');
                    response.setHeader('X-Content-Type-Options', 'nosniff');
                    response.setHeader('Referrer-Policy', 'origin');
                    response.setHeader('Content-Security-Policy', `default-src 'none'; script-src 'self' 'wasm-unsafe-eval' ${hashes}; style-src 'self'; img-src 'self'; manifest-src 'self'; connect-src 'self' ${socketOrigins}; frame-ancestors ${trustedOfficeOrigins.join(' ') || "'none'"}; base-uri 'none'; form-action 'none'`);
                    if (request.headers.host !== localHost || !['GET', 'HEAD'].includes(request.method)) {
                        response.writeHead(403);
                        response.end();
                        context.completed = true;
                        return;
                    }
                    const pathname = (request.url ?? '').split('?')[0];
                    if (pathname === '/') {
                        response.writeHead(302, {Location: '/pde/about'});
                        response.end();
                        context.completed = true;
                        return;
                    }
                    if (['/pde/about', '/pde/dashboard', '/pde/connect', '/pde/settings', '/pde/monitor'].includes(pathname)) {
                        response.writeHead(200, {'Content-Type': 'text/html; charset=utf-8', 'Content-Length': document.length});
                        response.end(request.method === 'HEAD' ? undefined : document);
                        context.completed = true;
                        return;
                    }
                    if (pathname === '/.well-known/pde-release') {
                        const body = JSON.stringify({application: 'pde-desk-telegram', release});
                        response.writeHead(200, {'Content-Type': 'application/json; charset=utf-8', 'Content-Length': Buffer.byteLength(body)});
                        response.end(request.method === 'HEAD' ? undefined : body);
                        context.completed = true;
                        return;
                    }
                    if (pathname === '/pde/desk/desk-config.mjs') {
                        const body = `export default ${JSON.stringify({trustedOfficeOrigins})};`;
                        response.writeHead(200, {'Content-Type': 'text/javascript; charset=utf-8', 'Content-Length': Buffer.byteLength(body)});
                        response.end(request.method === 'HEAD' ? undefined : body);
                        context.completed = true;
                    }
                },
            };
            pipeline.addHandler(handler);
        };
        /** @returns {Promise<void>} */
        this.onShutdown = async() => {};
    }
}
export const __deps__ = Object.freeze({default:Object.freeze({
    cli: 'TeqFw_Cli_Config$',
    publication: 'Fl32_Cms_Back_Publication_Policy$',
    pipeline: 'TeqFw_Web_Back_PipelineEngine$',
    staticHandler: 'TeqFw_Web_Back_Handler_Static$',
    sourceFactory: 'TeqFw_Web_Back_Dto_Source__Factory$',
    assetProvider: 'Pde_Desk_Web_Assets$',
    render: 'Fl32_Tmpl_Back_Service_Render_Web$',
    tmplConfig: 'Fl32_Tmpl_Back_Config$',
    path: 'node:path',
    pathToFileURL: 'node:url__pathToFileURL',
    findPackageJSON: 'node:module__findPackageJSON',
    readFile: 'node:fs/promises__readFile',
    createHash: 'node:crypto__createHash',
})});
