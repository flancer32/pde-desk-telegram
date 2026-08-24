// @ts-check

/**
 * @namespace Pde_Desk_Telegram_Web_Static
 * @description Composes the package-owned Telegram setup UI source.
 */
const webRoot = decodeURIComponent(new URL('../../web/', import.meta.url).pathname);

export default class Static {
    /**
     * @param {object} deps
     * @param {any} deps.sourceFactory
     */
    constructor({sourceFactory}) {
        /** @returns {TeqFw_Web_Back_Dto_Source[]} */
        this.create = function() {
            return [sourceFactory.create({root: webRoot, prefix: '/desk/telegram/', allow: {'.': ['.']}, defaults: ['index.html']})];
        };
    }
}

export const __deps__ = Object.freeze({default: Object.freeze({sourceFactory: 'TeqFw_Web_Back_Dto_Source__Factory$'})});
