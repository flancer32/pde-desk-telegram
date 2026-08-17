import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import Container from '@teqfw/di';
import NamespaceRegistry from '@teqfw/di/node/registry/namespace';

const projectRoot = path.resolve(fileURLToPath(new URL('..', import.meta.url)));

async function main() {
    const container = new Container();
    const registry = new NamespaceRegistry({fs, path, appRoot: projectRoot});
    for (const entry of await registry.build()) container.addNamespaceRoot(entry.prefix, entry.dirAbs, entry.ext);
    const loader = await container.get('TeqFw_Cfg_Loader$');
    const dotenv = await container.get('TeqFw_Cfg_Source_DotenvFile$');
    const processEnv = await container.get('TeqFw_Cfg_Source_ProcessEnv$');
    const sources = [];
    try {
        await fs.stat(path.join(projectRoot, '.env'));
        sources.push(dotenv.create({path: path.join(projectRoot, '.env'), id: 'project-dotenv'}));
    } catch {}
    sources.push(processEnv.create(process.env));
    await loader.load(sources);
    const adapter = await container.get('Alarisa_Dcr_Tool_Telegram_Adapter_Tdlib$');
    try {
        const identity = await adapter.authorizeInteractive();
        console.log(`Telegram authorization ready for user ${identity.userId}.`);
    } finally {
        await adapter.close();
    }
}

try {
    await main();
} catch (error) {
    const code = error && typeof error === 'object' && typeof error.code === 'string' ? error.code : 'TELEGRAM_AUTHORIZATION_FAILED';
    const message = error && typeof error === 'object' && typeof error.message === 'string' ? error.message : String(error);
    console.error(`${code}: ${message}`);
    process.exitCode = 1;
}
