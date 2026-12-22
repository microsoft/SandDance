/*!
* Copyright (c) Microsoft Corporation.
* Licensed under the MIT License.
*/

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getStats } from '../dist/es6/index.js';

test('negative detection is independent of row order', () => {
    const column = { name: 'x', type: 'number', quantitative: true };
    for (const values of [[-1], [-1, 1], [1, -1], [0, 1], []]) {
        const rows = values.map(x => ({ x }));
        assert.equal(getStats(rows, column).hasNegative, values.some(x => x < 0));
    }
});

test('a typed array can start with its only negative value', () => {
    assert.equal(getStats(new Float64Array([-1, 0]), null, 'number', true).hasNegative, true);
    assert.equal(getStats(new Float64Array([0]), null, 'number', true).hasNegative, false);
});
