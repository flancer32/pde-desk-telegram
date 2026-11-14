import {readFile} from 'node:fs/promises';

const hiddenLock = new URL('../../node_modules/.package-lock.json', import.meta.url);
const graph = JSON.parse(await readFile(hiddenLock, 'utf8')).packages;
const productionOnly = process.argv.includes('--production');
const dependencies = [];
for (const [path, item] of Object.entries(graph)) {
    if (!/^node_modules\/(?:.*\/)?@flancer32\/pde-[^/]+$/.test(path)) continue;
    if (productionOnly && (item.dev || item.devOptional)) continue;
    if (typeof item.resolved !== 'string') throw new Error(`Missing installed source revision: ${path}`);
    const match = item.resolved.match(/^git\+(?:ssh:\/\/git@github\.com|https:\/\/github\.com)\/flancer32\/(pde-[a-z0-9-]+)\.git#([a-f0-9]{40})$/);
    if (!match) throw new Error(`Unsupported PDE dependency source for ${path}: ${item.resolved}`);
    dependencies.push({path, revision: match[2]});
}
if (!dependencies.length) throw new Error('No installed first-party PDE dependencies were found');
for (const {path, revision} of dependencies.sort((a, b) => a.path.localeCompare(b.path)))
    console.log(`${path} git:${revision}`);
