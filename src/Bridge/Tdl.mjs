// @ts-check

/**
 * @namespace Pde_Desk_Telegram_Bridge_Tdl
 * @description Node.js bridge to the DI-resolved tdl and prebuilt-tdlib packages.
 */

/**
 * @param {object} deps
 * @param {Pde_Desk_Telegram_Bridge_Tdl_Client} deps.tdl
 * @param {Pde_Desk_Telegram_Bridge_Tdl_Prebuild} deps.prebuiltTdlib
 * @returns {object}
 */
export default function TdlBridge({tdl, prebuiltTdlib}) {
    let configuredPath;

    /**
     * @param {Pde_Desk_Telegram_Config} config
     * @returns {Promise<object>}
     */
    const load = async function(config) {
        const libraryPath = config.tdjsonPath ?? prebuiltTdlib.getTdjson();
        if (!configuredPath) {
            tdl.configure({tdjson: libraryPath, verbosityLevel: 1});
            configuredPath = libraryPath;
        } else if (configuredPath !== libraryPath) {
            throw Object.assign(new Error('TDLib was already configured with another library.'), {
                code: 'TDLIB_CONFIGURATION_CONFLICT',
            });
        }
        return tdl;
    };

    return Object.freeze({load});
}

export const __deps__ = Object.freeze({
    default: Object.freeze({
        tdl: 'npm:tdl',
        prebuiltTdlib: 'npm:prebuilt-tdlib',
    }),
});
