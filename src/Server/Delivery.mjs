// @ts-check
/** @namespace Pde_Desk_Telegram_Server_Delivery */
export default function Delivery({web,assetsModule,development,readFile,render,tmplConfig}) {
    return {async startDelivery({root,environment=process.env}) {
        const locale=tmplConfig.getDefaultLocale();
        const result=await render.perform({name:'index.html',pkg:'@flancer32/pde-desk-app-web',locales:{user:locale,app:locale},data:{}});
        if (result.resultCode!=='SUCCESS'||typeof result.content!=='string') throw new Error(`Required Desk template failed to render: ${result.resultCode}`);
        const document=Buffer.from(result.content,'utf8');
        let release='unpackaged';
        try {
            const manifest=JSON.parse(await readFile(new URL('release.json',root),'utf8'));
            if (manifest.application!=='pde-desk-telegram'||typeof manifest.release!=='string') throw new Error('Invalid Telegram release manifest');
            release=manifest.release;
        } catch(error) {if(error?.code!=='ENOENT') throw error;}
        const files=new Map([
            ['/own/application.mjs',new URL('web/app/application.mjs',root)],
            ['/own/resource.mjs',new URL('web/app/resource.mjs',root)],
            ['/own/definition.mjs',new URL('web/app/definition.mjs',root)],
            ['/own/application.css',new URL('web/assets/application.css',root)],
            ['/own/application-mark.png',new URL('web/assets/application-mark.png',root)],
            ['/own/application-icon-192.png',new URL('web/assets/application-icon-192.png',root)],
            ['/own/manifest.webmanifest',new URL('web/manifest.webmanifest',root)],
            ['/own/avatar.webp',new URL('web/assets/avatar.webp',root)],
            ['/own/resource/Adapter.mjs',new URL('web/resource/Adapter.mjs',root)],
            ['/own/resource/Session.mjs',new URL('web/resource/Session.mjs',root)],
            ['/own/resource/Models.mjs',new URL('web/resource/Models.mjs',root)],
            ['/own/resource/MtcuteClientPort.mjs',new URL('web/resource/MtcuteClientPort.mjs',root)],
            ['/own/resource/Setup.mjs',new URL('web/app/setup.mjs',root)],
            ['/own/resource/connect.mjs',new URL('web/app/connect.mjs',root)],
            ['/own/resource/preferences.mjs',new URL('web/app/preferences.mjs',root)],
            ['/own/resource/authorization.mjs',new URL('web/app/authorization.mjs',root)],
            ['/own/resource/QrCode.mjs',new URL('web/vendor/QrCode.mjs',root)],
            ['/own/resource/CodeDelivery.mjs',new URL('web/app/CodeDelivery.mjs',root)],
            ['/own/resource/diagnostics.mjs',new URL('web/app/diagnostics.mjs',root)],
            ['/own/resource/Mtcute.mjs',new URL('web/vendor/Mtcute.mjs',root)],
            ['/own/resource/Wasm.mjs',new URL('node_modules/@mtcute/wasm/index.js',root)],
        ]);
        const assets=await assetsModule.deliveryAssets(files);
        assets.set('/favicon.ico',{body:await readFile(new URL('web/favicon.ico',root)),type:'image/x-icon'});
        assets.set('/own/resource/mtcute.wasm',{body:await readFile(new URL('node_modules/@mtcute/wasm/mtcute.wasm',root)),type:'application/wasm'});
        assets.set('/own/resource/mtcute-simd.wasm',{body:await readFile(new URL('node_modules/@mtcute/wasm/mtcute-simd.wasm',root)),type:'application/wasm'});
        const start=environment.PDE_DEVELOPMENT==='1'?development.startDevelopment:web.startProduction;
        return start({application:'pde-desk-telegram',release,assets,document,cmsOwnsStaticHandler:true,
            host:environment.DELIVERY_HOST??'127.0.0.2',port:Number(environment.DELIVERY_PORT??4060),publicOrigin:environment.DELIVERY_ORIGIN??'http://127.0.0.2:4060',
            trustedOfficeOrigins:JSON.parse(environment.TRUSTED_OFFICE_ORIGINS??'[]'),
            resourceCsp:{wasmUnsafeEval:true,connectWebSocketOrigins:[
                'wss://pluto.web.telegram.org','wss://venus.web.telegram.org','wss://aurora.web.telegram.org',
                'wss://vesta.web.telegram.org','wss://flora.web.telegram.org',
            ]}});
    }};
}
export const __deps__=Object.freeze({default:Object.freeze({readFile:'node:fs/promises__readFile',web:'Pde_Desk_Web_ProductionHost$',development:'Pde_Desk_Web_DevelopmentHost$',assetsModule:'Pde_Desk_Web_Assets$',render:'Fl32_Tmpl_Back_Service_Render_Web$',tmplConfig:'Fl32_Tmpl_Back_Config$'})});
