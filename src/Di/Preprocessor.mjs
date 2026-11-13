// @ts-check
export default function Preprocessor() {
    return depId => {
        if (depId.address === 'Fl32_Cms_Back_Publication_Policy')
            return Object.freeze({...depId,address:'Pde_Desk_Telegram_PublicationPolicy'});
        if (depId.address === 'Fl32_Tmpl_Back_Api_Engine')
            return Object.freeze({...depId,address:'Fl32_Tmpl_Back_Service_Engine_Nunjucks'});
        return depId;
    };
}
