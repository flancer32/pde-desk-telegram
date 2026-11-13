// @ts-check
export default class Start {
    constructor({delivery,cli,path,url}) {
        return {id:'telegram:start',summary:'Start Telegram Desk delivery.',lifetime:'long-running',
            async start({signal}) {
                const running = await delivery.startDelivery({root:url.pathToFileURL(path.resolve(cli.applicationRoot)+path.sep)});
                return {done:new Promise(resolve => {
                    if (signal.aborted) resolve(undefined);
                    else signal.addEventListener('abort',()=>resolve(undefined),{once:true});
                }),stop:()=>running.close()};
            }};
    }
}
export const __deps__ = Object.freeze({default:Object.freeze({delivery:'Pde_Desk_Telegram_Server_Delivery$',cli:'TeqFw_Cli_Config$',path:'node:path',url:'node:url'})});
