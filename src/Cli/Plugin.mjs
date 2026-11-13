// @ts-check
export default class Plugin {
    constructor({publication}) {
        this.onStartup = async() => {
            if (publication.getMode() !== 'families') throw new Error('Telegram CMS publication must remain disabled');
        };
        this.onShutdown = async() => {};
    }
}
export const __deps__ = Object.freeze({default:Object.freeze({publication:'Fl32_Cms_Back_Publication_Policy$'})});
