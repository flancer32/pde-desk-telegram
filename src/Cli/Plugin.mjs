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
     * @param {TeqFw_Web_Back_PipelineEngine} deps.pipeline
     * @param {TeqFw_Web_Back_Handler_Static} deps.staticHandler
     * @param {TeqFw_Web_Back_Dto_Source__Factory} deps.sourceFactory
     * @param {Pde_Desk_Web_Assets} deps.assetProvider
     * @param {any} deps.render
     * @param {any} deps.tmplConfig
     * @param {any} deps.logger
     * @param {any} deps.logPolicy
     * @param {typeof import('node:path')} deps.path
     * @param {typeof import('node:url').fileURLToPath} deps.fileURLToPath
     * @param {typeof import('node:url').pathToFileURL} deps.pathToFileURL
     * @param {typeof import('node:module').findPackageJSON} deps.findPackageJSON
     * @param {typeof import('node:fs/promises').readFile} deps.readFile
     * @param {typeof import('node:crypto').createHash} deps.createHash
     * @param {TeqFw_Cfg_Reader} deps.reader
     * @param {string[]} deps.helpRoutes
     * @param {(route: string) => {heading:string,html:string}} deps.renderHelpPage
     */
    constructor({
        cli,
        pipeline,
        staticHandler,
        sourceFactory,
        assetProvider,
        render,
        tmplConfig,
        logger,
        logPolicy,
        path,
        fileURLToPath,
        pathToFileURL,
        findPackageJSON,
        readFile,
        createHash,
        reader,
        helpRoutes,
        renderHelpPage,
    }) {
        /** @returns {Promise<void>} */
        this.onStartup = async() => {
            await logPolicy.apply({appRoot: path.resolve(cli.applicationRoot)});
            const logPolicyRules = logger.policy.getRules();
            const root = pathToFileURL(path.resolve(cli.applicationRoot) + path.sep);
            const locale = tmplConfig.getDefaultLocale();
            const deskName = 'Telegram Desk';
            /** @param {string} suffix */
            const title = suffix => `${deskName} · ${suffix}`;
            /** @param {string} name @param {string} route @param {Record<string, any>} [extra] */
            const renderDocument = async(name, route, extra = {}) => {
                const result = await render.perform({
                    name,
                    pkg: '@flancer32/pde-desk-app-web',
                    locales: {user: locale, app: locale},
                    data: {deskName, currentRoute:route, resourceEntryPoint:'/account', brandHref:'/', resourceLabel:'Telegram account', ...extra},
                });
                if (result.resultCode !== 'SUCCESS' || typeof result.content !== 'string') {
                    throw new Error(`Required Desk template failed to render (${name}, ${route}): ${result.resultCode}`);
                }
                return Buffer.from(result.content, 'utf8');
            };
            const documents = new Map();
            for (const route of ['/pde/overview', '/pde/access', '/pde/connections', '/pde/activity', '/pde/installation'])
                documents.set(route, await renderDocument('index.html', route, {documentTitle:title('PDE'), pageContext:'pde'}));
            const bridgeMarkup = Buffer.from(await assetProvider.bridgeDocument()).toString('utf8');
            const bridgeHead = '</head>';
            const bridgeHeadIndex = bridgeMarkup.indexOf(bridgeHead);
            if (bridgeHeadIndex < 0 || bridgeMarkup.indexOf(bridgeHead, bridgeHeadIndex + bridgeHead.length) >= 0)
                throw new Error('Desk bridge document must contain exactly one closing head element');
            const importMap = '<script type="importmap">{"imports":{"@mtcute/web":"/own/vendor/Mtcute.mjs","@mtcute/wasm":"/vendor/mtcute/index.js"}}</script>';
            documents.set('/pde/bridge', Buffer.from(
                bridgeMarkup.slice(0, bridgeHeadIndex) + importMap + bridgeMarkup.slice(bridgeHeadIndex), 'utf8'));
            documents.set('/', await renderDocument('public-document.html', '/', {documentTitle:title('Telegram Desk'), pageContext:'public'}));
            documents.set('/account', await renderDocument('resource-document.html', '/account', {documentTitle:title('Telegram Account'), pageContext:'resource'}));
            documents.set('/legal', await renderDocument('legal.html', '/legal', {documentTitle:title('Legal')}));
            documents.set('/contacts', await renderDocument('contacts.html', '/contacts', {documentTitle:title('Contacts')}));
            documents.set('/about', await renderDocument('about.html', '/about', {documentTitle:title('About')}));
            for (const route of helpRoutes) {
                const page = renderHelpPage(route);
                documents.set(route, await renderDocument('help-document.html', route, {
                    helpHeading:page.heading, helpContent:page.html, documentTitle:`${page.heading} · ${deskName} Help`, pageContext:'help',
                }));
            }
            let landing = documents.get('/').toString('utf8');
            for (const [url, file] of [
                ['/pde/desk/desk.css', new Map(assetProvider.assetUrls()).get('/pde/desk/desk.css')],
                ['/own/assets/application.css', new URL('web/assets/application.css', root)],
            ]) {
                if (!file) throw Error(`Missing landing stylesheet: ${url}`);
                const css = await readFile(file, 'utf8');
                if (!css || /<\/style/i.test(css)) throw Error(`Invalid landing stylesheet: ${url}`);
                const link = `<link rel="stylesheet" href="${url}">`;
                if (!landing.includes(link)) throw Error(`Missing landing stylesheet: ${url}`);
                landing = landing.replace(link, `<style>${css}</style>`);
            }
            documents.set('/', Buffer.from(landing, 'utf8'));

            let release = 'unpackaged';
            try {
                const manifest = JSON.parse(await readFile(new URL('release.json', root), 'utf8'));
                if (manifest.application !== 'pde-desk-telegram' || typeof manifest.release !== 'string') {
                    throw new Error('Invalid Telegram release manifest');
                }
                release = manifest.release;
            } catch (error) {
                if (!(error && typeof error === 'object' && 'code' in error && error.code === 'ENOENT')) throw error;
            }

            /** @param {string} name @returns {string} */
            const packageRoot = name => {
                const manifestPath = findPackageJSON(name, import.meta.url);
                if (!manifestPath) throw new Error(`Package manifest is unavailable: ${name}`);
                return path.dirname(manifestPath);
            };
            const browserSources = new Map();
            for (const [url, file] of assetProvider.assetUrls()) {
                const deskBrowserAsset = url.startsWith('/pde/desk/') &&
                    !url.startsWith('/pde/desk/src/') && !url.startsWith('/pde/desk/di/');
                const routeManifest = url === '/pde/src/Routes.mjs';
                if (!deskBrowserAsset && !routeManifest) continue;
                const prefix = url.slice(0, url.lastIndexOf('/') + 1);
                const root = path.dirname(fileURLToPath(file));
                const key = `${prefix}\0${root}`;
                let source = browserSources.get(key);
                if (!source) {
                    source = {root, prefix, allow: {'.': []}};
                    browserSources.set(key, source);
                }
                source.allow['.'].push(path.basename(url));
            }
            const sources = [
                .../** @type {any[]} */ (assetProvider.staticSources(sourceFactory)),
                ...[...browserSources.values()].map(source => sourceFactory.create(source)),
                sourceFactory.create({root: path.resolve(cli.applicationRoot, 'web'), prefix: '/own/', allow: {'.': ['.']}}),
                sourceFactory.create({root: path.join(packageRoot('@mtcute/wasm')), prefix: '/vendor/mtcute/',
                    allow: {'.': ['index.js', 'mtcute.wasm', 'mtcute-simd.wasm']}}),
            ];
            await staticHandler.init({sources});

            const trustedOriginsRaw = reader.get('PDE_DESK_TELEGRAM').TRUSTED_OFFICE_ORIGINS ?? '[]';
            const trustedOfficeOrigins = typeof trustedOriginsRaw === 'string' ? JSON.parse(trustedOriginsRaw) : trustedOriginsRaw;
            if (!Array.isArray(trustedOfficeOrigins) ||
                trustedOfficeOrigins.some(value => {
                    try {
                        const parsed = new URL(value);
                        return parsed.origin !== value || parsed.protocol !== 'https:' || parsed.username || parsed.password;
                    } catch { return true; }
                })) throw new Error('TRUSTED_OFFICE_ORIGINS must contain exact HTTPS origins');

            const documentHashes = new Map([...documents].map(([route, document]) => {
                const markup = document.toString('utf8');
                const scripts = [...markup.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi)]
                    .filter(([, attributes]) => !/\bsrc\s*=/i.test(attributes))
                    .map(([, , content]) => content);
                const hashes = [...new Set(scripts.map(content => `'sha256-${createHash('sha256')
                    .update(Buffer.from(content, 'utf8')).digest('base64')}'`))].join(' ');
                const styles = [...markup.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style\s*>/gi)].map(([, content]) => content);
                const styleHashes = [...new Set(styles.map(content => `'sha256-${createHash('sha256')
                    .update(Buffer.from(content, 'utf8')).digest('base64')}'`))].join(' ');
                return [route, {hashes, styleHashes}];
            }));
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
                    const pathname = (request.url ?? '').split('?')[0];
                    const {hashes = '', styleHashes = ''} = documentHashes.get(pathname) ?? {};
                    const imageSources = pathname === '/' ? "'self' https://pde.network" : "'self'";
                    response.setHeader('Content-Security-Policy', `default-src 'none'; script-src 'self' 'wasm-unsafe-eval' ${hashes}; worker-src 'self'; style-src 'self'${styleHashes ? ' '+styleHashes : ''}; img-src ${imageSources}; manifest-src 'self'; connect-src 'self' ${socketOrigins}; frame-ancestors ${trustedOfficeOrigins.join(' ') || "'none'"}; base-uri 'none'; form-action 'none'`);
                    if (request.headers.host !== localHost || !['GET', 'HEAD'].includes(request.method)) {
                        response.writeHead(403);
                        response.end();
                        context.completed = true;
                        return;
                    }
                    const cacheControl = assetProvider.cacheControl(pathname);
                    if (cacheControl) response.setHeader('Cache-Control', cacheControl);
                    const document = documents.get(pathname);
                    if (document) {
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
                    if (pathname === '/favicon.ico') {
                        const body = await readFile(new URL('web/favicon.ico', root));
                        response.writeHead(200, {'Content-Type': 'image/x-icon', 'Content-Length': body.length});
                        response.end(request.method === 'HEAD' ? undefined : body);
                        context.completed = true;
                        return;
                    }
                    if (pathname === '/pde/desk/desk-config.mjs') {
                        const body = `export default ${JSON.stringify({trustedOfficeOrigins})};`;
                        response.writeHead(200, {'Content-Type': 'text/javascript; charset=utf-8', 'Content-Length': Buffer.byteLength(body)});
                        response.end(request.method === 'HEAD' ? undefined : body);
                        context.completed = true;
                        return;
                    }
                    if (pathname === '/pde/desk/log-policy.mjs') {
                        const body = `export default ${JSON.stringify(logPolicyRules)};`;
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
    pipeline: 'TeqFw_Web_Back_PipelineEngine$',
    staticHandler: 'TeqFw_Web_Back_Handler_Static$',
    sourceFactory: 'TeqFw_Web_Back_Dto_Source__Factory$',
    assetProvider: 'Pde_Desk_Web_Assets$',
    render: 'Fl32_Tmpl_Back_Service_Render_Web$',
    tmplConfig: 'Fl32_Tmpl_Back_Config$',
    logger: 'TeqFw_Log_Provider$',
    logPolicy: 'TeqFw_Cfg_Log_Policy$',
    path: 'node:path',
    fileURLToPath: 'node:url__fileURLToPath',
    pathToFileURL: 'node:url__pathToFileURL',
    findPackageJSON: 'node:module__findPackageJSON',
    readFile: 'node:fs/promises__readFile',
    createHash: 'node:crypto__createHash',
    reader: 'TeqFw_Cfg_Reader$',
    helpRoutes: 'Pde_Desk_Telegram_Web_app_help__HelpRoutes$',
    renderHelpPage: 'Pde_Desk_Telegram_Web_app_help__renderHelpPage',
})});
