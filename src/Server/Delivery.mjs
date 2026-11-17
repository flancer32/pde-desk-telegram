// @ts-check
/** @namespace Pde_Desk_Telegram_Server_Delivery */
export default function Delivery({web,development,readFile,render,tmplConfig,staticHandler,sourceFactory,fileURLToPath}) {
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
        await staticHandler.init({sources:[
            sourceFactory.create({root:fileURLToPath(new URL('web/',root)),prefix:'/own/',allow:{'.':['.']}}),
            sourceFactory.create({root:fileURLToPath(new URL('node_modules/@mtcute/wasm/',root)),prefix:'/vendor/mtcute/',
                allow:{'.':['index.js','mtcute.wasm','mtcute-simd.wasm']}}),
        ]});
        const start=environment.PDE_DEVELOPMENT==='1'?development.startDevelopment:web.startProduction;
        return start({application:'pde-desk-telegram',release,document,cmsOwnsStaticHandler:true,
            host:environment.DELIVERY_HOST??'127.0.0.2',port:Number(environment.DELIVERY_PORT??4060),publicOrigin:environment.DELIVERY_ORIGIN??'http://127.0.0.2:4060',
            trustedOfficeOrigins:JSON.parse(environment.TRUSTED_OFFICE_ORIGINS??'[]'),
            resourceCsp:{wasmUnsafeEval:true,connectWebSocketOrigins:[
                'wss://pluto.web.telegram.org','wss://venus.web.telegram.org','wss://aurora.web.telegram.org',
                'wss://vesta.web.telegram.org','wss://flora.web.telegram.org',
            ]}});
    }};
}
export const __deps__=Object.freeze({default:Object.freeze({readFile:'node:fs/promises__readFile',web:'Pde_Desk_Web_ProductionHost$',development:'Pde_Desk_Web_DevelopmentHost$',render:'Fl32_Tmpl_Back_Service_Render_Web$',tmplConfig:'Fl32_Tmpl_Back_Config$',staticHandler:'TeqFw_Web_Back_Handler_Static$',sourceFactory:'TeqFw_Web_Back_Dto_Source__Factory$',fileURLToPath:'node:url__fileURLToPath'})});
