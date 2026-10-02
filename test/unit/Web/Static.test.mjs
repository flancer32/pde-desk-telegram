import assert from 'node:assert/strict';
import {test} from 'node:test';
import Static from '../../../src/Web/Static.mjs';

test('static source limits delivery to the package Telegram setup directory', () => {
    const declarations = [];
    const source = new Static({sourceFactory: {create(value) { declarations.push(value); return value; }}});
    const [result] = source.create();
    assert.equal(declarations.length, 1);
    assert.equal(result.prefix, '/desk/telegram/');
    assert.deepEqual(result.defaults, ['index.html']);
    assert.equal(result.root, decodeURIComponent(new URL('../../../web/', import.meta.url).pathname));
    assert.deepEqual(result.allow, {'.': ['.']});
});
