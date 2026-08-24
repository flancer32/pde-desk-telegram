import assert from 'node:assert/strict';
import {test} from 'node:test';
import TdlBridge, {__deps__} from '../../../src/Bridge/Tdl.mjs';

test('TDLib bridge receives external packages through DI and configures one library path', async () => {
    const configured = [];
    const tdl = {configure: function(options) { configured.push(options); }};
    const bridge = TdlBridge({tdl, prebuiltTdlib: {getTdjson: function() { return '/native/libtdjson.so'; }}});

    assert.deepEqual(__deps__, {
        default: {
            tdl: 'npm:tdl',
            prebuiltTdlib: 'npm:prebuilt-tdlib',
        },
    });
    assert.equal(await bridge.load({}), tdl);
    assert.equal(await bridge.load({}), tdl);
    assert.deepEqual(configured, [{tdjson: '/native/libtdjson.so', verbosityLevel: 1}]);
    await assert.rejects(bridge.load({tdjsonPath: '/other/libtdjson.so'}), {code: 'TDLIB_CONFIGURATION_CONFLICT'});
});
