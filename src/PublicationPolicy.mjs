// @ts-check
export default class PublicationPolicy {
    getMode = () => 'families';
    getStaticPrefixes = () => ['/assets/','/own/','/vendor/mtcute/'];
    getPresentationName = () => 'publication.html';
}
