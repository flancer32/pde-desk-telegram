import {build} from 'esbuild';
await build({entryPoints:['web/mtcute-entry.mjs'],bundle:true,format:'esm',target:'es2022',minify:true,
    external:['@mtcute/wasm'],outfile:'web/Mtcute.mjs',legalComments:'none'});
