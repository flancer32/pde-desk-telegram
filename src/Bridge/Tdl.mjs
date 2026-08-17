// @ts-check

/**
 * @namespace Alarisa_Dcr_Tool_Telegram_Bridge_Tdl
 * @description Lazy Node.js bridge to the tdl and prebuilt-tdlib packages.
 */

/**
 * @returns {object}
 */
export default function TdlBridge() {
    let tdlib;
    let configuredPath;

    /**
     * @param {Alarisa_Dcr_Tool_Telegram_Config} config
     * @returns {Promise<object>}
     */
    const load = async function(config) {
        if (!tdlib) tdlib = await import('tdl');
        const libraryPath = config.tdjsonPath ?? (await import('prebuilt-tdlib')).getTdjson();
        if (!configuredPath) {
            tdlib.configure({tdjson: libraryPath, verbosityLevel: 1});
            configuredPath = libraryPath;
        } else if (configuredPath !== libraryPath) {
            throw Object.assign(new Error('TDLib was already configured with another library.'), {
                code: 'TDLIB_CONFIGURATION_CONFLICT',
            });
        }
        return /** @type {{createClient: (options: object) => object}} */ (tdlib);
    };

    return Object.freeze({load});
}
