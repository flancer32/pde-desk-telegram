// @ts-check
export default function Preprocessor() {
    return depId => {
        if (depId.address === 'Fl32_Tmpl_Back_Api_Engine')
            return Object.freeze({...depId,address:'Fl32_Tmpl_Back_Service_Engine_Nunjucks'});
        return depId;
    };
}
