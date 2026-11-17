import {build} from 'esbuild';
import {readFile} from 'node:fs/promises';
await build({entryPoints:['web/vendor/mtcute-entry.mjs'],bundle:true,format:'esm',target:'es2022',minify:true,
    external:['@mtcute/wasm'],outfile:'web/vendor/Mtcute.mjs',legalComments:'none'});
const qrLicenses = [
    ['qrcode (MIT)', await readFile('web/vendor/qrcode-license.txt', 'utf8')],
    ['dijkstrajs (MIT)', await readFile('web/vendor/dijkstrajs-license.txt', 'utf8')],
].map(([name, license]) => `${name}\n${license.trim()}`).join('\n\n');
await build({entryPoints:['web/vendor/qrcode-entry.mjs'],bundle:true,format:'esm',target:'es2022',minify:true,
    outfile:'web/vendor/QrCode.mjs',legalComments:'none',banner:{js:`// @ts-nocheck\n/*\n${qrLicenses}\n*/`}});
