import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import Container from '@teqfw/di';
import NamespaceRegistry from '@teqfw/di/node/registry/namespace';

const projectRoot = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const DESK_TOKEN = 'Pde_Desk_Telegram_Api_Desk$';
const ADAPTER_TOKEN = 'Pde_Desk_Telegram_Adapter_Tdlib$';
const CONFIG_TOKEN = 'Pde_Desk_Telegram_Config$';

export async function createHost({mocks = {}, loadConfig = true, loadEnvironment = false, config = {}} = {}) {
    const container = new Container();
    const registry = new NamespaceRegistry({fs, path, appRoot: projectRoot});
    const namespaces = await registry.build();
    for (const entry of namespaces) container.addNamespaceRoot(entry.prefix, entry.dirAbs, entry.ext);
    if (Object.keys(mocks).length > 0) {
        container.enableTestMode();
        for (const [token, value] of Object.entries(mocks)) container.register(token, value);
        if (!mocks['TeqFw_Cli_Config$']) container.register('TeqFw_Cli_Config$', {
            applicationRoot: projectRoot,
            cwd: projectRoot,
            argv: [],
            dotenvPath: undefined,
            dotenvExplicit: false,
        });
        if (!mocks['Pde_Sdk_Desk_Registry$']) container.register('Pde_Sdk_Desk_Registry$', {register() { return () => {}; }, desks() { return []; }});
    } else {
        container.enableTestMode();
        container.register('TeqFw_Cli_Config$', {
            applicationRoot: projectRoot,
            cwd: projectRoot,
            argv: [],
            dotenvPath: undefined,
            dotenvExplicit: false,
        });
        container.register('Pde_Sdk_Desk_Registry$', {register() { return () => {}; }, desks() { return []; }});
    }
    const testDefaults = {
        'TeqFw_Web_Back_PipelineEngine$': {addHandler() {}},
        'TeqFw_Web_Back_Handler_Static$': {init: async () => {}},
        'Pde_Desk_Telegram_Web_Static$': {create: () => []},
        'Pde_Desk_Telegram_Web_Handler_Authorization$': {},
        'Pde_Desk_Telegram_Service_Authorization$': {shutdown() {}},
        'Pde_Desk_Telegram_Web_PersonGuard$': {
            authenticate: async () => undefined,
            authorize: async () => undefined,
            isActive: async () => false,
            isUnsafe: () => false,
        },
    };
    for (const [token, value] of Object.entries(testDefaults)) {
        if (!mocks[token]) container.register(token, value);
    }
    if (loadConfig) {
        const loader = await container.get('TeqFw_Cfg_Loader$');
        const objectSource = await container.get('TeqFw_Cfg_Source_Object$');
        const sources = [objectSource.create(config, 'test-config')];
        if (loadEnvironment) {
            const dotenv = await container.get('TeqFw_Cfg_Source_DotenvFile$');
            const processEnv = await container.get('TeqFw_Cfg_Source_ProcessEnv$');
            try {
                await fs.stat(path.join(projectRoot, '.env'));
                sources.push(dotenv.create({path: path.join(projectRoot, '.env'), id: 'project-dotenv'}));
            } catch {}
            sources.push(processEnv.create(process.env));
        }
        await loader.load(sources);
    }
    return Object.freeze({
        container,
        namespaces,
        deskToken: DESK_TOKEN,
        adapterToken: ADAPTER_TOKEN,
        configToken: CONFIG_TOKEN,
        async close() {
            const lifecycle = await container.get('Pde_Desk_Telegram_Lifecycle$');
            await lifecycle.onShutdown();
        },
    });
}
