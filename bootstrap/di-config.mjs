// @ts-check
export default class Configurator {
    configure() {
        return {configuration:{sources:[{id:'telegram-defaults',async load() {return [
            {key:'TEQFW_WEB__HOST',value:'127.0.0.2'},
            {key:'TEQFW_WEB__PORT',value:4060},
            {key:'TEQFW_TMPL__ENGINE',value:'nunjucks'},
        ];}}]},container:{preprocessors:['Pde_Desk_Telegram_Di_Preprocessor$','Fl32_Cms_Back_Di_Preprocessor$']}};
    }
}
