/*!
* Copyright (c) Microsoft Corporation.
* Licensed under the MIT License.
*/

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getStats, pandasSimulation } from '../dist/es6/index.js';

test('the string column summary excludes null and absent fields', () => {
    const column = { name: 'city', type: 'string', quantitative: false };
    const rows = [{ city: 'Paris' }, { city: null }, {}, { city: '' }];
    const stats = getStats(rows, column);
    assert.equal(stats.nonNull, 1);
    assert.match(pandasSimulation.info([{ ...column, stats }], rows), /\b1 non-null\b/);
});

test('string counts distinguish missing values from their literal names', () => {
    const rows = [null, undefined, '', 'null', 'undefined', ' '].map(city => ({ city }));
    assert.equal(getStats(rows, 'city', 'string', false).nonNull, 3);
});
