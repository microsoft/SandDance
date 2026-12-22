/*!
* Copyright (c) Microsoft Corporation.
* Licensed under the MIT License.
*/

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { pandasSimulation } from '../dist/es6/index.js';

const columns = [{ name: '' }, { name: 'City' }];
const rows = [{ '': 'LongLabel', City: 'Oslo' }, { '': 'B', City: 'Rome' }];

test('head distinguishes an unnamed column from the row numbers', () => {
    const lines = pandasSimulation.head(columns, rows).trimEnd().split('\n');
    assert.equal(lines[1], '1 LongLabel Oslo');
    assert.equal(lines[2], '2         B Rome');
});

test('an unnamed column keeps its values when wrapped into its own group', () => {
    const lines = pandasSimulation.head(columns, rows, 10).split('\n');
    assert.ok(lines.includes('LongLabel'));
    assert.ok(lines.includes('        B'));
});
