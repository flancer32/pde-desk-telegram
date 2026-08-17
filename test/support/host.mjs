import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import Container from '@teqfw/di';
import NamespaceRegistry from '@teqfw/di/node/registry/namespace';

const projectRoot = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const TOOL_TOKEN = 'Alarisa_Dcr_Tool_Telegram_Api_Tool$';
const ADAPTER_TOKEN = 'Alarisa_Dcr_Tool_Telegram_Adapter_Tdlib$';
const CONFIG_TOKEN = 'Alarisa_Dcr_Tool_Telegram_Config$';

export async function createHost({mocks = {}, loadConfig = true, loadEnvironment = false, config = {}} = {}) {
    const container = new Container();
    const registry = new NamespaceRegistry({fs, path, appRoot: projectRoot});
    const namespaces = await registry.build();
    for (const entry of namespaces) container.addNamespaceRoot(entry.prefix, entry.dirAbs, entry.ext);
    if (Object.keys(mocks).length > 0) {
        container.enableTestMode();
        for (const [token, value] of Object.entries(mocks)) container.register(token, value);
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
        toolToken: TOOL_TOKEN,
        adapterToken: ADAPTER_TOKEN,
        configToken: CONFIG_TOKEN,
        async close() {
            const lifecycle = await container.get('Alarisa_Dcr_Tool_Telegram_Lifecycle$');
            await lifecycle.onShutdown();
        },
    });
}
